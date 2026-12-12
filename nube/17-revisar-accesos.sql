-- ============================================================
--  Revisión de accesos — SOLO LECTURA (no cambia nada). Supabase → SQL Editor → pegar → Run.
--  Devuelve una sola tabla: cada fila es algo para mirar. "ojo" = vale la pena revisarlo.
-- ============================================================
with
p as (select id from public.proyectos),
filas as (
  -- 1. Cuentas que entraron alguna vez a la app (login con Google)
  select 10 as orden, 'Cuenta registrada' as que, u.email as detalle,
         'creada ' || to_char(u.created_at at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI')
         || ' · último ingreso ' || coalesce(to_char(u.last_sign_in_at at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI'), 'nunca') as info,
         '' as ojo
  from auth.users u
  union all
  -- 2. Quién es miembro de cada proyecto y con qué rol
  select 20, 'Miembro de un proyecto', m.email, m.rol || ' · ' || m.estado || ' · proyecto ' || left(m.proyecto_id::text, 8),
         case when m.rol = 'dueno' and pr.dueno_id is distinct from m.user_id then 'OJO: figura como dueño pero el proyecto no es suyo' else '' end
  from public.miembros m join public.proyectos pr on pr.id = m.proyecto_id
  union all
  -- 3. Links de invitación todavía usables
  select 30, 'Link de invitación vigente', 'rol ' || l.rol, 'vence ' || to_char(l.expira_en at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI'),
         'ojo: cualquiera con este link entra a tu proyecto; borralo si no lo vas a usar'
  from public.invitaciones_link l where l.usado_por is null and l.expira_en > now()
  union all
  -- 4. Tokens de atajos/detector que pueden cargar gastos
  select 40, 'Token de atajo activo', t.dispositivo || ' (' || t.alcance || ')',
         'creado ' || to_char(t.creado_en at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY') || ' · último uso ' ||
         coalesce(to_char(t.ultimo_uso at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI'), 'nunca'),
         case when t.ultimo_uso is null or t.ultimo_uso < now() - interval '30 days' then 'ojo: no se usa hace rato, revocalo si no lo reconocés' else '' end
  from public.tokens_atajo t where not t.revocado
  union all
  -- 5. Chats de Telegram vinculados (pueden cargar gastos por el bot)
  select 50, 'Chat de Telegram vinculado', 'chat ' || b.chat_id::text, 'desde ' || to_char(b.created_at at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY'), ''
  from public.bot_vinculos b
  union all
  -- 6. Último guardado de cada proyecto
  select 60, 'Último guardado', 'proyecto ' || left(pr.id::text, 8), 'rev ' || pr.rev || ' · por ' || coalesce(pr.updated_by, '?') || ' · ' ||
         to_char(pr.updated_at at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI'), ''
  from public.proyectos pr
  union all
  -- 7. Tabla vieja "finanzas": si sigue abierta, cualquiera con la clave pública de la app la lee y la escribe
  select 70, 'Tabla vieja finanzas', case when to_regclass('public.finanzas') is null then 'ya no existe' else 'sigue existiendo' end,
         case when to_regclass('public.finanzas') is not null and has_table_privilege('anon', 'public.finanzas', 'select')
              then 'abierta para cualquiera (anon)' else 'cerrada' end,
         case when to_regclass('public.finanzas') is not null and has_table_privilege('anon', 'public.finanzas', 'select')
              then 'OJO: correr nube/11-cerrar-tabla-legado.sql' else '' end
  union all
  select 71, 'Función de diagnóstico debug_mi_uid', case when to_regprocedure('public.debug_mi_uid()') is null then 'ya no existe' else 'sigue existiendo' end, '',
         case when to_regprocedure('public.debug_mi_uid()') is not null then 'ojo: borrarla (nube/11)' else '' end
  union all
  -- 8. Mercado Pago: lo último que hizo la sincronización
  select 80, 'Sincronización Mercado Pago', l.resultado, to_char(l.creado_en at time zone 'America/Argentina/Buenos_Aires', 'DD/MM/YY HH24:MI') || ' · ' || l.datos::text, ''
  from (select * from public.mp_sync_log order by creado_en desc limit 10) l
  union all
  -- 9. El mismo pago cargado dos veces (detector del celular + Mercado Pago por API) en los últimos 30 días
  select 90, 'Posible pago duplicado', a.tipo || ' $' || a.monto::text || ' el ' || to_char(a.fecha, 'DD/MM'),
         a.origen || ' (' || a.estado || ') y ' || b.origen || ' (' || b.estado || ')',
         'OJO: si los dos están registrados, ese pago se sumó dos veces'
  from public.movimientos_pendientes a
  join public.movimientos_pendientes b on b.proyecto_id = a.proyecto_id and b.tipo = a.tipo and b.monto = a.monto
       and b.fecha = a.fecha and b.id > a.id and b.origen <> a.origen
  where a.creado_en > now() - interval '30 days'
    and a.estado in ('registrado', 'auto_registrado') and b.estado in ('registrado', 'auto_registrado')
)
select que, detalle, info, ojo from filas order by orden, info;
