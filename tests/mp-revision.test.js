// Pruebas de la revisión de Mercado Pago (sugerir lo que no está cargado, sin registrar nada, y separar la plata entre ustedes).
// Sin Supabase ni Mercado Pago reales:  node tests/mp-revision.test.js
'use strict';
const assert = require('node:assert/strict');
const sim = require('./sim-gasto-rapido.js');
const { db, env, limpiarBD, SB, PROY, USER, F } = sim;

const YO = '1001', ABI = '2002', COTO = '3003', OTRO_BANCO = '400412345';
const TOK1 = 'APP_USR-aaaaaaaaaaaaaaaaaaaaaaaaaaaa', TOK2 = 'APP_USR-bbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const USER_ABI = '33333333-3333-3333-3333-333333333333';
const hoy = F.hoyAR();
const haceDias = (n) => new Date(Date.parse(hoy + 'T12:00:00Z') - n * 86400000).toISOString().slice(0, 10);
const mesDe = (f) => f.slice(0, 7);
let nPago = 0;
function pago(pagador, cobrador, monto, dias, extra = {}) {
  const f = haceDias(dias);
  return Object.assign({ id: 900000 + (++nPago), status: 'approved', operation_type: 'regular_payment', payer_id: Number(pagador), collector_id: Number(cobrador),
    transaction_amount: monto, transaction_details: { total_paid_amount: monto, net_received_amount: monto },
    date_created: f + 'T15:00:00.000-03:00', date_approved: f + 'T15:00:00.000-03:00', description: 'Coto' }, extra);
}
const transf = (de, a, monto, dias) => pago(de, a, monto, dias, { operation_type: 'money_transfer', description: '' });

function preparar() {
  limpiarBD({ previo: '2000-01' });
  Object.assign(env, { MP_ACCESS_TOKEN: TOK1, MP_ACCESS_TOKEN_2: TOK2, MP_EMAIL: 'ivan@ejemplo.com', CRON_SECRET: 'secreto-cron', MP_AUTO: '' });
  db.miembros = [
    { id: 'mm1', user_id: USER, proyecto_id: PROY, estado: 'aceptado', rol: 'dueno', email: 'ivan@ejemplo.com' },
    { id: 'mm2', user_id: USER_ABI, proyecto_id: PROY, estado: 'aceptado', rol: 'editor', email: 'abi@ejemplo.com' },
  ];
  db.usuariosJwt = { 'jwt-ivan': USER, 'jwt-abi': USER_ABI, 'jwt-lector': '44444444-4444-4444-4444-444444444444' };
  db.mp = { [TOK1]: { yo: YO, pagos: [] }, [TOK2]: { yo: ABI, pagos: [] } };
  const meses = db.proyectos[PROY].data.meses;
  for (const d of [0, 15, 32, 40]) { const mk = mesDe(haceDias(d)); meses[mk] = meses[mk] || { ingresos: [], gastos: [], movimientos: [] }; }
}
const mov = (monto, dias, id) => { const f = haceDias(dias); db.proyectos[PROY].data.meses[mesDe(f)].movimientos.push({ id: id || 'm' + Math.random(), fecha: f, categoria: 'alimentacion', monto }); };
async function llamar(ruta, { cron, jwt, cuerpo } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cron) headers['x-cron-secret'] = cron;
  if (jwt) headers.Authorization = 'Bearer ' + jwt;
  const r = await sim.manejador()(new Request(`${SB}/functions/v1/gasto-rapido${ruta}`, { method: 'POST', headers, body: JSON.stringify(cuerpo || {}) }));
  return { status: r.status, json: await r.json().catch(() => null), cors: r.headers.get('Access-Control-Allow-Origin') };
}
const revisionCron = () => llamar('/mp-sync?revision=1', { cron: 'secreto-cron' });
const pendientes = () => db.pendientes.filter((p) => p.estado === 'pendiente');

let ok = 0, fallos = 0;
async function prueba(nombre, fn) {
  preparar();
  try { await fn(); ok++; console.log('  ✔ ' + nombre); }
  catch (e) { fallos++; console.log('  ✘ ' + nombre + '\n      ' + String(e.stack || e.message).split('\n').slice(0, 4).join('\n      ')); }
}

