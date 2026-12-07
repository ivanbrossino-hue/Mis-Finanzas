-- ============================================================
--  Mercado Pago -> Mis Finanzas: lee los pagos de tu cuenta cada minuto
--  (transferencias enviadas, pagos con QR, dinero recibido) y los deja como
--  propuestas en "Pendientes" de la app (o los registra solos si ya conocen
--  el comercio y activaste MP_AUTO). Corre solo en Supabase (pg_cron + pg_net,
--  gratis en el plan Free). Reemplaza a las notificaciones de Android.
--
--  ANTES de correr esto:
--  1. Redesplegá la función `gasto-rapido` (tiene la ruta nueva /mp-sync).
--  2. Cargá en Edge Functions -> Secrets:
--       MP_ACCESS_TOKEN  el Access Token de PRODUCCIÓN de tu aplicación de Mercado Pago (APP_USR-...)
--       MP_EMAIL         tu mail de la app (el de tu cuenta de Google)
--       CRON_SECRET      una palabra secreta larga (la misma que usás en resumen-semanal, si ya la tenés)
--     Opcionales: MP_AUTO=true (registra solo lo que ya conoce), MP_DIAS=2 (cuántos días mira hacia atrás, de 1 a 7).
--  3. Reemplazá 'REEMPLAZAR_CON_EL_MISMO_CRON_SECRET' por esa misma palabra.
-- ============================================================

-- 1) La app ya sabe mostrar el origen 'mercadopago': hay que permitirlo en la tabla
alter table public.movimientos_pendientes drop constraint if exists movimientos_pendientes_origen_check;
alter table public.movimientos_pendientes
  add constraint movimientos_pendientes_origen_check
  check (origen in ('android-notif', 'ios-comprobante', 'manual', 'mercadopago'));

-- 2) El cron: cada minuto (aviso casi inmediato). Si ya lo habías programado cada 10, este schedule lo reemplaza (mismo nombre)
create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'mercadopago-sync-mis-finanzas',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://iivjrpfkwkxgxzgyzrvq.supabase.co/functions/v1/gasto-rapido/mp-sync',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'REEMPLAZAR_CON_EL_MISMO_CRON_SECRET'),
    body := '{}'::jsonb
  );
  $$
);

-- Para pausarlo:  select cron.unschedule('mercadopago-sync-mis-finanzas');
-- Para ver qué pasó en las últimas corridas:
--   select status_code, content, created from net._http_response order by created desc limit 5;

-- Registro de auditoría de la sincronización (solo lo ve el servidor; sin montos ni nombres)
create table if not exists public.mp_sync_log (
  id bigint generated always as identity primary key,
  proyecto_id uuid,
  resultado text not null,
  datos jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
alter table public.mp_sync_log enable row level security;   -- sin policies: solo service_role
revoke all on public.mp_sync_log from anon, authenticated;
-- Se limpia solo: guarda 60 días
select cron.schedule('mp-sync-log-limpieza', '17 4 * * *', $$delete from public.mp_sync_log where creado_en < now() - interval '60 days'$$);
