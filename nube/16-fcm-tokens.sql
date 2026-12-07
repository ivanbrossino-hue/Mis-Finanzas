-- Mis Finanzas: tokens de Firebase Cloud Messaging del APK de Android (avisos instantáneos de pagos de Mercado Pago)
create table if not exists public.fcm_tokens (
  id bigint generated always as identity primary key,
  token text not null unique,
  proyecto_id uuid not null,
  user_id uuid,
  dispositivo text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists fcm_tokens_proyecto on public.fcm_tokens (proyecto_id);
alter table public.fcm_tokens enable row level security;   -- sin policies: solo la Edge Function (service_role)
revoke all on public.fcm_tokens from anon, authenticated;