(async () => {
  console.log('Mercado Pago — revisión de 30 días (simulada)');

  await prueba('Sugiere lo que falta, no lo que ya está cargado a mano, y no toca los datos de la app', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 12500, 10), pago(YO, COTO, 5000, 5, { description: 'Farmacia' }));
    mov(5000, 4);                                     // cargado a mano un día después, mismo monto
    const antes = JSON.stringify(db.proyectos[PROY]);
    const r = await revisionCron();
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.nuevos, 1); assert.equal(r.json.ya_cargados, 1); assert.equal(r.json.auto_registrados, 0);
    assert.deepEqual(pendientes().map((p) => [p.monto, p.comercio]), [[12500, 'Coto']]);
    assert.equal(JSON.stringify(db.proyectos[PROY]), antes, 'la revisión no registra nada en la app');
  });

  await prueba('Redondeos: $1 o 1 % de diferencia y hasta 3 días cuentan como ya cargado; más que eso, no', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 10080, 6), pago(YO, COTO, 7000, 12), pago(YO, COTO, 3000, 20));
    mov(10000, 6); mov(7000, 16); mov(2900, 20);       // 0,8 % (sí) · 4 días (no) · 3,3 % (no)
    const r = await revisionCron();
    assert.equal(r.json.ya_cargados, 1); assert.equal(r.json.nuevos, 2);
    assert.deepEqual(pendientes().map((p) => p.monto).sort((a, b) => a - b), [3000, 7000]);
  });

  await prueba('Dos pagos iguales y uno solo cargado: sugiere el otro (cada registro tapa un solo pago)', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 2000, 3, { description: 'Café' }), pago(YO, COTO, 2000, 3, { description: 'Café' }));
    mov(2000, 3);
    const r = await revisionCron();
    assert.equal(r.json.ya_cargados, 1); assert.equal(r.json.nuevos, 1);
  });

  await prueba('Lo registrado desde una sugerencia de Mercado Pago no tapa a otro pago del mismo monto', async () => {
    const viejo = pago(YO, COTO, 8000, 2);
    db.mp[TOK1].pagos.push(viejo);
    await revisionCron();
    const p = pendientes()[0];
    p.estado = 'registrado'; p.movimiento_id = 'rp_' + p.id; mov(8000, 2, 'rp_' + p.id);   // lo registraste desde Pendientes
    db.mp[TOK1].pagos.push(pago(YO, COTO, 8000, 1));                                       // otra compra igual, no cargada
    const r = await revisionCron();
    assert.equal(r.json.ya_estaban, 1); assert.equal(r.json.nuevos, 1); assert.equal(r.json.ya_cargados, 0);
  });

  await prueba('Lo que ya ignoraste o registraste no se vuelve a sugerir', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 4500, 8));
    await revisionCron();
    pendientes()[0].estado = 'ignorado';
    const r = await revisionCron();
    assert.equal(r.json.nuevos, 0); assert.equal(r.json.ya_estaban, 1); assert.equal(pendientes().length, 0);
  });

  await prueba('Transferencias entre tu cuenta y la de Abi: no se sugieren (ni como gasto ni como ingreso)', async () => {
    const t1 = transf(YO, ABI, 30000, 5), t2 = transf(ABI, YO, 15000, 9);
    db.mp[TOK1].pagos.push(t1, t2); db.mp[TOK2].pagos.push(t1, t2);    // aparecen en las dos cuentas
    db.mp[TOK2].pagos.push(pago(ABI, COTO, 9000, 4));                  // un gasto de Abi sí se sugiere
    const r = await revisionCron();
    assert.equal(r.json.entre_ustedes, 2); assert.equal(r.json.nuevos, 1);
    assert.deepEqual(pendientes().map((p) => p.monto), [9000]);
    const int = db.pendientes.filter((p) => p.interna);
    assert.equal(int.length, 2); assert.ok(int.every((p) => p.estado === 'ignorado'));
    const r2 = await revisionCron();
    assert.equal(r2.json.nuevos, 0); assert.equal(r2.json.entre_ustedes, 0);   // guardadas: no se vuelven a mirar
  });

  await prueba('"Entre nosotros": marca la transferencia y las próximas a esa cuenta ya no se sugieren', async () => {
    db.mp[TOK1].pagos.push(transf(YO, OTRO_BANCO, 20000, 6), transf(YO, OTRO_BANCO, 5000, 2), pago(YO, COTO, 3100, 2));
    await revisionCron();
    assert.equal(pendientes().length, 3);
    const t = pendientes().find((p) => p.monto === 20000);
    assert.match(t.contraparte, /^mpc_[0-9a-f]{24}$/);
    assert.ok(!JSON.stringify(t).includes(OTRO_BANCO), 'nunca se guarda el id real de la otra cuenta (solo sus últimos 4 números en el nombre)');
    assert.equal(pendientes().find((p) => p.monto === 3100).contraparte, null, 'a un comercio no se le ofrece "Entre nosotros"');
    const r = await llamar('/mp-interna', { jwt: 'jwt-abi', cuerpo: { id: t.id } });
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.ocultas.length, 2); assert.equal(r.cors, '*');
    assert.deepEqual(pendientes().map((p) => p.monto), [3100]);
    db.mp[TOK1].pagos.push(transf(YO, OTRO_BANCO, 7000, 0));
    const r2 = await revisionCron();
    assert.equal(r2.json.entre_ustedes, 1); assert.equal(r2.json.nuevos, 0);
  });

  await prueba('"Entre nosotros": sin sesión 401, lector 403, un comercio 400, y no deja marcar algo ya resuelto', async () => {
    db.mp[TOK1].pagos.push(transf(YO, OTRO_BANCO, 20000, 6), pago(YO, COTO, 3100, 2));
    await revisionCron();
    const t = pendientes().find((p) => p.monto === 20000), c = pendientes().find((p) => p.monto === 3100);
    assert.equal((await llamar('/mp-interna', { cuerpo: { id: t.id } })).status, 401);
    assert.equal((await llamar('/mp-interna', { jwt: 'jwt-lector', cuerpo: { id: t.id } })).status, 403);
    assert.equal((await llamar('/mp-interna', { jwt: 'jwt-ivan', cuerpo: { id: c.id } })).status, 400);
    t.estado = 'registrado';
    assert.equal((await llamar('/mp-interna', { jwt: 'jwt-ivan', cuerpo: { id: t.id } })).status, 409);
    assert.equal(db.internas.length, 0);
  });

  await prueba('La revisión nunca registra sola, aunque MP_AUTO esté prendido y el comercio sea conocido', async () => {
    env.MP_AUTO = 'true';
    db.pendientes.push({ id: 'x1', proyecto_id: PROY, origen: 'mercadopago', estado: 'registrado', comercio_norm: 'coto', categoria_final: 'alimentacion', fila_final: null, huella: 'h'.repeat(64), creado_en: '2020-01-01', resuelto_en: '2020-01-01' });
    db.mp[TOK1].pagos.push(pago(YO, COTO, 6400, 3));
    const r = await revisionCron();
    assert.equal(r.json.auto_registrados, 0); assert.equal(r.json.nuevos, 1);
    assert.equal(pendientes()[0].categoria_sugerida, 'alimentacion', 'igual sugiere la categoría que ya conoce');
  });

  await prueba('El cron de cada minuto también salta lo ya cargado y la plata entre ustedes', async () => {
    db.mp[TOK1].pagos.push(transf(YO, ABI, 10000, 0), pago(YO, COTO, 2500, 0), pago(YO, COTO, 1800, 1));
    mov(2500, 0);
    const r = await llamar('/mp-sync', { cron: 'secreto-cron' });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.nuevos, 1); assert.equal(r.json.ya_cargados, 1); assert.equal(r.json.entre_ustedes, 1);
    assert.ok(db.mpPedidos.every((x) => !x.includes('offset=50')), 'el cron de cada minuto lee una sola página');
    assert.ok(db.mpPedidos.some((x) => x.includes('NOW-2DAYS')));
  });

  await prueba('Revisión: lee 30 días y varias páginas (hasta 300 pagos por cuenta)', async () => {
    for (let i = 0; i < 120; i++) db.mp[TOK1].pagos.push(pago(YO, COTO, 100 + i, i % 28));
    const r = await revisionCron();
    assert.equal(r.json.revisados, 120); assert.equal(r.json.nuevos, 120);
    assert.ok(db.mpPedidos.some((x) => x.includes('NOW-30DAYS') && x.includes('offset=100')));
  });

  await prueba('Botón de la app: sesión válida y editor; una vez cada 2 minutos', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 12500, 10));
    assert.equal((await llamar('/mp-revisar', {})).status, 401);
    assert.equal((await llamar('/mp-revisar', { jwt: 'mfa_' + 'x'.repeat(43) })).status, 401);
    assert.equal((await llamar('/mp-revisar', { jwt: 'jwt-lector' })).status, 403);
    const r = await llamar('/mp-revisar', { jwt: 'jwt-abi' });
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.nuevos, 1); assert.equal(r.cors, '*');
    assert.ok(!('proyectoId' in r.json));
    assert.equal((await llamar('/mp-revisar', { jwt: 'jwt-ivan' })).status, 429);
  });

  await prueba('Si falla la cuenta de Abi, la tuya se revisa igual', async () => {
    db.mp[TOK1].pagos.push(pago(YO, COTO, 12500, 10));
    delete db.mp[TOK2];
    const r = await revisionCron();
    assert.equal(r.status, 200); assert.equal(r.json.cuentas, 1); assert.equal(r.json.nuevos, 1);
  });

  await prueba('Sin el secreto del cron no corre', async () => {
    assert.equal((await llamar('/mp-sync?revision=1', { cron: 'otro' })).status, 401);
    assert.equal(db.pendientes.length, 0);
  });

  console.log(`\n${ok} bien, ${fallos} con falla`);
  process.exit(fallos ? 1 : 0);
})();
