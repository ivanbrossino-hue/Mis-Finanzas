-- ============================================================
--  Mercado Pago: revisión de los últimos 30 días + transferencias entre ustedes
--
--  Qué agrega:
--  1. Una revisión diaria (y un botón en la app) que mira los últimos 30 días de Mercado Pago y deja en "Pendientes"
--     solo lo que NO está cargado. Nunca registra nada sola: vos elegís Registrar o Ignorar.
--  2. Las transferencias entre tu cuenta y la de tu pareja (MP_ACCESS_TOKEN y MP_ACCESS_TOKEN_2) no se sugieren como gasto.
--     Si tu pareja recibe en otra cuenta (otro banco), tocás "Entre nosotros" una vez y esa cuenta queda reconocida.
--
--  Orden: PRIMERO correr esto y DESPUÉS redesplegar `gasto-rapido` (la función nueva escribe las columnas nuevas;
--  la vieja las ignora, así que este SQL no rompe nada mientras tanto).
--  Se puede correr más de una vez.
-- ============================================================

-- 1) Dos columnas nuevas en las propuestas
alter table public.movimientos_pendientes
  add column if not exists contraparte text check (contraparte is null or contraparte ~ '^mpc_[0-9a-f]{24}$'),  -- huella de la otra cuenta (nunca el id real)
  add column if not exists interna boolean not null default false;                                                -- plata entre ustedes: no es gasto ni ingreso
create index if not exists movimientos_pendientes_contraparte_idx
  on public.movimientos_pendientes (proyecto_id, contraparte) where contraparte is not null;

-- 2) Cuentas marcadas como "entre nosotros" (solo las usa la función, con service_role)
create table if not exists public.mp_contrapartes_internas (
  proyecto_id uuid not null references public.proyectos(id) on delete cascade,
  contraparte text not null check (contraparte ~ '^mpc_[0-9a-f]{24}$'),
  creado_por  uuid references auth.users(id) on delete set null,
  creado_en   timestamptz not null default now(),
  primary key (proyecto_id, contraparte)
);
alter table public.mp_contrapartes_internas enable row level security;   -- sin policies: solo service_role
revoke all on public.mp_contrapartes_internas from anon, authenticated;

-- 3) Revisión de 30 días, todos los días a las 9:00 de Argentina (12:00 UTC).
--    Copia la dirección y el secreto del cron de cada minuto, así el secreto no se escribe en ningún archivo.
do $$
declare cmd text;
begin
  select command into cmd from cron.job where jobname = 'mercadopago-sync-mis-finanzas';
  if cmd is null then raise exception 'Primero tiene que existir el cron mercadopago-sync-mis-finanzas (nube/15-mercadopago-sync.sql)'; end if;
  if position('/gasto-rapido/mp-sync''' in cmd) = 0 then raise exception 'No reconozco la dirección del cron de Mercado Pago'; end if;
  perform cron.schedule('mercadopago-revision-30-dias', '0 12 * * *',
    replace(cmd, '/gasto-rapido/mp-sync''', '/gasto-rapido/mp-sync?revision=1'''));
end $$;

-- Para pausarla:  select cron.unschedule('mercadopago-revision-30-dias');
