-- ============================================================
--  17 — Cerrar dos huecos de acceso y dejar un registro de cada cambio en proyectos
--
--  Se pega entero en Supabase → SQL Editor → Run. Se puede correr más de una vez. No borra ni cambia datos de finanzas.
--
--  A) Hueco en "crearme como dueno" (miembros, INSERT): solo pedía user_id = auth.uid(), rol 'dueno' y 'aceptado', pero
--     NO verificaba que el proyecto fuera de esa persona. Cualquiera que entre con una cuenta de Google nueva y conozca el
--     id de tu proyecto podía anotarse como dueño y leer/editar todo. Ahora el proyecto tiene que ser suyo (dueno_id).
--  B) Hueco en "reclamar mi invitacion" (miembros, UPDATE): al aceptar una invitación se podía cambiar también el rol
--     (de lector a dueño) o el proyecto. Ahora quien no es dueño solo puede aceptar su propia fila, sin tocar nada más.
--  C) proyectos: la app solo necesita cambiar data, rev, updated_by y updated_at. Se limita a esas columnas para que
--     nadie pueda cambiarse el dueno_id.
--  D) Registro de cambios (proyectos_cambios): por cada guardado queda quién (cuenta), desde dónde (app, bot, atajo,
--     mercadopago), el rev, cuántos movimientos había antes y después, el total de gastos del mes antes y después, y una
--     copia de los datos ANTERIORES (para recuperar algo borrado). Se guardan 30 días. Solo se ve desde el SQL Editor.
-- ============================================================

-- ---------- A) Solo podés anotarte como dueño de un proyecto que creaste vos ----------
create or replace function public.soy_dueno_del_proyecto(p uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.proyectos where id = p and dueno_id = auth.uid())
$$;
revoke all on function public.soy_dueno_del_proyecto(uuid) from public, anon;
grant execute on function public.soy_dueno_del_proyecto(uuid) to authenticated;

drop policy if exists "crearme como dueno" on public.miembros;
create policy "crearme como dueno" on public.miembros for insert
  to authenticated
  with check (
    user_id = auth.uid() and rol = 'dueno' and estado = 'aceptado'
    and public.soy_dueno_del_proyecto(proyecto_id)
  );

-- ---------- B) Aceptar una invitación no cambia el rol, el proyecto ni el mail ----------
create or replace function public.miembros_proteger_reclamo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- service_role (funciones del servidor) y el dueño del proyecto pueden administrar
  if coalesce(auth.role(), '') = 'service_role' or auth.uid() is null then return new; end if;
  if old.proyecto_id in (select public.mi_proyecto_como('dueno')) then return new; end if;
  if new.proyecto_id is distinct from old.proyecto_id
     or new.rol is distinct from old.rol
     or new.email is distinct from old.email then
    raise exception 'Solo podés aceptar tu invitación, sin cambiar rol ni proyecto' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.miembros_proteger_reclamo() from public, anon, authenticated;

drop trigger if exists miembros_proteger_reclamo on public.miembros;
create trigger miembros_proteger_reclamo before update on public.miembros
  for each row execute function public.miembros_proteger_reclamo();

-- ---------- C) proyectos: solo las columnas que usa la app ----------
revoke update on public.proyectos from authenticated;
grant update (data, rev, updated_by, updated_at) on public.proyectos to authenticated;
revoke all on public.proyectos from anon;

-- ---------- D) Registro de cambios ----------
create table if not exists public.proyectos_cambios (
  id                  bigint generated always as identity primary key,
  proyecto_id         uuid not null,
  rev_antes           bigint,
  rev_despues         bigint,
  cuenta              uuid,            -- auth.uid() de quien guardó (null si fue una función del servidor)
  email               text,            -- mail de esa cuenta
  updated_by          text,            -- 'app', 'bot', 'mercadopago', 'atajo…' (lo pone quien escribe)
  momento             timestamptz not null default now(),
  movimientos_antes   integer,
  movimientos_despues integer,
  gastos_mes_antes    numeric,
  gastos_mes_despues  numeric,
  ingresos_mes_antes  numeric,
  ingresos_mes_despues numeric,
  data_antes          jsonb            -- copia de cómo estaba ANTES de este guardado (para recuperar)
);
create index if not exists proyectos_cambios_proyecto_momento on public.proyectos_cambios (proyecto_id, momento desc);
alter table public.proyectos_cambios enable row level security;   -- sin policies: solo SQL Editor / service_role
revoke all on public.proyectos_cambios from anon, authenticated;

