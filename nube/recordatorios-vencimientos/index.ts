// ============================================================
//  Mis Finanzas — Recordatorios de vencimientos (push automático)
//  NO ESTÁ ACTIVA: hay que pegarla en Supabase (Edge Functions → nueva
//  función "recordatorios-vencimientos") y programar el cron de
//  nube/19-cron-recordatorios.sql. Mientras tanto la app muestra los
//  vencimientos en Inicio, pero no manda avisos.
//
//  Una vez por día recorre los proyectos y avisa por push lo que vence
//  hoy o en los próximos 2 días y todavía no está marcado como pagado:
//   - gastos fijos con día de vencimiento (gasto.vence, o el de la misma
//     fila en un mes anterior) y sin gasto.pagado
//   - cuotas de deudas activas con deuda.vence y sin pago en el mes
//  Usa el mismo secreto (CRON_SECRET) y las mismas claves VAPID que
//  resumen-semanal. No escribe nada en la base: solo lee y manda pushes.
// ============================================================
import webpush from "npm:web-push@3.6.7";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CRON_SECRET = Deno.env.get("CRON_SECRET") ?? "";
const DIAS_ANTES = 2;

function headersServicio(extra: Record<string, string> = {}) {
  return { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json", ...extra };
}
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:ivan@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);
// Hora Argentina (UTC-3), igual que resumen-semanal
function ahoraArg(): Date { return new Date(Date.now() - 3 * 3600 * 1000); }
function money(n: number): string { return "$ " + Math.round(n).toLocaleString("es-AR"); }
function norm(s: string): string { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }

function venceDe(g: any, data: any, key: string): number {
  if (g.vence) return Number(g.vence) || 0;
  const meses = Object.keys(data.meses || {}).filter((k) => k < key).sort().reverse();
  for (const k of meses) {
    for (const p of (data.meses[k].gastos || [])) {
      if (p.vence && p.categoria === g.categoria && norm(p.nombre) === norm(g.nombre)) return Number(p.vence) || 0;
    }
  }
  return 0;
}

Deno.serve(async (req) => {
  if (!CRON_SECRET || req.headers.get("x-cron-secret") !== CRON_SECRET) return json({ error: "forbidden" }, 403);
  try {
    const hoy = ahoraArg();
    const key = `${hoy.getUTCFullYear()}-${String(hoy.getUTCMonth() + 1).padStart(2, "0")}`;
    const diaHoy = hoy.getUTCDate();
    const proyectosRes = await fetch(`${SB_URL}/rest/v1/proyectos?select=id,data`, { headers: headersServicio() });
    const proyectos = proyectosRes.ok ? await proyectosRes.json() : [];
    let enviados = 0;

    for (const p of proyectos) {
      const data = p?.data || {};
      const mes = data.meses?.[key];
      if (!mes) continue;
      const items: { nombre: string; monto: number; dia: number }[] = [];
      const compras: Record<string, number> = {};
      (mes.movimientos || []).forEach((mv: any) => { if (mv.filaId) compras[mv.filaId] = (compras[mv.filaId] || 0) + 1; });
      for (const g of (mes.gastos || [])) {
        if (g.bot || compras[g.id] || !(Number(g.monto) > 0) || g.pagado) continue;
        const v = venceDe(g, data, key);
        if (v && v >= diaHoy && v - diaHoy <= DIAS_ANTES) items.push({ nombre: g.nombre || "Gasto fijo", monto: Number(g.monto) || 0, dia: v });
      }
      const pagos = mes.deudasPagadas || {};
      for (const d of (data.deudas || [])) {
        if (d.activa === false || pagos[d.id] || !d.vence || !(Number(d.cuotaMensual) > 0)) continue;
        const v = Number(d.vence);
        if (v >= diaHoy && v - diaHoy <= DIAS_ANTES) items.push({ nombre: d.nombre, monto: Number(d.cuotaMensual) || 0, dia: v });
      }
      if (!items.length) continue;
      items.sort((a, b) => a.dia - b.dia);
      const cuando = (dia: number) => dia === diaHoy ? "hoy" : dia - diaHoy === 1 ? "mañana" : `el ${dia}`;
      const cuerpo = items.length === 1
        ? `${items[0].nombre} vence ${cuando(items[0].dia)}: ${money(items[0].monto)}.`
        : `Vencen ${items.length} pagos: ` + items.map((x) => `${x.nombre} ${cuando(x.dia)} (${money(x.monto)})`).join(", ") + ".";

      const subsRes = await fetch(`${SB_URL}/rest/v1/push_subscripciones?proyecto_id=eq.${p.id}&select=id,endpoint,p256dh,auth`, { headers: headersServicio() });
      const subs = subsRes.ok ? await subsRes.json() : [];
      if (!subs.length) continue;
      const payload = JSON.stringify({ titulo: "Vencimientos", cuerpo, tag: `venc-${key}-${diaHoy}` });
      await Promise.all(subs.map(async (s: any) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
          enviados++;
        } catch (e: any) {
          if (e && (e.statusCode === 404 || e.statusCode === 410)) {
            await fetch(`${SB_URL}/rest/v1/push_subscripciones?id=eq.${s.id}`, { method: "DELETE", headers: headersServicio() });
          } else console.error("push falló:", s.id, e);
        }
      }));
    }
    return json({ ok: true, proyectos: proyectos.length, enviados });
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
