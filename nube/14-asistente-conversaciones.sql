-- ============================================================
--  Mis Finanzas AI — conversaciones del asistente, por usuario
--
--  Hasta ahora las conversaciones viajaban dentro de proyectos.data (estado.chats), o sea que
--  TODOS los miembros del proyecto (dueño, editores y lectores) podían leerlas. Estas dos tablas
--  las separan: cada conversación y cada mensaje pertenece a UN usuario (user_id = auth.uid())
--  y solo ese usuario puede verlos, crearlos, renombrarlos o borrarlos.
--
--  Pegar en el SQL Editor de Supabase y ejecutar una vez. Es seguro volver a correrlo.
--  Hasta que se ejecute, la app sigue funcionando como antes (usa estado.chats).
--  NO borra nada de lo existente: las conversaciones viejas siguen en proyectos.data; la app las
--  copia a estas tablas (solo las del usuario que abre la app) la primera vez.
-- ============================================================

create table if not exists public.asistente_conversaciones (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo         text not null default 'Conversación' check (char_length(titulo) <= 120),
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.asistente_mensajes (
  id              uuid primary key default gen_random_uuid(),
  conversacion_id uuid not null references public.asistente_conversaciones(id) on delete cascade,
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rol             text not null check (rol in ('user', 'assistant')),
  texto           text not null default '' check (char_length(texto) <= 20000),
  texto_ia        text check (texto_ia is null or char_length(texto_ia) <= 20000),
  origen          text not null default 'texto' check (origen in ('texto', 'voz')),
  -- Solo metadatos de los archivos (nombre, tipo, tamaño). El contenido NO se guarda.
  adjuntos        jsonb,
  -- Foto de la tarjeta de datos que se mostró con esa respuesta (cifras reales de la app en ese momento)
  visual          jsonb,
  creado_en       timestamptz not null default now()
);

create index if not exists asistente_conversaciones_usuario_idx
  on public.asistente_conversaciones (user_id, actualizado_en desc);
create index if not exists asistente_mensajes_conversacion_idx
  on public.asistente_mensajes (conversacion_id, creado_en);

alter table public.asistente_conversaciones enable row level security;
alter table public.asistente_mensajes enable row level security;

-- Conversaciones: solo las propias
drop policy if exists "conversaciones propias" on public.asistente_conversaciones;
create policy "conversaciones propias" on public.asistente_conversaciones for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Mensajes: solo los propios, y solo dentro de una conversación propia
-- (así nadie puede escribir mensajes en la conversación de otro aunque conozca su id)
drop policy if exists "mensajes propios" on public.asistente_mensajes;
create policy "mensajes propios" on public.asistente_mensajes for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.asistente_conversaciones c
      where c.id = asistente_mensajes.conversacion_id and c.user_id = auth.uid()
    )
  );

-- Sin acceso para usuarios no autenticados
revoke all on public.asistente_conversaciones from anon;
revoke all on public.asistente_mensajes from anon;
grant select, insert, update, delete on public.asistente_conversaciones to authenticated;
grant select, insert, update, delete on public.asistente_mensajes to authenticated;

-- Verificación (opcional): debe devolver 2 filas con rowsecurity = true
-- select tablename, rowsecurity from pg_tables where tablename in ('asistente_conversaciones', 'asistente_mensajes');