-- Cuenta movimientos de todos los meses y suma gastos/ingresos del mes actual (hora de Argentina)
create or replace function public.resumen_finanzas(d jsonb, out movs integer, out gastos_mes numeric, out ingresos_mes numeric)
language sql
immutable
set search_path = public
as $$
  select
    (select coalesce(sum(case when jsonb_typeof(v->'movimientos') = 'array' then jsonb_array_length(v->'movimientos') else 0 end), 0)::int
       from jsonb_each(case when jsonb_typeof(d->'meses') = 'object' then d->'meses' else '{}'::jsonb end) as e(k, v)),
    (select coalesce(sum((g->>'monto')::numeric), 0)
       from jsonb_array_elements(case when jsonb_typeof(d #> array['meses', to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'), 'gastos']) = 'array'
                                      then d #> array['meses', to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'), 'gastos'] else '[]'::jsonb end) g
      where jsonb_typeof(g->'monto') = 'number'),
    (select coalesce(sum((i->>'monto')::numeric), 0)
       from jsonb_array_elements(case when jsonb_typeof(d #> array['meses', to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'), 'ingresos']) = 'array'
                                      then d #> array['meses', to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM'), 'ingresos'] else '[]'::jsonb end) i
      where jsonb_typeof(i->'monto') = 'number')
$$;

create or replace function public.proyectos_registrar_cambio()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare a record; b record;
begin
  if new.data is not distinct from old.data then return new; end if;
  select * into a from public.resumen_finanzas(old.data);
  select * into b from public.resumen_finanzas(new.data);
  insert into public.proyectos_cambios (proyecto_id, rev_antes, rev_despues, cuenta, email, updated_by,
    movimientos_antes, movimientos_despues, gastos_mes_antes, gastos_mes_despues, ingresos_mes_antes, ingresos_mes_despues, data_antes)
  values (new.id, old.rev, new.rev, auth.uid(), nullif(auth.jwt() ->> 'email', ''), new.updated_by,
    a.movs, b.movs, a.gastos_mes, b.gastos_mes, a.ingresos_mes, b.ingresos_mes, old.data);
  -- Se guardan 30 días
  delete from public.proyectos_cambios where proyecto_id = new.id and momento < now() - interval '30 days';
  return new;
exception when others then
  -- El registro nunca tiene que impedir un guardado
  raise warning 'proyectos_registrar_cambio: %', sqlerrm;
  return new;
end $$;
revoke all on function public.proyectos_registrar_cambio() from public, anon, authenticated;

drop trigger if exists proyectos_registrar_cambio on public.proyectos;
create trigger proyectos_registrar_cambio after update on public.proyectos
  for each row execute function public.proyectos_registrar_cambio();

-- ============================================================
--  CÓMO MIRAR EL REGISTRO (solo lectura):
--    select momento at time zone 'America/Argentina/Buenos_Aires' as hora, email, updated_by, rev_antes, rev_despues,
--           movimientos_antes, movimientos_despues, gastos_mes_antes, gastos_mes_despues
--    from public.proyectos_cambios order by momento desc limit 100;
--  Los guardados donde movimientos_despues < movimientos_antes son los que borraron algo.
--
--  CÓMO APAGARLO (no borra datos de finanzas):
--    drop trigger if exists proyectos_registrar_cambio on public.proyectos;
--    drop trigger if exists miembros_proteger_reclamo on public.miembros;
-- ============================================================
