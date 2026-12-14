-- ============================================================
--  Recordatorios de vencimientos por push — NO ESTÁ CORRIDO.
--  Antes de correrlo:
--  1. Pegá nube/recordatorios-vencimientos/index.ts como Edge Function
--     nueva con ese mismo nombre.
--  2. Cargale los mismos secretos que tiene resumen-semanal
--     (CRON_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).
--  3. Reemplazá 'REEMPLAZAR_CON_EL_MISMO_SECRETO' por el CRON_SECRET.
--  Solo agrega un cron: no crea ni cambia tablas ni datos.
-- ============================================================

-- Todos los días 12:00 UTC = 9:00 hora Argentina
select cron.schedule(
  'recordatorios-vencimientos-mis-finanzas',
  '0 12 * * *',
  $$
  select net.http_post(
    url := 'https://iivjrpfkwkxgxzgyzrvq.supabase.co/functions/v1/recordatorios-vencimientos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'REEMPLAZAR_CON_EL_MISMO_SECRETO'),
    body := '{}'::jsonb
  );
  $$
);

-- Para sacarlo: select cron.unschedule('recordatorios-vencimientos-mis-finanzas');
