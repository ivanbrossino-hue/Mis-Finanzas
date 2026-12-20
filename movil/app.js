/* ===========================================================
   Mis Finanzas — lógica de la aplicación
   Todo se guarda automáticamente en este navegador (localStorage).
   =========================================================== */

(function () {
  'use strict';

  // ---------- Configuración de categorías ----------
  // `icon` (emoji) se sigue usando en los <option> de los selectores, donde no
  // entra un SVG; `cn` es el color de categoría del rediseño (--c1 a --c7) y
  // `svg` el trazo del ícono que se dibuja en las fichas de categoría.
  const CATEGORIAS = [
    { id: 'vivienda',        nombre: 'Vivienda',              icon: '🏠', cn: 1, color: 'var(--c1)', svg: '<path d="M4 11l8-6 8 6v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>' },
    { id: 'trabajo',         nombre: 'Trabajo',               icon: '💼', cn: 4, color: 'var(--c4)', svg: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>' },
    { id: 'alimentacion',    nombre: 'Alimentación',          icon: '🛒', cn: 2, color: 'var(--c2)', svg: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>' },
    { id: 'transporte',      nombre: 'Transporte',            icon: '🚗', cn: 10, color: 'var(--c10)', svg: '<path d="M5 17h14M6 17l1.4-5.2A2 2 0 019.3 10h5.4a2 2 0 011.9 1.8L18 17"/><circle cx="8" cy="17.5" r="1.4"/><circle cx="16" cy="17.5" r="1.4"/>' },
    { id: 'salud',           nombre: 'Salud',                 icon: '🏥', cn: 5, color: 'var(--c5)', svg: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>' },
    { id: 'educacion',       nombre: 'Educación',             icon: '📚', cn: 8, color: 'var(--c8)', svg: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5V5.5M8 7h8"/>' },
    { id: 'mascota',         nombre: 'Mascota',               icon: '🐾', cn: 9, color: 'var(--c9)', svg: '<circle cx="6.5" cy="11" r="1.7"/><circle cx="10.5" cy="6.5" r="1.7"/><circle cx="15.5" cy="6.5" r="1.7"/><circle cx="19" cy="11" r="1.7"/><path d="M8 18c0-2.6 1.8-4.5 4-4.5s4 1.9 4 4.5c0 1.4-1.2 2.2-4 2.2s-4-.8-4-2.2z"/>' },
    { id: 'entretenimiento', nombre: 'Entretenimiento',       icon: '🎬', cn: 7, color: 'var(--c7)', svg: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>' },
    { id: 'ropa',            nombre: 'Ropa / Personal',       icon: '👕', cn: 12, color: 'var(--c12)', svg: '<path d="M8 4L3 7l2.5 4L8 10v10h8V10l2.5 1L21 7l-5-3a4 4 0 01-8 0z"/>' },
    { id: 'seguros',         nombre: 'Seguros / Imprevistos', icon: '🛡️', cn: 11, color: 'var(--c11)', svg: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>' },
    { id: 'ahorro',          nombre: 'Ahorro e Inversión',    icon: '💰', cn: 6, color: 'var(--c6)', svg: '<path d="M12 3v18M16 7.5C16 6 14.2 5 12 5S8 6 8 7.800c0 4 8 2.200 8 6.200C16 16 14.200 17 12 17s-4-1-4-2.500"/>' },
  ];
  const CAT_MAP = {};
  CATEGORIAS.forEach(function (c) { CAT_MAP[c.id] = c; });

  // ---------- Íconos (trazo, 24x24) ----------
  const ICONOS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 6.1A9.800 9.800 0 0112 6c6.500 0 10 6 10 6a17 17 0 01-3.200 3.900M6.600 7.600C3.700 9.400 2 12 2 12s3.500 6 10 6c1.600 0 3-.3 4.300-.8"/><path d="M9.900 9.900a3 3 0 004.200 4.200"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A1.5 1.5 0 016.5 5H15"/>',
    volume: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    volumeOff: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    card: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'
  };
  function ico(nombre, tam, grosor) {
    tam = tam || 20;
    return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (grosor || 2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[nombre] || '') + '</svg>';
  }
  // Ficha cuadrada de categoría (ícono de trazo sobre el color de la categoría)
  function tileCat(catId, chica) {
    var c = CAT_MAP[catId];
    var cn = c ? c.cn : 4;
    var tam = chica ? 16 : 22;
    var trazo = c ? c.svg : '<circle cx="12" cy="12" r="2"/>';
    return '<span class="tile ct' + cn + (chica ? ' s' : '') + '"><svg width="' + tam + '" height="' + tam +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + trazo + '</svg></span>';
  }
  // Estado de un presupuesto según lo gastado: en rango (< 75 %), al límite (75–100 %) o excedida (> 100 %)
  function estadoPresupuesto(gastado, tope) {
    var ratio = tope > 0 ? gastado / tope : 0;
    if (ratio > 1) return { clave: 'bad', texto: 'Excedida', color: 'var(--bad)', badge: 'b-bad', ratio: ratio };
    if (ratio >= 0.75) return { clave: 'warn', texto: 'Al límite', color: 'var(--warn)', badge: 'b-warn', ratio: ratio };
    return { clave: 'ok', texto: 'En rango', color: 'var(--ok)', badge: 'b-ok', ratio: ratio };
  }

  // ---------- Tema claro / oscuro ----------
  const TEMA_KEY = 'misFinanzas_tema';
  function temaActual() { return document.documentElement.classList.contains('claro') ? 'claro' : 'oscuro'; }
  function temaPreferidoInicial() {
    var t = null;
    try { t = localStorage.getItem(TEMA_KEY); } catch (e) {}
    if (t === 'claro' || t === 'oscuro') return t;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'claro' : 'oscuro';
  }
  function aplicarTema(t, guardarEleccion) {
    var h = document.documentElement;
    h.classList.remove('oscuro', 'claro'); h.classList.add(t);
    var meta = document.getElementById('metaTheme');
    if (meta) meta.setAttribute('content', t === 'claro' ? '#EAF1F6' : '#07110D');
    if (guardarEleccion) { try { localStorage.setItem(TEMA_KEY, t); } catch (e) {} }
    var bc = document.getElementById('temaClaroBtn'), bo = document.getElementById('temaOscuroBtn');
    if (bc) bc.classList.toggle('sel', t === 'claro');
    if (bo) bo.classList.toggle('sel', t === 'oscuro');
    var tb = document.getElementById('temaBtn');
    if (tb) tb.setAttribute('aria-label', t === 'claro' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
    // Los gráficos (Chart.js) pintan con colores concretos: hay que redibujarlos
    if (estado) { try { render(false); } catch (e) {} }
  }
  // Colores de los gráficos leídos de las variables CSS del tema activo
  function colorCss(nombre, respaldo) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
    return v || respaldo;
  }

  // Nombre de la línea "acumuladora" donde se suman las compras de cada categoría.
  // (Para Alimentación se junta con tu línea "Supermercado / almacén".)
  const ACC_NOMBRE = { alimentacion: 'Supermercado / almacén' };
  function nombreAcumulador(cat) { return ACC_NOMBRE[cat] || 'Compras'; }

  // Nombre de categoría (respeta el que el usuario haya personalizado)
  function getCatNombre(id) {
    return (estado && estado.catNombres && estado.catNombres[id]) || (CAT_MAP[id] ? CAT_MAP[id].nombre : id);
  }

  const MESES_NOMBRE = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const STORAGE_KEY = 'misFinanzas_v1';

  // ---------- Estado ----------
  var estado = null;
  var mesActivo = null;
  var colapsadas = {}; // categorías colapsadas (solo visual)
  var evoModo = 'mensual'; // vista del gráfico: 'diario' | 'semanal' (real, del mes activo) | 'mensual' | 'anual'
  var vistaActual = 'resumen'; // 'resumen' | 'historial' — qué página se está mostrando
  var saldoOculto = localStorage.getItem('misFinanzas_saldoOculto') === '1'; // preferencia de este dispositivo, no se sincroniza

  // ---- Nube (Supabase) para sincronizar con el bot de Telegram ----
  const NUBE_KEY = 'misFinanzas_nube';
  const FILA_ID = 'main';           // id de la fila única con todo el estado
  var nubeCfg = null;               // { url, key }
  var nubeRev = -1;                 // última revisión conocida
  var nubePollTimer = null;
  var guardandoNube = false;
  var guardarNubeTimer = null;

  // ---- Cuenta con Google (login real, un proyecto por persona) ----
  // Solo se activa en la versión hosteada (http/https) — el archivo local
  // (file://) sigue funcionando como siempre, con la nube manual de arriba.
  const CUENTA_URL = 'https://iivjrpfkwkxgxzgyzrvq.supabase.co';
  const CUENTA_ANON_KEY = 'sb_publishable_T4yeLPNAAbleawDltkBKBg_Qu25uS4i';
  // Usuario del bot de Telegram (sin @), el que te dio @BotFather al crearlo.
  const TELEGRAM_BOT_USERNAME = 'misfinanzas_ivan_bot';
  // Clave pública VAPID para Web Push — la privada NUNCA va acá, vive solo
  // como secreto de la Edge Function enviar-notificacion.
  const VAPID_PUBLIC_KEY = 'BDjFnnssI1oPLD8hOWdhOUU1evVy0jtk6eYO4n2rGJgXySnUmPRuJM4xjXz8qZWhf8UdK0fyssJCJ8jQRYvsTtM';
  var sbClient = null;
  var modoCuenta = false;           // true si estamos logueados con Google
  var miUsuario = null;             // objeto user de Supabase Auth (nombre, mail, avatar)
  var miProyectoId = null;
  var miRol = null;                 // 'dueno' | 'editor' | 'lector'
  var cuentaRev = -1;
  var cuentaBase = null; // copia del último estado sincronizado con el proyecto (base de la fusión de tres vías, ver sync-merge.js)
  var cuentaPollTimer = null;
  var guardandoCuenta = false;
  var guardarCuentaTimer = null;

  // ---------- Utilidades ----------
  function uid() { return 'id' + Math.floor((performance.now() * 1000) % 1e9) + '' + (uid._c = (uid._c || 0) + 1); }

  function fmt(n) {
    n = Math.round(Number(n) || 0);
    return '$ ' + n.toLocaleString('es-AR');
  }
  function fmtCorto(n) {
    n = Number(n) || 0;
    var abs = Math.abs(n);
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(abs >= 1e7 ? 0 : 1).replace('.', ',') + 'M';
    if (abs >= 1e3) return '$' + Math.round(n / 1e3) + 'k';
    return '$' + Math.round(n);
  }
  function mesKeyLabel(key) {
    var p = key.split('-');
    return MESES_NOMBRE[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function mesCorto(key) {
    var p = key.split('-');
    return MESES_NOMBRE[parseInt(p[1], 10) - 1].slice(0, 3);
  }
  // Para etiquetas de gráficos que muestran varios meses seguidos: siempre
  // con año, para no confundir "Jul" de este año con uno de otro (ej. si se
  // crearon meses futuros sin querer con "›").
  function mesCortoConAnio(key) {
    return mesCorto(key) + ' ' + key.split('-')[0].slice(2);
  }
  function siguienteMes(key) {
    var p = key.split('-'); var y = parseInt(p[0], 10); var m = parseInt(p[1], 10);
    m++; if (m > 12) { m = 1; y++; }
    return y + '-' + (m < 10 ? '0' + m : m);
  }
  function mesAnteriorKey(key) {
    var p = key.split('-'); var y = parseInt(p[0], 10); var m = parseInt(p[1], 10);
    m--; if (m < 1) { m = 12; y--; }
    return y + '-' + (m < 10 ? '0' + m : m);
  }
  function mesesOrdenados() { return Object.keys(estado.meses).sort(); }
  // Clave del mes actual según la fecha de la compu (ej: '2026-07')
  function mesActualKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  // Copia los gastos de un mes; las líneas acumuladoras de compras arrancan en 0
  function clonarGastos(arr) {
    return (arr || []).map(function (g) {
      // El día de vencimiento se copia; "pagado" no (cada mes arranca sin pagar)
      return { id: uid(), categoria: g.categoria, nombre: g.nombre, monto: g.bot ? 0 : g.monto, bot: g.bot || undefined, vence: g.vence || undefined };
    });
  }
  // Devuelve el mes actual, creándolo si no existe (copia los gastos fijos del mes anterior)
  function asegurarMesActual() {
    var k = mesActualKey();
    if (!estado.meses[k]) {
      var previos = mesesOrdenados().filter(function (x) { return x < k; });
      var base = previos.length ? estado.meses[previos[previos.length - 1]] : null;
      estado.meses[k] = base ? {
        ingresos: base.ingresos.map(function (i) { return { id: uid(), nombre: i.nombre, monto: i.monto }; }),
        gastos: clonarGastos(base.gastos)
      } : { ingresos: [], gastos: [] };
      guardar();
    }
    return k;
  }
  function isoHoyApp() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Junta los movimientos (compras) de TODOS los meses, con la clave de mes de cada uno,
  // ordenados del más reciente al más viejo (para la página de Historial).
  function todosLosMovimientos() {
    var out = [];
    var seq = 0;
    mesesOrdenados().forEach(function (k) {
      (estado.meses[k].movimientos || []).forEach(function (mv) {
        out.push({ mv: mv, mesKey: k, seq: seq++ }); // seq = orden real de carga (fecha sola no alcanza, no tiene hora)
      });
    });
    out.sort(function (a, b) {
      if (a.mv.fecha !== b.mv.fecha) return a.mv.fecha < b.mv.fecha ? 1 : -1;
      return b.seq - a.seq; // mismo día: el que se cargó después va primero
    });
    return out;
  }

  // Primer nombre de quien usa la app (si hay cuenta). Se guarda en cada compra cargada desde acá.
  function nombreCortoUsuario() {
    if (!miUsuario) return null;
    var meta = miUsuario.user_metadata || {};
    var n = String(meta.full_name || meta.name || (miUsuario.email || '').split('@')[0] || '').trim().split(/\s+/)[0];
    return n || null;
  }

  // Busca (o crea, vacía) la fila de gastos de una categoría. sel = { id } para una fila existente o
  // { nombre } para una por nombre (si no existe se crea, como fila variable que arranca en 0 cada mes).
  function resolverFila(m, categoria, sel) {
    if (!m.gastos) m.gastos = [];
    var filas = m.gastos.filter(function (g) { return g.categoria === categoria; });
    var fila = null;
    if (sel && sel.id) fila = filas.find(function (g) { return g.id === sel.id; }) || null;
    if (!fila && sel && sel.nombre) {
      var buscado = normalizarTexto(sel.nombre);
      fila = filas.find(function (g) { return normalizarTexto(g.nombre) === buscado; }) || null;
    }
    // Sin id ni nombre: la fila acumuladora de la categoría (la que ya existe, si hay)
    if (!fila && !(sel && (sel.id || sel.nombre))) {
      var accName = nombreAcumulador(categoria);
      fila = filas.find(function (g) { return g.bot || g.nombre === accName; }) || null;
    }
    if (!fila) {
      fila = { id: uid(), categoria: categoria, nombre: String((sel && sel.nombre) || '').trim() || nombreAcumulador(categoria), monto: 0, bot: true };
      m.gastos.push(fila);
    }
    return fila;
  }

  // Registra una compra: la suma a una fila de la categoría (la que se elija, o la línea acumuladora
  // por defecto) y la anota en el historial. fila (opcional) = { id } o { nombre }.
  function registrarCompra(categoria, monto, nota, items, fecha, fila, extra) {
    var m = mesData();
    if (!m.gastos) m.gastos = [];
    if (!m.movimientos) m.movimientos = [];
    var acc;
    if (fila && (fila.id || fila.nombre)) {
      // Fila elegida a mano: se le suma el monto sin cambiarle el tipo (una fila fija como el alquiler sigue siendo fija)
      acc = resolverFila(m, categoria, fila);
      acc.monto = (Number(acc.monto) || 0) + monto;
    } else {
      var accName = nombreAcumulador(categoria);
      acc = m.gastos.filter(function (g) { return g.categoria === categoria; })
        .find(function (g) { return g.bot || g.nombre === accName; });
      if (acc) { acc.monto = (Number(acc.monto) || 0) + monto; acc.bot = true; }
      else { acc = { id: uid(), categoria: categoria, nombre: accName, monto: monto, bot: true }; m.gastos.push(acc); }
    }
    revisarGastoInusual(categoria, monto);
    var base = { id: uid(), fecha: fecha || isoHoyApp(), categoria: categoria, filaId: acc.id, fila: acc.nombre, monto: monto, nota: nota || null, items: items || null };
    var quien = nombreCortoUsuario();
    if (quien) base.por = quien; // quién lo cargó (para filtrar el Historial por persona)
    m.movimientos.push(Object.assign(base, extra || {}));
    revisarPresupuesto(categoria);
    ultimaAccionDescripcion = 'agregó un gasto de ' + fmt(monto) + ' en ' + getCatNombre(categoria);
    return acc;
  }

  // Si esta categoría tiene un presupuesto definido y el gasto recién cargado
  // lo cruzó, avisa por push — pero UNA sola vez por mes y categoría (si no,
  // cada gasto nuevo en una categoría ya pasada de presupuesto mandaría otro
  // aviso). El flag queda guardado en el estado (se sincroniza como cualquier
  // otro dato), así que "ya avisado" es por proyecto, no por dispositivo.
  function avisarPush(titulo, cuerpo) {
    if (!modoCuenta || !miProyectoId) return;
    sbClient.functions.invoke('enviar-notificacion', {
      body: { proyectoId: miProyectoId, excluirUserId: miUsuario ? miUsuario.id : null, titulo: titulo, cuerpo: cuerpo }
    }).catch(function () {});
  }

  // Marca "categoria" como avisada en estado[campo][mesActivo] y devuelve true
  // la PRIMERA vez que se llama para esa combinación mes+categoría — así el
  // resto de gastos del mes en esa categoría no repiten el mismo aviso.
  function marcarAvisadoUnaVez(campo, categoria) {
    if (!estado[campo]) estado[campo] = {};
    var avisados = estado[campo][mesActivo] || [];
    if (avisados.indexOf(categoria) !== -1) return false;
    estado[campo][mesActivo] = avisados.concat([categoria]);
    return true;
  }

  // Avisa si esta compra es mucho más grande que el promedio histórico de la
  // categoría (2.5x). Se llama ANTES de sumar la compra al historial, para
  // que el promedio no quede inflado por la propia compra que se está evaluando.
  function revisarGastoInusual(categoria, monto) {
    if (!modoCuenta || !miProyectoId) return;
    var historial = todosLosMovimientos()
      .map(function (x) { return x.mv; })
      .filter(function (mv) { return mv.categoria === categoria; });
    if (historial.length < 4) return; // hace falta historial para saber qué es "normal"
    var promedio = historial.reduce(function (s, mv) { return s + (Number(mv.monto) || 0); }, 0) / historial.length;
    if (promedio > 0 && monto >= promedio * 2.5) {
      avisarPush('Gasto inusual', fmt(monto) + ' en ' + getCatNombre(categoria) + ', bastante más que tu promedio habitual (' + fmt(promedio) + ').');
    }
  }

  // Cuando el chat fija un presupuesto nuevo para una categoría, guardamos cuánto
  // llevaba gastado ESE mes hasta ese momento — así "vas X de Y" cuenta desde que
  // se puso el tope ("es un presupuesto nuevo"), no arrastra gastos de antes de
  // pedirlo. Es aparte de estado.presupuestos (el tope en sí, que sigue siendo el
  // mismo que usa la página de Analíticas y el aviso push de revisarPresupuesto).
  function marcarBasePresupuestoChat(categoria) {
    if (!estado.presupuestosDesde) estado.presupuestosDesde = {};
    if (!estado.presupuestosDesde[mesActivo]) estado.presupuestosDesde[mesActivo] = {};
    estado.presupuestosDesde[mesActivo][categoria] = gastosPorCategoria(mesActivo)[categoria] || 0;
  }

  // Frase de progreso para el chat ("Vas $ 50.000 de $ 200.000 en Alimentación (25%).")
  // cuando esa categoría tiene un presupuesto definido. Es un cálculo aparte del
  // aviso push de revisarPresupuesto (que solo dispara una vez al cruzar 80%/100%):
  // esta frase se agrega en CADA mensaje de chat que registre un gasto en la categoría.
  function progresoPresupuestoTexto(categoria) {
    var tope = Number((estado.presupuestos || {})[categoria]) || 0;
    if (!tope) return null;
    var base = ((estado.presupuestosDesde || {})[mesActivo] || {})[categoria] || 0;
    var gastado = Math.max(0, (gastosPorCategoria(mesActivo)[categoria] || 0) - base);
    var pct = Math.round((gastado / tope) * 100);
    return 'Vas ' + fmt(gastado) + ' de ' + fmt(tope) + ' en ' + getCatNombre(categoria) + ' (' + pct + '%).';
  }

  function revisarPresupuesto(categoria) {
    var tope = Number((estado.presupuestos || {})[categoria]) || 0;
    if (!tope || !modoCuenta || !miProyectoId) return;
    var gastado = gastosPorCategoria(mesActivo)[categoria] || 0;
    var nombreCat = getCatNombre(categoria);
    if (gastado > tope) {
      if (marcarAvisadoUnaVez('presupuestosAvisados', categoria)) {
        avisarPush('Te pasaste de presupuesto', nombreCat + ': ' + fmt(gastado) + ' de ' + fmt(tope) + ' este mes.');
      }
      return;
    }
    // Todavía no lo cruzó, pero si ya está al 80% o más, un aviso preventivo
    // (una sola vez por mes/categoría) para que puedas frenar antes de pasarte.
    if (gastado / tope >= 0.8) {
      if (marcarAvisadoUnaVez('presupuestosAvisadosCerca', categoria)) {
        avisarPush('Te estás por pasar de presupuesto', nombreCat + ': ' + fmt(gastado) + ' de ' + fmt(tope) +
          ' (' + Math.round((gastado / tope) * 100) + '%) este mes.');
      }
    }
  }

  // ---------- Asistente de chat (IA): motor ----------
  // Este bloque guarda la conversación activa, habla con la Edge Function `chat-ia` y aplica los cambios que el
  // usuario pidió. TODA la interfaz vive afuera: asistente-chat.js (chat), asistente.js (voz) y se conectan por
  // window.MisFinanzas (abajo del todo). Las conversaciones se guardan por usuario en Supabase (MFDatos) y, si esas
  // tablas todavía no existen, en estado.chats como siempre (la app no se rompe).
  var CHAT_SESIONES_MAX = 30;      // (solo modo anterior) cuántas conversaciones se guardan en proyectos.data
  var CHAT_MSGS_POR_SESION_MAX = 150;
  var chatHistorial = [];       // mensajes de la sesión ACTIVA: { id, rol, texto, textoIA?, origen?, adjuntos?, visual?, guardado? }
  var chatSesionId = null;      // id de la conversación activa (null = todavía no se guardó nada)
  var chatSesionCreada = false; // la fila de la conversación ya existe en Supabase
  var chatTitulo = '';          // título elegido (renombrado o cargado); vacío = se arma con el primer mensaje
  var chatEnviando = false;
  var chatTurno = null;         // pedido en curso (para poder detenerlo)
  var chatYaRegistrados = [];   // "categoria|monto|nota" ya registrado EN ESTA sesión (evita duplicar)
  var chatPersistCola = Promise.resolve();
  var chatNubeMigrada = false;
  // "Respuestas habladas": SOLO afecta al modo conversación por voz. En el chat de texto NUNCA suena nada solo.
  var chatVozActivada = localStorage.getItem('misFinanzas_chatVoz') !== '0'; // preferencia de este dispositivo, no se sincroniza

  // Preferencias del asistente (de este dispositivo)
  var ASIS_PREFS_KEY = 'misFinanzas_asisPrefs';
  var asisPrefs = (function () {
    var p = { longitud: 'equilibrada', tarjetas: true, velocidad: 1, interrumpir: true, pausa: 'normal' };
    try { var g = JSON.parse(localStorage.getItem(ASIS_PREFS_KEY) || 'null'); if (g) Object.keys(p).forEach(function (k) { if (g[k] !== undefined) p[k] = g[k]; }); } catch (e) {}
    return p;
  })();
  function setAsisPrefs(parcial) {
    Object.keys(parcial || {}).forEach(function (k) { if (k in asisPrefs) asisPrefs[k] = parcial[k]; });
    try { localStorage.setItem(ASIS_PREFS_KEY, JSON.stringify(asisPrefs)); } catch (e) {}
    emitirChat('prefs', asisPrefs);
  }

  // Avisos del motor a la interfaz: 'mensajes' (cambió la conversación), 'parcial' (texto de la IA llegando),
  // 'enviando' (true/false), 'sesion' (otra conversación), 'historial' (cambió la lista)
  var chatOyentes = {};
  function suscribirChat(ev, fn) { (chatOyentes[ev] = chatOyentes[ev] || []).push(fn); }
  function emitirChat(ev, dato) { (chatOyentes[ev] || []).forEach(function (f) { try { f(dato); } catch (e) { console.error('asistente:', ev, e); } }); }

  // Voz del asistente (la registra asistente.js): { hablar(texto, alTerminar), iniciar(), cancelar() }
  var chatVozExterna = null;
  // Solo se llama desde el modo voz o desde el botón "Escuchar" de una respuesta (siempre por un toque del usuario)
  function chatHablar(texto, alTerminar) {
    if (!texto) { if (alTerminar) alTerminar(); return; }
    if (chatVozExterna) { chatVozExterna.hablar(texto, alTerminar); return; }
    if (!window.speechSynthesis) { if (alTerminar) alTerminar(); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-AR';
    if (alTerminar) { u.onend = alTerminar; u.onerror = alTerminar; }
    window.speechSynthesis.speak(u);
  }

  // "Respuestas habladas en modo voz": un solo estado, varios controles (Ajustes y hoja del asistente)
  function chatVozActualizarUI() {
    var sw = document.getElementById('ajLeerSw');
    if (sw) { sw.classList.toggle('on', chatVozActivada); sw.setAttribute('aria-checked', chatVozActivada ? 'true' : 'false'); }
    emitirChat('prefs', asisPrefs);
  }
  function chatSetVoz(v) {
    chatVozActivada = !!v;
    try { localStorage.setItem('misFinanzas_chatVoz', chatVozActivada ? '1' : '0'); } catch (e) {}
    chatVozActualizarUI();
    if (!chatVozActivada) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (chatVozExterna && chatVozExterna.cancelar) chatVozExterna.cancelar();
    }
  }

  // Voz elegida para el asistente ('1' mujer, '2' hombre): preferencia de este dispositivo
  var VOZ_KEY = 'misFinanzas_vozAsistente';
  var vozAsistente = (function () { try { return localStorage.getItem(VOZ_KEY) === '2' ? '2' : '1'; } catch (e) { return '1'; } })();
  function setVozAsistente(v) {
    vozAsistente = v === '2' ? '2' : '1';
    try { localStorage.setItem(VOZ_KEY, vozAsistente); } catch (e) {}
    renderAjustes();
    if (window.MFAsis) window.MFAsis.alCambiarVoz(vozAsistente);
  }
  // Número de versión de lo que realmente está corriendo: sale del ?v= con el que se cargó este mismo archivo
  // (así no puede quedar desfasado del cascarón). Sirve para confirmar qué celular ya actualizó.
  function versionApp() {
    var s = document.querySelector('script[src*="app.js"]');
    var m = s && /[?&]v=(\d+)/.exec(s.getAttribute('src') || '');
    return m ? m[1] : '?';
  }
  function renderAjustes() {
    var r1 = document.getElementById('ajVoz1R'), r2 = document.getElementById('ajVoz2R');
    var o1 = document.getElementById('ajVoz1'), o2 = document.getElementById('ajVoz2');
    if (!r1 || !r2) return;
    [[o1, r1, '1'], [o2, r2, '2']].forEach(function (x) {
      var on = vozAsistente === x[2];
      x[0].classList.toggle('sel', on); x[1].classList.toggle('on', on);
      x[1].innerHTML = on ? ico('check', 14, 3.4) : '';
    });
    var ver = document.getElementById('appVersion');
    if (ver) ver.textContent = 'Versión ' + versionApp() + (window.MFSync ? ' · sincronización segura activa' : ' · sin sincronización segura (recargá la app)');
    var tg = document.getElementById('telegramSub');
    if (tg) tg.textContent = modoCuenta ? 'Cargá gastos escribiéndole al bot' : 'Conectá la nube para cargar gastos desde Telegram';
    chatVozActualizarUI();
    if (window.MFAsis && window.MFAsis.pintarUso) window.MFAsis.pintarUso(); // caracteres de voz premium usados este mes
  }

  // Dictado por voz (gratis, nativo) — no existe en Safari/iOS, ahí se oculta el botón.
  function chatMicDisponible() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }

  function chatTituloDesde(mensajes) {
    var primero = mensajes.filter(function (m) { return m.rol === 'user'; })[0];
    var t = primero ? primero.texto : 'Conversación';
    return t.length > 42 ? t.slice(0, 42) + '…' : t;
  }
  function chatTituloActual() { return chatTitulo || (chatHistorial.length ? chatTituloDesde(chatHistorial) : ''); }
  function nuevoId() { return (window.MFDatos && MFDatos.uuid) ? MFDatos.uuid() : uid(); }
  function chatMetaGuardable(m) {
    return { id: m.id, rol: m.rol, texto: m.texto, textoIA: m.textoIA || null, origen: m.origen || 'texto', adjuntos: m.adjuntos || null, visual: m.visual || null };
  }

  // ¿Se guarda en Supabase (por usuario) o en estado.chats (modo anterior, compartido con el proyecto)?
  function chatNubeActiva() { return !!(window.MFDatos && MFDatos.activo()); }
  var chatAvisoGuardadoDado = false;

  // Guarda lo nuevo de la conversación ACTIVA. En Supabase solo se inserta lo que falta (nunca se reescribe todo).
  function chatPersistirLog() {
    if (chatNubeActiva()) { chatPersistirNube(); return; }
    if (!chatSesionId) chatSesionId = uid();
    if (!estado.chats) estado.chats = [];
    var sesion = {
      id: chatSesionId,
      titulo: chatTituloActual(),
      actualizado: Date.now(),
      mensajes: chatHistorial.slice(-CHAT_MSGS_POR_SESION_MAX).map(function (m) {
        return { rol: m.rol, texto: m.texto, textoIA: m.textoIA || null, origen: m.origen || undefined, visual: m.visual || undefined };
      }),
    };
    var idx = -1;
    for (var i = 0; i < estado.chats.length; i++) { if (estado.chats[i].id === chatSesionId) { idx = i; break; } }
    if (idx !== -1) estado.chats[idx] = sesion; else estado.chats.push(sesion);
    estado.chats.sort(function (a, b) { return (b.actualizado || 0) - (a.actualizado || 0); });
    if (estado.chats.length > CHAT_SESIONES_MAX) estado.chats.length = CHAT_SESIONES_MAX;
    guardar();
  }
  function chatPersistirNube() {
    if (!chatHistorial.length) return;
    var idSesion = chatSesionId || (chatSesionId = MFDatos.uuid());
    var historial = chatHistorial;
    chatPersistCola = chatPersistCola.then(function () {
      if (chatSesionId !== idSesion) return;                       // mientras tanto se cambió de conversación
      var paso = chatSesionCreada ? Promise.resolve() : MFDatos.crear(idSesion, chatTituloActual()).then(function () { chatSesionCreada = true; emitirChat('historial'); });
      return paso.then(function () {
        var nuevos = historial.filter(function (m) { return !m.guardado; });
        if (!nuevos.length) return;
        return MFDatos.agregar(idSesion, nuevos.map(chatMetaGuardable)).then(function () {
          nuevos.forEach(function (m) { m.guardado = true; });
          return MFDatos.tocar(idSesion);
        });
      });
    }).catch(function (e) {
      console.error('No se pudo guardar la conversación:', e);
      if (!chatAvisoGuardadoDado) { chatAvisoGuardadoDado = true; toast('No pude guardar la conversación en la nube. Sigue en este dispositivo.'); }
    });
  }

  // Arranca las tablas por usuario (si el SQL ya se ejecutó) y copia una sola vez las conversaciones viejas
  function chatAsegurarNube() {
    if (!window.MFDatos || !sbClient || !miUsuario) return Promise.resolve(false);
    return MFDatos.iniciar(sbClient, miUsuario.id).then(function (activa) {
      if (!activa || chatNubeMigrada) return activa;
      chatNubeMigrada = true;
      return MFDatos.migrar(estado.chats).then(function (n) { if (n) emitirChat('historial'); return true; }, function (e) { console.error('migrar conversaciones', e); return true; });
    });
  }

  // Lista de conversaciones del usuario: [{ id, titulo, actualizado }]
  function chatListarSesiones() {
    if (chatNubeActiva()) return MFDatos.listar();
    return Promise.resolve((estado.chats || []).map(function (c) { return { id: c.id, titulo: c.titulo || 'Conversación', actualizado: c.actualizado || 0 }; })
      .sort(function (a, b) { return b.actualizado - a.actualizado; }));
  }

  // Cada vez que se abre el asistente (o con "Nueva conversación") arranca una conversación vacía;
  // las anteriores se retoman desde el historial.
  function chatIniciarNueva() {
    if (chatEnviando) chatDetener();
    chatHistorial = [];
    chatSesionId = null; chatSesionCreada = false; chatTitulo = '';
    chatYaRegistrados = [];
    emitirChat('sesion'); emitirChat('mensajes');
  }

  // Retoma una conversación guardada y la deja como activa (devuelve una promesa)
  function chatCargarSesion(id, titulo) {
    if (chatEnviando) chatDetener();
    if (chatNubeActiva()) {
      return MFDatos.mensajes(id).then(function (msgs) {
        chatHistorial = msgs; chatSesionId = id; chatSesionCreada = true; chatTitulo = titulo || ''; chatYaRegistrados = [];
        emitirChat('sesion'); emitirChat('mensajes');
        return true;
      });
    }
    var sesion = null;
    for (var i = 0; i < (estado.chats || []).length; i++) { if (estado.chats[i].id === id) { sesion = estado.chats[i]; break; } }
    if (!sesion) return Promise.resolve(false);
    chatHistorial = (sesion.mensajes || []).map(function (m) {
      return { id: nuevoId(), rol: m.rol, texto: m.texto, textoIA: m.textoIA || undefined, origen: m.origen || undefined, visual: m.visual || undefined, guardado: true };
    });
    chatSesionId = sesion.id; chatSesionCreada = false; chatTitulo = sesion.titulo || ''; chatYaRegistrados = [];
    emitirChat('sesion'); emitirChat('mensajes');
    return Promise.resolve(true);
  }

  function chatRenombrarSesion(id, titulo) {
    titulo = String(titulo || '').trim().slice(0, 120);
    if (!titulo) return Promise.resolve(false);
    if (id === chatSesionId) { chatTitulo = titulo; emitirChat('sesion'); }
    if (chatNubeActiva()) return MFDatos.renombrar(id, titulo).then(function () { emitirChat('historial'); return true; });
    (estado.chats || []).forEach(function (c) { if (c.id === id) c.titulo = titulo; });
    guardar(); emitirChat('historial');
    return Promise.resolve(true);
  }
  function chatEliminarSesion(id) {
    var activa = id === chatSesionId;
    function despues() { if (activa) chatIniciarNueva(); emitirChat('historial'); return true; }
    if (chatNubeActiva()) return MFDatos.eliminar(id).then(despues);
    estado.chats = (estado.chats || []).filter(function (c) { return c.id !== id; });
    guardar();
    return Promise.resolve(despues());
  }
  function chatEliminarTodo() {
    function despues() { chatIniciarNueva(); emitirChat('historial'); return true; }
    if (chatNubeActiva()) return MFDatos.eliminarTodo().then(despues);
    estado.chats = []; guardar();
    return Promise.resolve(despues());
  }
  // Todas las conversaciones del usuario, para descargarlas
  function chatExportar() {
    if (chatNubeActiva()) return MFDatos.exportar();
    return Promise.resolve((estado.chats || []).map(function (c) { return { titulo: c.titulo, actualizado: c.actualizado, mensajes: c.mensajes }; }));
  }

  // Análisis ya calculado para el asistente (así no hace cuentas y no se equivoca): proyección a fin de mes,
  // presupuestos excedidos o en riesgo y cuánto subió/bajó cada categoría contra el mes anterior.
  function insightsParaChat(porCat, gas, dia, diasMes, esActual, mAnt) {
    var ing = totalIngresos(mesActivo);
    var ritmo = gas / dia;
    var proyGas = esActual ? Math.round(ritmo * diasMes) : gas;
    var faltan = esActual ? diasMes - dia : 0;
    var balance = balanceMes(mesActivo);
    var proyeccion = {
      esMesEnCurso: esActual,
      gastoPorRitmoActual: proyGas,
      balanceProyectado: ing - proyGas,
      disponiblePorDiaHastaFinDeMes: faltan > 0 ? Math.round(Math.max(0, balance) / faltan) : null,
      nota: 'La proyección por ritmo puede sobrestimar si los gastos fijos (alquiler, servicios) ya se cargaron al inicio del mes.'
    };
    var alertas = [];
    var pres = estado.presupuestos || {};
    Object.keys(pres).forEach(function (c) {
      var tope = Number(pres[c]) || 0;
      if (tope <= 0) return;
      var g = porCat[c] || 0;
      var pct = Math.round((g / tope) * 100);
      var proy = esActual ? Math.round((g / dia) * diasMes) : g;
      if (g > tope) alertas.push({ tipo: 'excedido', categoria: c, nombre: getCatNombre(c), gastado: g, tope: tope, excedeEn: g - tope });
      else if (pct >= 80) alertas.push({ tipo: 'cerca_del_tope', categoria: c, nombre: getCatNombre(c), gastado: g, tope: tope, porcentajeUsado: pct });
      else if (esActual && proy > tope) alertas.push({ tipo: 'va_a_excederse_por_ritmo', categoria: c, nombre: getCatNombre(c), gastado: g, tope: tope, proyectadoFinDeMes: proy });
    });
    if (ing > 0 && balance < 0) alertas.push({ tipo: 'gastos_superan_ingresos', faltante: -balance });
    var variacion = null;
    if (mAnt) {
      var ant = gastosPorCategoria(mAnt);
      variacion = [];
      CATEGORIAS.forEach(function (c) {
        var a = ant[c.id] || 0, h = porCat[c.id] || 0;
        if (!a && !h) return;
        variacion.push({ categoria: c.id, nombre: getCatNombre(c.id), mesAnterior: a, esteMes: h, diferencia: h - a, porcentaje: a > 0 ? Math.round(((h - a) / a) * 100) : null });
      });
      variacion.sort(function (x, y) { return Math.abs(y.diferencia) - Math.abs(x.diferencia); });
      variacion = variacion.slice(0, 6);
    }
    return { proyeccion: proyeccion, alertas: alertas, variacion: variacion };
  }

  // Resumen compacto (no todo el historial) que se manda como contexto a la
  // IA en cada mensaje — solo lo necesario para responder preguntas y
  // comparar contra el mes anterior, sin mandar años de datos innecesarios.
  function contextoFinancieroParaChat() {
    var mAnt = mesAnteriorKey(mesActivo);
    var hayMesAnterior = !!estado.meses[mAnt];
    var m = mesData();
    var porCat = gastosPorCategoria(mesActivo);
    var partes = mesActivo.split('-');
    var diasMes = new Date(+partes[0], +partes[1], 0).getDate();
    var esActual = mesActivo === mesActualKey();
    var dia = esActual ? Math.max(1, new Date().getDate()) : diasMes;
    var gas = totalGastos(mesActivo);
    // Las filas de gastos de cada categoría (con su monto) y lo que queda de cada presupuesto: ya calculado,
    // así el asistente no tiene que hacer cuentas para responder ni para nombrar bien las filas al modificarlas
    var filasPorCategoria = {};
    (m.gastos || []).forEach(function (g) {
      (filasPorCategoria[g.categoria] = filasPorCategoria[g.categoria] || []).push({ nombre: g.nombre, monto: Number(g.monto) || 0 });
    });
    var presupuestoRestante = {};
    Object.keys(estado.presupuestos || {}).forEach(function (c) { presupuestoRestante[c] = (Number(estado.presupuestos[c]) || 0) - (porCat[c] || 0); });
    var recientes = todosLosMovimientos().slice(0, 25).map(function (r) {
      return { id: r.mv.id, mes: r.mesKey, fecha: r.mv.fecha, categoria: r.mv.categoria, fila: r.mv.fila || null, monto: Number(r.mv.monto) || 0, nota: r.mv.nota || null };
    });
    // Rankings ya armados (categorías de mayor a menor, filas y gasto individual más grandes): así
    // preguntas como "¿en qué gasté más?" se responden bien sin que la IA tenga que ordenar ni sumar
    var ranking = CATEGORIAS.map(function (c) { return { categoria: c.id, nombre: getCatNombre(c.id), gastado: porCat[c.id] || 0 }; })
      .filter(function (x) { return x.gastado > 0; })
      .sort(function (a, b) { return b.gastado - a.gastado; })
      .map(function (x) { x.porcentaje = gas > 0 ? Math.round((x.gastado / gas) * 100) : 0; return x; });
    var filasGrandes = (m.gastos || []).filter(function (g) { return Number(g.monto) > 0; })
      .sort(function (a, b) { return (Number(b.monto) || 0) - (Number(a.monto) || 0); }).slice(0, 5)
      .map(function (g) { return { categoria: g.categoria, fila: g.nombre, monto: Number(g.monto) || 0 }; });
    var movMes = (m.movimientos || []).slice().sort(function (a, b) { return (Number(b.monto) || 0) - (Number(a.monto) || 0); })[0];
    var ins = insightsParaChat(porCat, gas, dia, diasMes, esActual, hayMesAnterior ? mAnt : null);
    return {
      hoy: isoHoyApp(),
      proyeccionFinDeMes: ins.proyeccion,
      alertas: ins.alertas,
      variacionVsMesAnterior: ins.variacion,
      gastosRecurrentes: detectarRecurrentes().map(function (g) { return { categoria: g.categoria, fila: g.nombre, monto: Number(g.monto) || 0 }; }),
      mesActivo: mesKeyLabel(mesActivo),
      mesActivoClave: mesActivo,
      mesesDisponibles: mesesOrdenados(),
      diaDelMes: dia, diasDelMes: diasMes, diasQueFaltan: esActual ? diasMes - dia : 0,
      permiso: miRol || 'dueno',
      categorias: CATEGORIAS.map(function (c) { return { id: c.id, nombre: getCatNombre(c.id) }; }),
      ingresos: (m.ingresos || []).map(function (i) { return { nombre: i.nombre, monto: Number(i.monto) || 0 }; }),
      filasPorCategoria: filasPorCategoria,
      gastosPorCategoria: porCat,
      rankingCategorias: ranking,
      filasMasGrandes: filasGrandes,
      movimientoMasGrande: movMes ? { fecha: movMes.fecha, categoria: movMes.categoria, fila: movMes.fila || null, monto: Number(movMes.monto) || 0, nota: movMes.nota || null } : null,
      totalIngresos: totalIngresos(mesActivo),
      totalGastos: gas,
      cuotasPagadasEsteMes: cuotasPagadas(mesActivo),
      balanceDelMes: balanceMes(mesActivo),
      gastoPromedioPorDia: Math.round(gas / dia),
      presupuestosPorCategoria: estado.presupuestos || {},
      presupuestoRestantePorCategoria: presupuestoRestante,
      deudas: (estado.deudas || []).map(function (d) {
        return { nombre: d.nombre, saldo: Number(d.saldo) || 0, cuotaMensual: Number(d.cuotaMensual) || 0, cuotaActual: d.cuotaActual || null, cuotaTotal: d.cuotaTotal || null,
          activa: d.activa !== false, pagadaEsteMes: deudaPagadaEnMes(d.id, mesActivo) };
      }),
      totalDeuda: totalDeuda(),
      totalCuotasMensuales: totalCuotasDeuda(),
      movimientosRecientes: recientes,
      listaDeCompras: { supermercado: superNombre(listaCompra().super), sucursal: sucursalActual() ? sucursalActual().nombre : null, total: totalLista(),
        articulos: listaCompra().items.map(function (it) { return { nombre: it.nombre, monto: it.monto, cantidad: it.cantidad || 1 }; }) },
      mesAnterior: hayMesAnterior
        ? { nombre: mesKeyLabel(mAnt), totalIngresos: totalIngresos(mAnt), totalGastos: totalGastos(mAnt), gastosPorCategoria: gastosPorCategoria(mAnt) }
        : null,
    };
  }

  // ---- Pagos de deudas pedidos por chat ("ya pagué la tarjeta naranja, marcala como pagada") ----
  function normalizarTexto(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Busca, en una lista, el elemento cuyo nombre más se parece a lo que dijo el usuario.
  // Devuelve { item } o { ambigua: [nombres] } o null (nada parecido)
  function buscarPorNombre(lista, texto) {
    var buscado = normalizarTexto(texto);
    if (!buscado) return null;
    var tokensBuscados = buscado.split(' ').filter(function (t) { return t.length > 1; });
    var puntajes = (lista || []).map(function (it) {
      var nombre = normalizarTexto(it.nombre);
      var p = 0;
      if (!nombre) p = 0;
      else if (nombre === buscado) p = 1000;
      else if (nombre.indexOf(buscado) !== -1 || buscado.indexOf(nombre) !== -1) p = 500;
      else {
        var tn = nombre.split(' ');
        tokensBuscados.forEach(function (t) { if (tn.indexOf(t) !== -1) p += 10; });
      }
      return { it: it, p: p };
    }).filter(function (x) { return x.p > 0; }).sort(function (a, b) { return b.p - a.p; });
    if (!puntajes.length) return null;
    if (puntajes.length > 1 && puntajes[1].p === puntajes[0].p) {
      return { ambigua: puntajes.filter(function (x) { return x.p === puntajes[0].p; }).map(function (x) { return x.it.nombre; }) };
    }
    return { item: puntajes[0].it };
  }
  // Igual que antes, pero para deudas: { deuda } o { ambigua } o null
  function buscarDeudaPorNombre(texto) {
    var r = buscarPorNombre(estado.deudas, texto);
    if (!r) return null;
    return r.ambigua ? r : { deuda: r.item };
  }
  // Aplica con las funciones de siempre (registrarPago / revertirPago) lo que pidió el asistente y
  // devuelve las líneas para mostrar en el chat. Nunca toca nada que no coincida con una deuda real.
  function aplicarPagosDeudasChat(pagos) {
    var lineas = [];
    (pagos || []).forEach(function (p) {
      var r = buscarDeudaPorNombre(p.deuda);
      if (!r) { lineas.push('⚠️ No encontré ninguna deuda parecida a “' + p.deuda + '”. No marqué nada.'); return; }
      if (r.ambigua) { lineas.push('⚠️ “' + p.deuda + '” puede ser ' + r.ambigua.join(' o ') + '. Decime cuál y la marco.'); return; }
      var d = r.deuda;
      var pagada = deudaPagadaEnMes(d.id, mesActivo);
      var finalizada = d.cuotaActual && d.cuotaTotal && d.cuotaActual >= d.cuotaTotal;
      if (p.accion === 'revertir') {
        if (!pagada) { lineas.push('ℹ️ ' + d.nombre + ' no estaba marcada como pagada en ' + mesKeyLabel(mesActivo) + '.'); return; }
        revertirPago(d.id);
        lineas.push('↩️ Desmarqué el pago de ' + d.nombre + ' (' + mesKeyLabel(mesActivo) + ').');
      } else {
        if (pagada) { lineas.push('ℹ️ ' + d.nombre + ' ya estaba marcada como pagada en ' + mesKeyLabel(mesActivo) + '.'); return; }
        if (finalizada) { lineas.push('ℹ️ ' + d.nombre + ' ya está saldada, no quedan cuotas.'); return; }
        registrarPago(d.id);
        lineas.push('💳 Marqué como pagada: ' + d.nombre + ' (' + mesKeyLabel(mesActivo) + ').');
      }
    });
    return lineas;
  }

  // ---- Modificar la app desde el chat ----
  // El asistente solo PROPONE "acciones" (cuando el usuario se lo pide). Acá se aplican con las funciones
  // de siempre de la app, cruzando cada nombre/id con los datos reales: lo que no coincide no se toca.
  function filaDeCategoria(categoria, nombre) {
    var filas = (mesData().gastos || []).filter(function (g) { return g.categoria === categoria; });
    return buscarPorNombre(filas, nombre);
  }
  function describirMov(mv) { return fmt(mv.monto) + ' en ' + getCatNombre(mv.categoria) + (mv.nota ? ' (' + mv.nota + ')' : ''); }
  function movimientoPorId(id) { return todosLosMovimientos().filter(function (x) { return x.mv.id === id; })[0] || null; }
  // Resultado de una búsqueda por nombre -> { item } o un texto de aviso si no hay (o hay dos iguales)
  function elegirUno(r, nombre, donde) {
    if (!r) return { aviso: '⚠️ No encontré “' + nombre + '”' + (donde ? ' en ' + donde : '') + '. No toqué nada.' };
    if (r.ambigua) return { aviso: '⚠️ “' + nombre + '” puede ser ' + r.ambigua.join(' o ') + '. Decime cuál.' };
    return { item: r.item };
  }

  // ---- Lista de compras (se arma por chat o con el escáner de códigos de barra) ----
  // Vive en estado.lista = { super, items: [{ id, nombre, monto, cantidad, ean? }] }; se anota como UN gasto al terminar.
  var SUPERMERCADOS = [
    { id: 'carrefour', nombre: 'Carrefour' }, { id: 'dia', nombre: 'Día' }, { id: 'jumbo', nombre: 'Jumbo' },
    { id: 'vea', nombre: 'Vea' }, { id: 'disco', nombre: 'Disco' }, { id: 'coto', nombre: 'Coto' }
  ];
  function listaCompra() {
    if (!estado.lista || !Array.isArray(estado.lista.items)) estado.lista = { super: (estado.lista && estado.lista.super) || 'carrefour', items: [] };
    return estado.lista;
  }
  function superNombre(id) {
    var s = SUPERMERCADOS.filter(function (x) { return x.id === id; })[0];
    return s ? s.nombre : String(id || '');
  }
  function superIdDeTexto(txt) {
    var t = normalizarTexto(txt);
    var s = SUPERMERCADOS.filter(function (x) { return x.id === t || normalizarTexto(x.nombre) === t; })[0];
    return s ? s.id : String(txt || '').trim().slice(0, 30);
  }
  function totalLista() {
    return listaCompra().items.reduce(function (s, it) { return s + (Number(it.monto) || 0); }, 0);
  }
  function agregarALista(nombre, monto, cantidad, ean) {
    var l = listaCompra();
    l.items.push({ id: uid(), nombre: String(nombre).slice(0, 60), monto: Math.max(0, Math.round(Number(monto) || 0)), cantidad: Math.max(1, Math.round(Number(cantidad) || 1)), ean: ean || null });
  }

  function ejecutarAccionChat(a) {
    var m = mesData(), r, f, e;
    switch (a.tipo) {
      case 'mes_ir':
        if (!estado.meses[a.mes]) return '⚠️ No tengo cargado el mes ' + a.mes + '.';
        mesActivo = a.mes;
        return '📅 Ahora estás viendo ' + mesKeyLabel(a.mes) + '.';
      case 'mes_nuevo': {
        var cantidadAntes = mesesOrdenados().length;
        nuevoMes();
        return mesesOrdenados().length > cantidadAntes ? '📅 Creé ' + mesKeyLabel(mesActivo) + ' copiando el mes anterior.' : 'ℹ️ Confirmá en la pantalla para crear el mes nuevo.';
      }
      case 'movimiento_editar': {
        var rm = movimientoPorId(a.id);
        if (!rm) return '⚠️ No encontré ese gasto para corregirlo.';
        var mv = rm.mv, antesTxt = describirMov(mv);
        var cat = a.categoria || mv.categoria;
        var filaSel = a.fila ? { nombre: a.fila } : (cat === mv.categoria ? { id: mv.filaId } : null);
        aplicarEdicionMovimiento(rm.mesKey, mv, cat, filaSel, a.monto != null ? a.monto : mv.monto, a.nota !== undefined ? a.nota : mv.nota);
        return '✏️ Corregí el gasto: antes ' + antesTxt + ', ahora ' + describirMov(mv) + '.';
      }
      case 'movimiento_eliminar': {
        var rm2 = movimientoPorId(a.id);
        if (!rm2) return '⚠️ No encontré ese gasto para borrarlo.';
        var txt2 = describirMov(rm2.mv);
        eliminarMovimiento(rm2.mv.id, rm2.mesKey);
        return '🗑️ Borré el gasto de ' + txt2 + '.';
      }
      case 'fila_agregar': {
        var buscada = normalizarTexto(a.fila);
        f = (m.gastos || []).filter(function (g) { return g.categoria === a.categoria && normalizarTexto(g.nombre) === buscada; })[0];
        if (f) {
          if (a.monto == null) return 'ℹ️ Ya existe la fila “' + f.nombre + '” en ' + getCatNombre(a.categoria) + '.';
          f.monto = a.monto;
          return '✏️ Ya existía “' + f.nombre + '”: le puse ' + fmt(a.monto) + '.';
        }
        if (!m.gastos) m.gastos = [];
        m.gastos.push({ id: uid(), categoria: a.categoria, nombre: a.fila, monto: a.monto || 0 });
        colapsadas[a.categoria] = false;
        return '➕ Agregué la fila “' + a.fila + '” en ' + getCatNombre(a.categoria) + (a.monto ? ' con ' + fmt(a.monto) : '') + '.';
      }
      case 'fila_editar': {
        e = elegirUno(filaDeCategoria(a.categoria, a.fila), a.fila, getCatNombre(a.categoria));
        if (e.aviso) return e.aviso;
        f = e.item;
        var nombreAntes = f.nombre, cambios = [];
        if (a.monto != null) { f.monto = a.monto; cambios.push('ahora tiene ' + fmt(a.monto)); }
        if (a.nuevoNombre) { f.nombre = a.nuevoNombre; cambios.push('ahora se llama “' + a.nuevoNombre + '”'); }
        return '✏️ Fila “' + nombreAntes + '” (' + getCatNombre(a.categoria) + '): ' + cambios.join(' y ') + '.';
      }
      case 'fila_eliminar': {
        e = elegirUno(filaDeCategoria(a.categoria, a.fila), a.fila, getCatNombre(a.categoria));
        if (e.aviso) return e.aviso;
        f = e.item;
        m.gastos = m.gastos.filter(function (g) { return g.id !== f.id; });
        return '🗑️ Saqué la fila “' + f.nombre + '” de ' + getCatNombre(a.categoria) + (Number(f.monto) ? ' (tenía ' + fmt(f.monto) + ')' : '') + '.';
      }
      case 'ingreso_agregar':
        if (!m.ingresos) m.ingresos = [];
        m.ingresos.push({ id: uid(), nombre: a.nombre, monto: a.monto });
        return '➕ Agregué el ingreso “' + a.nombre + '” de ' + fmt(a.monto) + '.';
      case 'ingreso_editar': {
        e = elegirUno(buscarPorNombre(m.ingresos, a.nombre), a.nombre, 'los ingresos');
        if (e.aviso) return e.aviso;
        var ing = e.item, ingAntes = ing.nombre, camb = [];
        if (a.monto != null) { ing.monto = a.monto; camb.push('ahora es de ' + fmt(a.monto)); }
        if (a.nuevoNombre) { ing.nombre = a.nuevoNombre; camb.push('ahora se llama “' + a.nuevoNombre + '”'); }
        return '✏️ Ingreso “' + ingAntes + '”: ' + camb.join(' y ') + '.';
      }
      case 'ingreso_eliminar': {
        e = elegirUno(buscarPorNombre(m.ingresos, a.nombre), a.nombre, 'los ingresos');
        if (e.aviso) return e.aviso;
        var ingBorrar = e.item;
        m.ingresos = m.ingresos.filter(function (i) { return i.id !== ingBorrar.id; });
        return '🗑️ Saqué el ingreso “' + ingBorrar.nombre + '” (' + fmt(ingBorrar.monto) + ').';
      }
      case 'deuda_agregar': {
        var nombreNorm = normalizarTexto(a.nombre);
        if ((estado.deudas || []).some(function (d) { return normalizarTexto(d.nombre) === nombreNorm; })) return 'ℹ️ Ya tenés una deuda llamada “' + a.nombre + '”.';
        estado.deudas.push({ id: uid(), nombre: a.nombre, saldo: a.saldo || 0, cuotaActual: a.cuotaActual || null, cuotaTotal: a.cuotaTotal || null, cuotaMensual: a.cuotaMensual || 0, activa: true });
        return '➕ Agregué la deuda “' + a.nombre + '” (' + fmt(a.saldo || 0) + ', ' + fmt(a.cuotaMensual || 0) + ' por mes).';
      }
      case 'deuda_editar': {
        r = buscarDeudaPorNombre(a.deuda);
        e = elegirUno(r && (r.ambigua ? r : { item: r.deuda }), a.deuda, 'las deudas');
        if (e.aviso) return e.aviso;
        var d = e.item, dAntes = d.nombre;
        if (a.saldo != null) d.saldo = a.saldo;
        if (a.cuotaMensual != null) d.cuotaMensual = a.cuotaMensual;
        if (a.cuotaActual != null) d.cuotaActual = a.cuotaActual > 0 ? a.cuotaActual : null;
        if (a.cuotaTotal != null) d.cuotaTotal = a.cuotaTotal > 0 ? a.cuotaTotal : null;
        if (a.nuevoNombre) d.nombre = a.nuevoNombre;
        if (!(d.cuotaActual && d.cuotaTotal && d.cuotaActual >= d.cuotaTotal)) d.activa = true;
        return '✏️ Actualicé la deuda “' + dAntes + '”' + (a.nuevoNombre ? ' (ahora “' + a.nuevoNombre + '”)' : '') + '.';
      }
      case 'deuda_eliminar': {
        r = buscarDeudaPorNombre(a.deuda);
        e = elegirUno(r && (r.ambigua ? r : { item: r.deuda }), a.deuda, 'las deudas');
        if (e.aviso) return e.aviso;
        var dBorrar = e.item;
        estado.deudas = estado.deudas.filter(function (x) { return x.id !== dBorrar.id; });
        return '🗑️ Eliminé la deuda “' + dBorrar.nombre + '”.';
      }
      case 'presupuesto_quitar':
        if (!(estado.presupuestos || {})[a.categoria]) return 'ℹ️ ' + getCatNombre(a.categoria) + ' no tenía presupuesto.';
        delete estado.presupuestos[a.categoria];
        return '🎯 Saqué el presupuesto de ' + getCatNombre(a.categoria) + '.';
      case 'categoria_renombrar': {
        if (!estado.catNombres) estado.catNombres = {};
        var nombreAnterior = getCatNombre(a.categoria);
        if (!a.nombre || a.nombre === CAT_MAP[a.categoria].nombre) delete estado.catNombres[a.categoria];
        else estado.catNombres[a.categoria] = a.nombre;
        return '✏️ La categoría “' + nombreAnterior + '” ahora se llama “' + getCatNombre(a.categoria) + '”.';
      }
      case 'lista_agregar':
        agregarALista(a.nombre, a.monto, a.cantidad);
        return '🛒 ' + a.nombre + (a.cantidad > 1 ? ' ×' + a.cantidad : '') + ' ' + fmt(a.monto) + ' · van ' + fmt(totalLista()) + '.';
      case 'lista_quitar': {
        var lq = listaCompra();
        e = elegirUno(buscarPorNombre(lq.items, a.nombre), a.nombre, 'la lista');
        if (e.aviso) return e.aviso;
        var itQ = e.item;
        lq.items = lq.items.filter(function (x) { return x.id !== itQ.id; });
        return '🗑️ Saqué ' + itQ.nombre + ' (' + fmt(itQ.monto) + ') · van ' + fmt(totalLista()) + '.';
      }
      case 'lista_quitar_ultimo': {
        var lu = listaCompra();
        if (!lu.items.length) return 'ℹ️ La lista está vacía.';
        var ult = lu.items.pop();
        return '🗑️ Saqué el último: ' + ult.nombre + ' (' + fmt(ult.monto) + ') · van ' + fmt(totalLista()) + '.';
      }
      case 'lista_vaciar': {
        var lv = listaCompra(), cant = lv.items.length;
        lv.items = [];
        return cant ? '🗑️ Vacié la lista (' + cant + ' artículos).' : 'ℹ️ La lista ya estaba vacía.';
      }
      case 'lista_super': {
        listaCompra().super = superIdDeTexto(a.nombre);
        return '🏪 Supermercado de la lista: ' + superNombre(listaCompra().super) + '.';
      }
      case 'lista_registrar': {
        var lr = listaCompra();
        if (!lr.items.length) return 'ℹ️ La lista está vacía, no hay nada para anotar.';
        var totalR = totalLista();
        var catR = a.categoria || 'alimentacion';
        var nombresR = lr.items.map(function (x) { return x.nombre; });
        registrarCompra(catR, totalR, 'Compra en ' + superNombre(lr.super) + ': ' + nombresR.join(', ').slice(0, 140), lr.items.map(function (x) { return { nombre: x.nombre, precio: x.monto, cantidad: x.cantidad || 1 }; }), undefined, a.fila ? { nombre: a.fila } : null);
        lr.items = [];
        return '✅ Anoté la compra de ' + nombresR.length + ' artículos: ' + fmt(totalR) + ' en ' + getCatNombre(catR) + '.';
      }
      default:
        return null;
    }
  }
  function aplicarAccionesChat(acciones) {
    var lineas = [];
    (acciones || []).slice(0, 30).forEach(function (a) {
      if (!a || !a.tipo) return;
      try {
        var l = ejecutarAccionChat(a);
        if (l) lineas.push(l);
      } catch (err) {
        console.error('acción del chat', a, err);
        lineas.push('⚠️ No pude completar una acción (' + a.tipo + ').');
      }
    });
    return lineas;
  }

  // Avance contra el tope de una categoría (mismo cálculo que progresoPresupuestoTexto, pero como datos)
  function progresoPresupuestoDatos(categoria) {
    var tope = Number((estado.presupuestos || {})[categoria]) || 0;
    if (!tope) return null;
    var base = ((estado.presupuestosDesde || {})[mesActivo] || {})[categoria] || 0;
    var gastado = Math.max(0, (gastosPorCategoria(mesActivo)[categoria] || 0) - base);
    return { tope: tope, gastado: gastado, pct: Math.round((gastado / tope) * 100) };
  }

  // Tarjeta de resultado cuando el asistente anota un gasto (se ve solo en esta
  // sesión; al retomar una conversación vieja queda el texto con el "✅ …").
  function chatTarjetaHTML(card, i, j) {
    var cat = CAT_MAP[card.categoria];
    var prog = progresoPresupuestoDatos(card.categoria);
    var barra = '';
    if (prog) {
      var est = estadoPresupuesto(prog.gastado, prog.tope);
      barra = '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<div class="rs" style="display:flex;justify-content:space-between"><span>Presupuesto de ' + escapeHtml(getCatNombre(card.categoria)) + '</span><span>' + prog.pct + '% usado</span></div>' +
        '<div class="bar"><i style="width:' + Math.min(100, prog.pct) + '%;background:' + est.color + '"></i></div></div>';
    }
    return '<div class="card chat-card' + (card.deshecho ? ' deshecho' : '') + '"' + (card.deshecho ? ' style="opacity:.55"' : '') + '>' +
      '<div class="row">' + tileCat(card.categoria) +
      '<div class="grow"><div class="rs">' + escapeHtml(cat ? getCatNombre(card.categoria) : card.categoria) + '</div>' +
      '<div class="rt">' + escapeHtml(card.nota || 'Gasto') + (card.deshecho ? ' · deshecho' : '') + '</div></div>' +
      '<div style="font-size:17px;font-weight:800">' + fmt(card.monto) + '</div></div>' + barra + '</div>';
  }

  function chatNombreUsuario() {
    if (!miUsuario) return '';
    var meta = miUsuario.user_metadata || {};
    var nombre = meta.full_name || meta.name || (miUsuario.email || '').split('@')[0] || '';
    return nombre.split(' ')[0];
  }

  // ---- Datos reales para las tarjetas del chat ----
  // La IA solo ELIGE qué tarjeta mostrar ("visual"); los números salen de acá (de los datos de la app), nunca del modelo.
  // Se guarda una foto al momento de la respuesta: al reabrir la conversación la tarjeta sigue mostrando lo que se dijo.
  var MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  function datosVisualChat(tipo) {
    var ctx = contextoFinancieroParaChat();
    if (tipo === 'gastos_categorias') {
      var rank = (ctx.rankingCategorias || []).slice(0, 5);
      if (!rank.length) return null;
      var ant = ctx.mesAnterior;
      var variacion = (ant && ant.totalGastos > 0) ? Math.round(((ctx.totalGastos - ant.totalGastos) / ant.totalGastos) * 100) : null;
      var serie = mesesOrdenados().slice(-6).map(function (k) { return { mes: MESES_CORTOS[parseInt(k.slice(5, 7), 10) - 1], total: totalGastos(k), actual: k === mesActivo }; });
      return { tipo: tipo, mes: ctx.mesActivo, total: ctx.totalGastos, variacionPct: variacion, mesAnterior: ant ? ant.nombre : null, filas: rank.map(function (r) { return { nombre: r.nombre, monto: r.gastado, pct: r.porcentaje }; }), serie: serie };
    }
    if (tipo === 'comparacion_meses') {
      if (!ctx.mesAnterior || !ctx.variacionVsMesAnterior || !ctx.variacionVsMesAnterior.length) return null;
      return { tipo: tipo, actual: ctx.mesActivo, anterior: ctx.mesAnterior.nombre, totalActual: ctx.totalGastos, totalAnterior: ctx.mesAnterior.totalGastos,
        filas: ctx.variacionVsMesAnterior.map(function (v) { return { nombre: v.nombre, anterior: v.mesAnterior, actual: v.esteMes, pct: v.porcentaje }; }) };
    }
    if (tipo === 'presupuestos') {
      var filas = [];
      Object.keys(ctx.presupuestosPorCategoria || {}).forEach(function (c) {
        var t = Number(ctx.presupuestosPorCategoria[c]) || 0; if (t <= 0) return;
        var g = (ctx.gastosPorCategoria || {})[c] || 0;
        filas.push({ nombre: getCatNombre(c), gastado: g, tope: t, pct: Math.round((g / t) * 100) });
      });
      if (!filas.length) return null;
      filas.sort(function (a, b) { return b.pct - a.pct; });
      return { tipo: tipo, mes: ctx.mesActivo, filas: filas.slice(0, 6) };
    }
    if (tipo === 'proyeccion') {
      var p = ctx.proyeccionFinDeMes;
      if (!p || !p.esMesEnCurso) return null;
      return { tipo: tipo, mes: ctx.mesActivo, gastado: ctx.totalGastos, proyectado: Math.round(p.gastoPorRitmoActual), ingresos: ctx.totalIngresos, balanceProyectado: Math.round(p.balanceProyectado), porDia: p.disponiblePorDiaHastaFinDeMes, diasQueFaltan: ctx.diasQueFaltan };
    }
    return null;
  }

  // Atajos para seguir la charla: salen de la tarjeta (no son respuestas inventadas)
  function seguimientosChat(visual) {
    var s = [];
    try {
      if (visual && visual.tipo === 'gastos_categorias') {
        if (visual.filas[0]) s.push({ texto: 'Detalle de ' + visual.filas[0].nombre, pregunta: '¿En qué fui gastando dentro de ' + visual.filas[0].nombre + ' este mes?' });
        if (visual.mesAnterior) s.push({ texto: 'Comparar con ' + String(visual.mesAnterior).split(' ')[0].toLowerCase(), pregunta: 'Compará este mes con el anterior: ¿en qué categorías gasté más y en cuáles menos?' });
      } else if (visual && visual.tipo === 'comparacion_meses') {
        s.push({ texto: '¿Cuánto podría ahorrar?', pregunta: 'Con esta comparación, ¿cuánto podría ahorrar este mes y dónde me conviene ajustar?' });
      } else if (visual && visual.tipo === 'presupuestos') {
        s.push({ texto: '¿Cómo me ajusto?', pregunta: '¿Cómo me conviene ajustar el resto del mes para no pasarme de los presupuestos?' });
      } else if (visual && visual.tipo === 'proyeccion') {
        s.push({ texto: 'Ver presupuestos', pregunta: '¿Cómo voy con los presupuestos?' });
      }
    } catch (e) { s = []; }
    return s.slice(0, 2);
  }

  // Sugerencias según cómo viene el mes (la interfaz las usa en la pantalla inicial)
  function sugerenciasChat() {
    var sug = [];
    try {
      var porCat = gastosPorCategoria(mesActivo);
      var pres = estado.presupuestos || {};
      var excedidos = Object.keys(pres).filter(function (c) { return Number(pres[c]) > 0 && (porCat[c] || 0) > Number(pres[c]); });
      if (excedidos.length) sug.push({ texto: '¿Qué presupuesto me pasé?', pregunta: '¿Me pasé de algún presupuesto? Decime cuáles y por cuánto, y cómo lo puedo compensar.' });
      if (mesActivo === mesActualKey()) sug.push({ texto: '¿Cómo cierro el mes?', pregunta: '¿Cómo voy a cerrar el mes si sigo a este ritmo? ¿Cuánto puedo gastar por día hasta fin de mes?' });
      if (estado.meses[mesAnteriorKey(mesActivo)]) sug.push({ texto: 'Vs. mes pasado', pregunta: 'Compará este mes con el anterior: ¿en qué categorías gasté más y en cuáles menos?' });
      if (balanceMes(mesActivo) < 0) sug.push({ texto: '¿Dónde recorto?', pregunta: 'Mis gastos superan mis ingresos. ¿Dónde me conviene recortar primero?' });
      else sug.push({ texto: '¿Cuánto puedo ahorrar?', pregunta: '¿Cuánto podría ahorrar este mes y en qué categoría me conviene ajustar para ahorrar más?' });
    } catch (e) { sug = []; }
    return sug;
  }

  // Vuelve todo a como estaba ANTES de lo que hizo el asistente en este mensaje (foto en memoria).
  // Se conservan las conversaciones guardadas (estado.chats): lo único que se revierte son los datos.
  function deshacerCambiosChat(m, silencioso) {
    if (!m || !m.snap) { if (!silencioso) toast('Ya no se puede deshacer ese cambio.'); return false; }
    var chats = estado.chats;
    try {
      var antes = JSON.parse(m.snap);
      if (m.despues && window.MFSync) {
        // Fusión de tres vías: base = cómo quedó tras el asistente, "local" = cómo estaba antes, remoto = lo de ahora.
        // Así se revierte solo lo que hizo el asistente y se conserva lo que cargaron después (vos, tu pareja, Mercado Pago, el atajo).
        estado = window.MFSync.merge(JSON.parse(m.despues), antes, estado);
      } else {
        estado = antes;
      }
    } catch (e) { if (!silencioso) toast('No pude deshacer.'); return false; }
    estado.chats = chats;
    if (!estado.deudas) estado.deudas = [];
    if (!estado.catNombres) estado.catNombres = {};
    if (!estado.presupuestos) estado.presupuestos = {};
    if (!estado.meses[mesActivo]) mesActivo = asegurarMesActual();
    m.snap = null;
    m.despues = null;
    m.deshecho = true;
    renderListaCompra();
    (m.cards || []).forEach(function (c) {
      c.deshecho = true;
      var ix = chatYaRegistrados.indexOf(c.clave);
      if (ix !== -1) chatYaRegistrados.splice(ix, 1); // si lo vuelve a pedir, se puede anotar de nuevo
    });
    guardar();
    render(false);
    emitirChat('mensajes');
    if (!silencioso) toast('Cambios deshechos');
    return true;
  }

  // vista (opcional): 'voz' | 'chat'. asistente.js decide cuál mostrar si no se indica.
  function abrirChat(vista) {
    if (!modoCuenta || !miProyectoId) { toast('Iniciá sesión primero.'); return; }
    // Cada vez que se abre el asistente arranca una conversación nueva: las anteriores se retoman desde el historial
    chatIniciarNueva();
    document.getElementById('chatBack').classList.add('open');
    renderListaCompra();
    if (window.MFAsis) window.MFAsis.alAbrir(vista);
    chatAsegurarNube().then(function () { emitirChat('historial'); });
  }
  function cerrarChat() {
    if (chatEnviando) chatDetener();
    document.getElementById('chatBack').classList.remove('open');
    if (window.MFAsis) window.MFAsis.alCerrar();
  }

  // Corta lo que se está generando. No se aplica NINGÚN cambio (los cambios llegan recién al final de la respuesta);
  // lo que alcanzó a escribir queda en pantalla marcado como detenido.
  function chatDetener() {
    if (!chatEnviando || !chatTurno) return;
    chatTurno.cancelar();
  }

  // Genera de nuevo la ÚLTIMA respuesta: primero deshace lo que esa respuesta haya cambiado en los datos
  function chatRegenerar() {
    if (chatEnviando) return;
    var n = chatHistorial.length;
    if (n < 2 || chatHistorial[n - 1].rol !== 'assistant' || chatHistorial[n - 2].rol !== 'user') return;
    var ult = chatHistorial[n - 1], pregunta = chatHistorial[n - 2];
    if (pregunta.adjuntos && pregunta.adjuntos.length) { toast('Esa respuesta usó archivos: adjuntalos de nuevo y volvé a preguntar.'); return; }
    if (ult.snap && !deshacerCambiosChat(ult, true)) return;
    if (window.MFDatos && MFDatos.activo() && ult.guardado && ult.id) MFDatos.eliminarMensaje(ult.id).catch(function (e) { console.error(e); });
    chatHistorial.pop();
    emitirChat('mensajes');
    enviarMensajeChat(pregunta.texto, null, { modo: pregunta.origen === 'voz' ? 'voz' : 'texto', regenerar: true });
  }

  // alTerminar (opcional): se llama al final de todo el ciclo (con el texto que dijo la IA, o null si falló o se detuvo)
  // opciones: { modo: 'voz'|'texto', adjuntos: { bin, texto, meta } (de MFAdj.paraEnviar()), regenerar: true }
  function enviarMensajeChat(texto, alTerminar, opciones) {
    opciones = opciones || {};
    texto = String(texto || '').trim();
    var adj = opciones.adjuntos || { bin: [], texto: [], meta: [] };
    var hayAdj = !!(adj.bin.length || adj.texto.length);
    if ((!texto && !hayAdj) || chatEnviando) { if (alTerminar) alTerminar(null); return; }
    var modo = opciones.modo === 'voz' ? 'voz' : 'texto';
    if (!texto) texto = adj.meta.length > 1 ? 'Analizá los archivos que adjunté.' : 'Analizá el archivo que adjunté.';
    if (!opciones.regenerar) {
      chatHistorial.push({ id: nuevoId(), rol: 'user', texto: texto, origen: modo, adjuntos: adj.meta.length ? adj.meta : undefined });
      chatPersistirLog();
    }
    chatEnviando = true;
    emitirChat('enviando', true); emitirChat('mensajes');
    // Al armar el historial para la IA, mandamos SOLO lo que ella misma dijo
    // (sin el "✅ ..." que agrega el cliente) — si no, la IA ve sus propias
    // confirmaciones viejas en el historial y tiende a repetirlas/recontarlas.
    // Los avisos de falla ("No entendí…", "No pude responder…") no se le mandan: solo la confundirían
    var historialParaIA = chatHistorial.slice(0, -1).filter(function (h) {
      return !(h.rol === 'assistant' && (h.falla || /^(No entendí bien|No pude responder ahora|Perdón, se me trabó)/.test(h.texto || '')));
    }).map(function (h) {
      var t = h.textoIA || h.texto;
      if (h.adjuntos && h.adjuntos.length) t += ' [adjuntó: ' + h.adjuntos.map(function (a) { return a.nombre; }).join(', ') + ']';
      return { rol: h.rol, texto: t };
    });
    // La respuesta llega de a pedazos (stream): el texto se ve en vivo y, en modo voz, empieza a sonar con la primera frase
    var textoVivo = '';
    var vozSesion = null;
    var turno = { cancelado: false, ctrl: (typeof AbortController !== 'undefined') ? new AbortController() : null };
    chatTurno = turno;
    turno.cancelar = function () {
      if (turno.cancelado) return;
      turno.cancelado = true;
      if (turno.ctrl) { try { turno.ctrl.abort(); } catch (e) {} }
      if (vozSesion && chatVozExterna && chatVozExterna.cancelar) chatVozExterna.cancelar();
      chatEnviando = false; chatTurno = null;
      var parcial = textoVivo.trim();
      if (parcial) chatHistorial.push({ id: nuevoId(), rol: 'assistant', texto: parcial, textoIA: parcial, detenido: true, origen: modo });
      chatPersistirLog();
      emitirChat('enviando', false); emitirChat('parcial', ''); emitirChat('mensajes');
      if (alTerminar) alTerminar(null);
    };
    function alParcial(trozo) {
      if (turno.cancelado) return;
      textoVivo += trozo;
      emitirChat('parcial', textoVivo);
    }
    function alFrase(frase) {
      if (turno.cancelado || modo !== 'voz' || !chatVozActivada || !chatVozExterna || !chatVozExterna.iniciar) return;
      if (!vozSesion) vozSesion = chatVozExterna.iniciar();
      vozSesion.agregar(frase);
    }
    function falla() {
      if (turno.cancelado) return;
      chatEnviando = false; chatTurno = null;
      if (vozSesion) vozSesion.terminar(null);
      chatHistorial.push({ id: nuevoId(), rol: 'assistant', texto: 'No pude responder ahora, intentá de nuevo en un rato.', falla: true, origen: modo });
      chatPersistirLog();
      emitirChat('enviando', false); emitirChat('parcial', ''); emitirChat('mensajes');
      if (alTerminar) alTerminar(null);
    }
    llamarChatIA({
      mensaje: texto, historial: historialParaIA, contexto: contextoFinancieroParaChat(), modo: modo,
      preferencias: { longitud: asisPrefs.longitud, tarjetas: !!asisPrefs.tarjetas },
      adjuntos: adj.bin.length ? adj.bin : undefined, adjuntosTexto: adj.texto.length ? adj.texto : undefined
    }, alParcial, alFrase, turno).then(function (res) {
      if (turno.cancelado) return;
      if (res.error || !res.data || res.data.error) { falla(); return; }
      chatEnviando = false; chatTurno = null;
      // Freno de seguridad: si la IA repite (por error) un gasto que ya se
      // registró en esta conversación, NO lo volvemos a cargar — evita
      // duplicar gastos reales por una confusión del modelo.
      var datos = res.data;
      var hayCambios = !!((datos.registrar && datos.registrar.length) || datos.presupuesto || (datos.pagosDeudas && datos.pagosDeudas.length) || (datos.acciones && datos.acciones.length));
      var lineaPermiso = null;
      if (hayCambios && miRol === 'lector') {
        // Cuenta de solo lectura: el asistente puede contestar, pero no modificar nada
        datos = { respuesta: datos.respuesta, registrar: [], presupuesto: null, pagosDeudas: [], acciones: [], visual: datos.visual };
        hayCambios = false;
        lineaPermiso = '🔒 Tu cuenta es de solo lectura, así que no puedo modificar datos.';
      }
      // Foto del estado ANTES de aplicar nada: alimenta el botón "Deshacer" (solo vive en memoria)
      var snap = hayCambios ? JSON.stringify(estado) : null;
      // Cambios generales que pidió el usuario (editar, sacar, agregar filas/ingresos/deudas, cambiar de mes…).
      // Van primero: si cambian de mes, los gastos nuevos de este mismo mensaje caen en ese mes.
      var accionesLineas = aplicarAccionesChat(datos.acciones);
      var registrados = (datos.registrar || []).filter(function (it) {
        var clave = it.categoria + '|' + it.monto + '|' + (it.nota || '');
        if (chatYaRegistrados.indexOf(clave) !== -1) return false;
        chatYaRegistrados.push(clave);
        return true;
      });
      // Presupuesto por chat: si el usuario acaba de fijar un tope (ej. "quiero
      // gastar 200000 en comida este mes"), lo guardamos como cualquier otro
      // presupuesto de la app (misma tabla que usa la página de Analíticas), y
      // marcamos desde cuánto gastado arranca a contar (ANTES de sumar los
      // gastos de este mismo mensaje) — así "es un presupuesto nuevo" y no
      // arrastra lo que ya se había gastado en la categoría antes de pedirlo.
      var pres = datos.presupuesto;
      var presupuestoTexto = null;
      if (pres && CAT_MAP[pres.categoria] && Number(pres.monto) > 0) {
        marcarBasePresupuestoChat(pres.categoria);
        estado.presupuestos[pres.categoria] = Math.round(Number(pres.monto));
        presupuestoTexto = '🎯 Presupuesto de ' + getCatNombre(pres.categoria) + ': ' + fmt(pres.monto) + ' este mes.';
      }
      var tarjetas = [];
      registrados.forEach(function (it) {
        // La fecha solo se respeta si cae en el mes que se está viendo (los gastos se anotan en ese mes)
        var fecha = (it.fecha && it.fecha.slice(0, 7) === mesActivo) ? it.fecha : undefined;
        registrarCompra(it.categoria, it.monto, it.nota || null, null, fecha, it.fila ? { nombre: it.fila } : null);
        tarjetas.push({ categoria: it.categoria, monto: it.monto, nota: it.nota || null, clave: it.categoria + '|' + it.monto + '|' + (it.nota || '') });
      });
      // Pagos de deudas que pidió el usuario (registrarPago/revertirPago guardan y redibujan solos)
      var pagosLineas = aplicarPagosDeudasChat(datos.pagosDeudas);
      if (hayCambios) { guardar(); render(false); }
      // Foto DESPUÉS de aplicar: Deshacer revierte solo la diferencia antes→después, sin tocar lo que se cargó luego
      var snapDespues = hayCambios ? JSON.stringify(estado) : null;
      // Progreso contra presupuesto: una línea por cada categoría distinta que
      // se acaba de registrar (o que se acaba de fijar), solo si tiene tope.
      var categoriasParaProgreso = registrados.map(function (it) { return it.categoria; });
      if (pres && categoriasParaProgreso.indexOf(pres.categoria) === -1) categoriasParaProgreso.push(pres.categoria);
      var progresoLineas = [];
      categoriasParaProgreso.filter(function (c, i, arr) { return arr.indexOf(c) === i; }).forEach(function (c) {
        var linea = progresoPresupuestoTexto(c);
        if (linea) progresoLineas.push(linea);
      });
      var textoIA = datos.respuesta || '';
      var textoMostrado = textoIA;
      if (registrados.length) {
        textoMostrado += '\n\n✅ ' + registrados.map(function (it) { return fmt(it.monto) + ' en ' + getCatNombre(it.categoria) + (it.fila ? ' · fila ' + it.fila : ''); }).join(', ');
      }
      if (accionesLineas.length) textoMostrado += '\n\n' + accionesLineas.join('\n');
      if (pagosLineas.length) textoMostrado += '\n\n' + pagosLineas.join('\n');
      if (presupuestoTexto) textoMostrado += '\n\n' + presupuestoTexto;
      if (progresoLineas.length) textoMostrado += '\n\n' + progresoLineas.join('\n');
      if (lineaPermiso) textoMostrado += '\n\n' + lineaPermiso;
      // Tarjeta de datos (solo si el usuario no la apagó y no hubo cambios en este mismo mensaje)
      var visual = null;
      if (asisPrefs.tarjetas && datos.visual && !hayCambios) { try { visual = datosVisualChat(datos.visual); } catch (e) { visual = null; } }
      // Solo se puede deshacer lo último que hizo el asistente (la foto vieja ya no sirve)
      chatHistorial.forEach(function (h) { if (h.snap) { h.snap = null; h.despues = null; } });
      // `cards`, `snap` y `seguimientos` viven solo en memoria: no cambian el modelo de datos
      chatHistorial.push({ id: nuevoId(), rol: 'assistant', texto: textoMostrado, textoIA: textoIA, origen: modo, visual: visual || undefined,
        cards: tarjetas.length ? tarjetas : undefined, snap: snap || undefined, despues: snapDespues || undefined, seguimientos: visual ? seguimientosChat(visual) : undefined, nuevo: true });
      chatPersistirLog();
      emitirChat('enviando', false); emitirChat('parcial', ''); emitirChat('mensajes');
      renderListaCompra();
      if (modo === 'voz') {
        if (!chatVozActivada) { if (alTerminar) alTerminar(textoIA); }
        else if (vozSesion) {
          // Ya se está hablando por frases: se suma lo que falte (por ejemplo si cambió la respuesta tras buscar en la web) y se cierra
          var yaDicho = textoVivo.trim();
          if (yaDicho && textoIA.trim().indexOf(yaDicho) !== 0) vozSesion.agregar(textoIA);
          vozSesion.terminar(function () { if (alTerminar) alTerminar(textoIA); });
        } else chatHablar(textoIA, function () { if (alTerminar) alTerminar(textoIA); });
      } else {
        // Chat de texto: respuesta SOLO escrita, nunca se reproduce audio
        if (alTerminar) alTerminar(textoIA);
      }
    }).catch(function () { falla(); });
  }

  // Pide la respuesta al asistente. Primero por STREAM (llegan frases a medida que la IA las arma: se puede
  // mostrar y hablar sin esperar el final); si el stream no anda, cae al pedido normal.
  // Devuelve una promesa con { data, error }, igual que supabase.functions.invoke.
  function llamarChatIA(cuerpo, alParcial, alFrase, turno) {
    var recibioAlgo = false;
    return sbClient.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) throw new Error('sin sesión');
      return fetch(CUENTA_URL + '/functions/v1/chat-ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.access_token, 'apikey': CUENTA_ANON_KEY },
        body: JSON.stringify(Object.assign({}, cuerpo, { stream: true })),
        signal: turno && turno.ctrl ? turno.ctrl.signal : undefined
      });
    }).then(function (res) {
      if (!res.ok || !res.body || !res.body.getReader) throw new Error('sin stream');
      var lector = res.body.getReader(), dec = new TextDecoder(), buf = '', resultado = null, errorMsg = null;
      function procesar(linea) {
        var ev; try { ev = JSON.parse(linea); } catch (e) { return; }
        if (ev.t === 'd') { recibioAlgo = true; if (alParcial) alParcial(ev.s || ''); }
        else if (ev.t === 'frase') { recibioAlgo = true; if (alFrase) alFrase(ev.texto || ''); }
        else if (ev.t === 'fin') resultado = ev.data;
        else if (ev.t === 'error') errorMsg = ev.error || 'error';
        else if (ev.respuesta !== undefined) resultado = ev; // el servidor contestó sin stream (versión vieja)
      }
      function leer() {
        return lector.read().then(function (x) {
          if (x.done) { if (buf.trim()) procesar(buf.trim()); return; }
          buf += dec.decode(x.value, { stream: true });
          var idx;
          while ((idx = buf.indexOf('\n')) !== -1) { var linea = buf.slice(0, idx).trim(); buf = buf.slice(idx + 1); if (linea) procesar(linea); }
          return leer();
        });
      }
      return leer().then(function () {
        if (resultado) return { data: resultado, error: null };
        throw new Error(errorMsg || 'el stream se cortó');
      });
    }).catch(function (e) {
      if (turno && turno.cancelado) return { data: null, error: e };
      // Si ya se mostró o habló algo, NO se repite el pedido (saldría duplicado): se informa el error
      if (recibioAlgo) return { data: null, error: e };
      return sbClient.functions.invoke('chat-ia', { body: cuerpo });
    });
  }

  // ---------- Lista de compras: panel del chat ----------
  var listaAbierta = true;
  function renderListaCompra() {
    var box = document.getElementById('listaCompra');
    if (!box) return;
    var l = listaCompra();
    if (!l.items.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = '';
    var opciones = SUPERMERCADOS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === l.super ? ' selected' : '') + '>' + escapeHtml(s.nombre) + '</option>'; }).join('');
    if (!SUPERMERCADOS.some(function (s) { return s.id === l.super; })) opciones += '<option value="' + escapeAttr(l.super) + '" selected>' + escapeHtml(l.super) + '</option>';
    box.innerHTML =
      '<div class="lc-head"><button type="button" class="lc-toggle" data-lc="toggle" aria-expanded="' + listaAbierta + '">🛒 Lista · ' + l.items.length + (l.items.length === 1 ? ' artículo' : ' artículos') + '</button>' +
      '<select class="lc-super" data-lc="super" aria-label="Supermercado">' + opciones + '</select>' +
      '<b class="lc-total">' + fmt(totalLista()) + '</b></div>' +
      (sucursalActual() ? '<div class="lc-suc">📍 ' + escapeHtml(sucursalActual().nombre) + '</div>' : '') +
      (listaAbierta
        ? '<div class="lc-items">' + l.items.map(function (it) {
          return '<div class="lc-item"><span class="lc-n">' + escapeHtml(it.nombre) + ((it.cantidad || 1) > 1 ? ' <i>×' + it.cantidad + '</i>' : '') + '</span><span class="lc-m">' + fmt(it.monto) + '</span>' +
            '<button type="button" class="lc-x" data-lc="quitar" data-id="' + escapeAttr(it.id) + '" aria-label="Sacar ' + escapeAttr(it.nombre) + ' de la lista">✕</button></div>';
        }).join('') + '</div>' +
        '<div class="lc-acc"><button type="button" class="chip" data-lc="vaciar">Vaciar</button><button type="button" class="chip lc-ok" data-lc="anotar">Anotar como gasto</button></div>'
        : '');
    var cont = box.querySelector('.lc-items');
    if (cont) cont.scrollTop = cont.scrollHeight;
  }
  function listaCompraClick(e) {
    var b = e.target.closest('[data-lc]');
    if (!b) return;
    var acc = b.getAttribute('data-lc');
    if (acc === 'toggle') { listaAbierta = !listaAbierta; renderListaCompra(); return; }
    if (acc === 'super') return;
    if (miRol === 'lector') { toast('Tu cuenta es de solo lectura.'); return; }
    var l = listaCompra();
    if (acc === 'quitar') {
      l.items = l.items.filter(function (x) { return x.id !== b.getAttribute('data-id'); });
    } else if (acc === 'vaciar') {
      if (!confirm('¿Vaciar la lista de compras?')) return;
      l.items = [];
    } else if (acc === 'anotar') {
      var linea = ejecutarAccionChat({ tipo: 'lista_registrar' });
      toast(linea.replace(/^\S+\s/, ''));
      render(false);
    }
    guardar();
    renderListaCompra();
  }

  // ---------- Escáner de códigos de barra (para sumar un producto con su precio a la lista) ----------
  // Lee EAN-13/EAN-8/UPC con BarcodeDetector (Chrome/Android) o, si el navegador no lo tiene, con la librería ZXing.
  // El precio sale de la tienda online del supermercado elegido (función `precio-producto`); es el precio de la web,
  // no siempre igual al de la góndola. Siempre se puede corregir el nombre y el precio antes de agregar.
  var bcStream = null, bcRAF = null, bcZx = null, bcSigue = false;
  function bcMsg(html) { var s = document.getElementById('bcSheet'); if (s) s.innerHTML = html; }
  function parseMontoInput(v) { var n = Number(String(v || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : 0; }

  function abrirEscanerBarras() {
    if (!(modoCuenta && miProyectoId)) { toast('Iniciá sesión primero.'); return; }
    if (miRol === 'lector') { toast('Tu cuenta es de solo lectura.'); return; }
    var back = document.getElementById('bcScanBack');
    back.classList.add('open');
    document.getElementById('bcSuper').textContent = superNombre(listaCompra().super);
    bcEsperarCodigo();
  }
  function bcEsperarCodigo(aviso) {
    var suc = sucursalActual();
    bcMsg('<div class="bc-hint">' + escapeHtml(aviso || 'Apuntá al código de barras del producto') + '</div>' +
      '<div class="bc-suc"><span>📍 ' + escapeHtml(suc ? suc.nombre : 'Sin sucursal elegida') + '</span><button type="button" class="chip" id="bcSucBtn">' + (suc ? 'Cambiar' : 'Sucursal cercana') + '</button></div>' +
      '<div class="bc-manual"><input type="text" inputmode="numeric" id="bcEan" placeholder="o escribí el código" autocomplete="off"><button type="button" class="chip" id="bcEanOk">Buscar</button></div>');
    document.getElementById('bcEanOk').onclick = function () { var v = document.getElementById('bcEan').value.replace(/\D/g, ''); if (v.length >= 8) bcManejarCodigo(v); else toast('El código tiene entre 8 y 14 números.'); };
    document.getElementById('bcSucBtn').onclick = bcElegirSucursal;
    bcIniciarCamara();
  }
  // Sucursal elegida para el supermercado actual de la lista (si se cambió de supermercado, ya no vale)
  function sucursalActual() {
    var l = listaCompra();
    return (l.sucursal && l.sucursal.super === l.super) ? l.sucursal : null;
  }
  // Pide la ubicación, busca las sucursales más cercanas del supermercado elegido y deja elegir una
  function bcElegirSucursal() {
    var sup = listaCompra().super;
    if (!navigator.geolocation) { toast('Este navegador no permite ubicación.'); return; }
    bcDetener();
    bcMsg('<div class="bc-hint">Buscando tu ubicación…</div>');
    navigator.geolocation.getCurrentPosition(function (pos) {
      bcMsg('<div class="bc-hint">Buscando sucursales de ' + escapeHtml(superNombre(sup)) + ' cerca tuyo…</div>');
      sbClient.functions.invoke('precio-producto', { body: { accion: 'sucursales', super: sup, lat: pos.coords.latitude, lng: pos.coords.longitude } }).then(function (res) {
        var d = res && res.data;
        if (res.error || !d || d.error || !d.sucursales || !d.sucursales.length) {
          bcEsperarCodigo((d && d.error) || 'No encontré sucursales de ' + superNombre(sup) + ' con consulta online.'); return;
        }
        window.__sucursalesCercanas = d.sucursales;
        bcMsg('<div class="bc-hint">Elegí la sucursal (' + escapeHtml(superNombre(sup)) + ')</div>' + d.sucursales.map(function (s, i) {
          return '<button type="button" class="bc-suc-op" data-i="' + i + '"><b>' + escapeHtml(s.nombre) + '</b><span>' + escapeHtml(s.direccion) + ' · ' + s.distanciaKm.toString().replace('.', ',') + ' km</span></button>';
        }).join('') + '<button type="button" class="chip" id="bcSucNo">Volver</button>');
        document.getElementById('bcSucNo').onclick = function () { bcEsperarCodigo(); };
        document.querySelectorAll('.bc-suc-op').forEach(function (b) {
          b.onclick = function () {
            var s = window.__sucursalesCercanas[parseInt(b.getAttribute('data-i'), 10)];
            listaCompra().sucursal = { super: sup, sellerId: s.sellerId, nombre: s.nombre, cp: s.cp };
            guardar();
            bcEsperarCodigo('Sucursal elegida: ' + s.nombre);
          };
        });
      }, function () { bcEsperarCodigo('No pude buscar sucursales ahora.'); });
    }, function (err) {
      bcEsperarCodigo(err && err.code === 1 ? 'Sin permiso de ubicación. Podés activarlo en los ajustes del navegador.' : 'No pude obtener tu ubicación.');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }
  function bcIniciarCamara() {
    bcDetener();
    var video = document.getElementById('bcVideo');
    bcSigue = true;
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { bcMsg('<div class="bc-hint">Este navegador no deja usar la cámara. Escribí el código a mano.</div><div class="bc-manual"><input type="text" inputmode="numeric" id="bcEan" placeholder="código de barras"><button type="button" class="chip" id="bcEanOk">Buscar</button></div>'); document.getElementById('bcEanOk').onclick = function () { var v = document.getElementById('bcEan').value.replace(/\D/g, ''); if (v.length >= 8) bcManejarCodigo(v); }; return; }
    if ('BarcodeDetector' in window) {
      var det;
      try { det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch (e) { det = null; }
      if (det) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (stream) {
          if (!bcSigue) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
          bcStream = stream; video.srcObject = stream; video.play();
          (function tick() {
            if (!bcSigue) return;
            det.detect(video).then(function (r) {
              if (r && r.length && r[0].rawValue) { bcManejarCodigo(r[0].rawValue); return; }
              bcRAF = requestAnimationFrame(tick);
            }, function () { bcRAF = requestAnimationFrame(tick); });
          })();
        }).catch(function () { toast('No pude acceder a la cámara.'); });
        return;
      }
    }
    // Sin BarcodeDetector (Safari, Firefox, Chrome de escritorio en Windows): ZXing por CDN
    function usarZX() {
      try {
        bcZx = new window.ZXing.BrowserMultiFormatReader();
        bcZx.decodeFromVideoDevice(undefined, video, function (res) {
          if (res && bcSigue) { var t = res.getText ? res.getText() : res.text; if (t) bcManejarCodigo(t); }
        }).catch(function () { toast('No pude acceder a la cámara.'); });
      } catch (e) { toast('No se pudo iniciar el lector. Escribí el código a mano.'); }
    }
    if (window.ZXing) { usarZX(); return; }
    var sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    sc.onload = function () { if (bcSigue) usarZX(); };
    sc.onerror = function () { toast('No se pudo cargar el lector. Escribí el código a mano.'); };
    document.head.appendChild(sc);
  }
  function bcDetener() {
    bcSigue = false;
    if (bcRAF) { cancelAnimationFrame(bcRAF); bcRAF = null; }
    if (bcZx) { try { bcZx.reset(); } catch (e) {} bcZx = null; }
    if (bcStream) { bcStream.getTracks().forEach(function (t) { t.stop(); }); bcStream = null; }
    var v = document.getElementById('bcVideo');
    if (v) v.srcObject = null;
  }
  function cerrarEscanerBarras() {
    bcDetener();
    document.getElementById('bcScanBack').classList.remove('open');
    renderListaCompra();
  }
  function bcManejarCodigo(ean) {
    ean = String(ean).replace(/\D/g, '');
    if (ean.length < 8) return;
    bcDetener();
    var sup = listaCompra().super;
    bcMsg('<div class="bc-hint">Código ' + escapeHtml(ean) + ' · buscando precio en ' + escapeHtml(superNombre(sup)) + '…</div>');
    sbClient.functions.invoke('precio-producto', { body: { ean: ean, super: sup, sucursal: sucursalActual() } }).then(function (res) {
      var d = res && res.data;
      var nombre = '', precio = 0, aviso = '';
      if (res.error || !d || (d.error && d.code !== 'no_soportado')) aviso = 'No pude consultar el precio ahora. Cargalo a mano.';
      else if (d.code === 'no_soportado') aviso = superNombre(sup) + ' no tiene consulta automática de precios. Cargá el precio a mano.';
      else if (!d.encontrado) aviso = 'No encontré ese código en ' + superNombre(sup) + '. Cargá el nombre y el precio a mano.';
      else {
        nombre = d.nombre; precio = d.precio;
        var sucA = sucursalActual();
        if (d.sucursal && sucA) aviso = d.sucursal.disponible ? 'Disponible en ' + sucA.nombre + '. Precio de la web para esa sucursal; en góndola puede variar.' : 'Sin stock en ' + sucA.nombre + ' según la web. Precio de referencia: revisalo.';
        else if (!d.disponible) aviso = 'Ojo: figura sin stock en la tienda online, revisá el precio.';
        else aviso = 'Precio de la tienda online de ' + d.tienda + '; puede diferir del de la góndola.';
      }
      bcFormulario(ean, nombre, precio, aviso);
    }, function () { bcFormulario(ean, '', 0, 'No pude consultar el precio ahora. Cargalo a mano.'); });
  }
  function bcFormulario(ean, nombre, precio, aviso) {
    bcMsg('<div class="bc-hint">' + escapeHtml(aviso) + '</div>' +
      '<div class="bc-form"><input type="text" id="bcNombre" placeholder="Producto" value="' + escapeAttr(nombre) + '">' +
      '<div class="bc-fila"><input type="text" inputmode="decimal" id="bcPrecio" placeholder="Precio $" value="' + (precio ? precio : '') + '"><input type="number" id="bcCant" min="1" max="99" value="1" aria-label="Cantidad"></div>' +
      '<div class="bc-fila"><button type="button" class="chip" id="bcOtro">Cancelar</button><button type="button" class="chip lc-ok" id="bcAdd">Agregar a la lista</button></div></div>');
    document.getElementById('bcOtro').onclick = function () { bcEsperarCodigo(); };
    document.getElementById('bcAdd').onclick = function () {
      var n = document.getElementById('bcNombre').value.trim() || ('Producto ' + ean);
      var cant = Math.max(1, parseInt(document.getElementById('bcCant').value, 10) || 1);
      var unit = parseMontoInput(document.getElementById('bcPrecio').value);
      if (!(unit > 0)) { toast('Poné el precio.'); return; }
      agregarALista(n, unit * cant, cant, ean);
      guardar(); renderListaCompra();
      toast('Agregado: ' + n + ' · van ' + fmt(totalLista()));
      bcEsperarCodigo('Listo. Escaneá el siguiente o cerrá.');
    };
  }

  // ---------- Registro rápido: atajos del celular y propuestas pendientes ----------
  // Ver docs/REGISTRO-RAPIDO.md. El token se genera ACÁ, en el navegador: al servidor solo llega su hash SHA-256
  // (tabla tokens_atajo). Se muestra una única vez. Las propuestas (movimientos_pendientes) las crea la función
  // gasto-rapido; desde la app solo se ven, se registran o se ignoran (RLS: dueño/editor).
  var ATAJO_URL_BASE = CUENTA_URL + '/functions/v1/gasto-rapido';
  var pendientesCache = [];
  var pendPollTimer = null;
  var atajoEnCurso = false;

  function puedeAtajos() { return !!(modoCuenta && miProyectoId && miUsuario && (miRol === 'dueno' || miRol === 'editor')); }

  function generarTokenAtajo() {
    var b = new Uint8Array(32);
    crypto.getRandomValues(b);
    var s = btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return 'mfa_' + s; // 4 + 43 caracteres
  }
  function sha256Hex(texto) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function haceTiempo(iso) {
    if (!iso) return 'nunca';
    var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 90) return 'recién';
    if (s < 3600) return 'hace ' + Math.round(s / 60) + ' min';
    if (s < 86400) return 'hace ' + Math.round(s / 3600) + ' h';
    return 'hace ' + Math.round(s / 86400) + (Math.round(s / 86400) === 1 ? ' día' : ' días');
  }

  // --- Ajustes > Atajos del celular ---
  function renderAtajos() {
    var sect = document.getElementById('atajosSect');
    if (!sect) return;
    sect.style.display = puedeAtajos() ? '' : 'none';
    var pendRow = document.getElementById('ajPendBtn');
    if (pendRow) { pendRow.style.display = puedeAtajos() ? '' : 'none'; var sepP = document.getElementById('ajPendSep'); if (sepP) sepP.style.display = pendRow.style.display; }
    if (!puedeAtajos()) return;
    // Solo dentro del APK de Android: acceso a la pantalla nativa del detector de pagos
    var apkBtn = document.getElementById('apkDetectorBtn');
    if (apkBtn) apkBtn.style.display = window.MisFinanzasApk ? '' : 'none';
    var cont = document.getElementById('atajosLista');
    sbClient.from('tokens_atajo').select('id,dispositivo,alcance,creado_en,ultimo_uso,revocado')
      .order('creado_en', { ascending: false }).then(function (res) {
        if (res.error) { cont.innerHTML = '<p class="rs" style="padding:0 16px 14px">No se pudo cargar la lista de dispositivos.</p>'; return; }
        var filas = res.data || [];
        cont.innerHTML = filas.map(function (t) {
          var tipo = t.alcance === 'detector' ? 'Android · detector de pagos' : 'iPhone · atajo';
          var estadoTxt = t.revocado ? '<span class="dev-rev">Revocado</span>' : 'Último uso: ' + haceTiempo(t.ultimo_uso);
          return '<hr class="sep"><div class="dev-row' + (t.revocado ? ' off' : '') + '"><div class="grow"><div class="t">' + escapeHtml(t.dispositivo) + '</div>' +
            '<div class="s">' + tipo + ' · ' + estadoTxt + '</div></div>' +
            (t.revocado ? '' : '<button type="button" class="chip" data-revocar="' + escapeAttr(t.id) + '" data-nombre="' + escapeAttr(t.dispositivo) + '">Revocar</button>') + '</div>';
        }).join('');
      });
  }

  function modalNuevoAtajo() {
    if (!puedeAtajos()) { toast('Solo el dueño o un editor puede conectar celulares.'); return; }
    var nombreBase = (miUsuario.user_metadata && (miUsuario.user_metadata.full_name || miUsuario.user_metadata.name) || '').split(' ')[0];
    abrirModal('<h3>Conectar un celular</h3>' +
      '<p class="sub">Vas a poder anotar gastos sin abrir la app. El código que se genera da acceso para <b>anotar</b> gastos en tu cuenta (no para leer ni borrar tus datos); lo podés revocar cuando quieras.</p>' +
      '<div class="field"><label>Tipo de celular</label>' +
      '<div class="dev-tipos"><button type="button" class="opt sel" id="atajoIos" data-alc="gasto"><b>iPhone</b><span class="rs">Atajo del Centro de control</span></button>' +
      '<button type="button" class="opt" id="atajoAnd" data-alc="detector"><b>Android</b><span class="rs">Detecta pagos de Mercado Pago</span></button></div></div>' +
      '<div class="field"><label for="atajoNombre">Nombre del dispositivo</label><input type="text" id="atajoNombre" maxlength="40" value="' + escapeAttr(nombreBase ? 'iPhone de ' + nombreBase : 'Mi iPhone') + '" autocomplete="off"></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button><button class="btn btn-primary" id="atajoGenerar">Generar código</button></div>');
    var alcance = 'gasto';
    function elegir(a) {
      alcance = a;
      document.getElementById('atajoIos').classList.toggle('sel', a === 'gasto');
      document.getElementById('atajoAnd').classList.toggle('sel', a === 'detector');
      var inp = document.getElementById('atajoNombre');
      if (/^(Mi |iPhone de |Android de )/.test(inp.value)) inp.value = (a === 'gasto' ? (nombreBase ? 'iPhone de ' + nombreBase : 'Mi iPhone') : (nombreBase ? 'Android de ' + nombreBase : 'Mi Android'));
    }
    document.getElementById('atajoIos').onclick = function () { elegir('gasto'); };
    document.getElementById('atajoAnd').onclick = function () { elegir('detector'); };
    if (window.MisFinanzasApk) elegir('detector');   // dentro del APK de Android lo normal es conectar este mismo celular
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('atajoGenerar').onclick = function () {
      var nombre = document.getElementById('atajoNombre').value.trim().slice(0, 60);
      if (!nombre) { toast('Poné un nombre para reconocerlo.'); return; }
      if (atajoEnCurso) return;
      atajoEnCurso = true;
      var token = generarTokenAtajo();
      sha256Hex(token).then(function (hash) {
        return sbClient.from('tokens_atajo').insert({ user_id: miUsuario.id, proyecto_id: miProyectoId, token_hash: hash, dispositivo: nombre, alcance: alcance });
      }).then(function (res) {
        atajoEnCurso = false;
        if (res.error) { toast('No se pudo crear el código (' + (res.error.message || 'error') + ')'); return; }
        mostrarTokenAtajo(token, nombre, alcance);
        renderAtajos();
      }, function () { atajoEnCurso = false; toast('No se pudo crear el código.'); });
    };
  }
  function mostrarTokenAtajo(token, nombre, alcance) {
    // Dentro del APK de Android el código de tipo detector se guarda solo en la app (sin copiar y pegar)
    var conectado = false;
    if (alcance === 'detector' && window.MisFinanzasApk && window.MisFinanzasApk.guardarDetector) {
      try { conectado = window.MisFinanzasApk.guardarDetector(token, ATAJO_URL_BASE) === true; } catch (e) {}
    }
    abrirModal('<h3>Código de «' + escapeHtml(nombre) + '»</h3>' +
      (conectado ? '<p class="sub"><b>✔ Este celular ya quedó conectado</b> al detector de pagos: no hace falta copiar nada. Igual podés guardar el código por si lo necesitás.</p>' : '') +
      '<p class="sub"><b>Copialo ahora:</b> por seguridad no se vuelve a mostrar. Si lo perdés, revocá este celular y generá otro.</p>' +
      '<div class="tok-box" id="tokTexto">' + escapeHtml(token) + '</div>' +
      '<div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-primary" id="tokCopiar">Copiar código</button></div>' +
      '<div class="field" style="margin-top:14px"><label>Dirección del servicio</label><div class="tok-box" id="tokUrl">' + escapeHtml(ATAJO_URL_BASE) + '</div></div>' +
      '<div class="modal-actions"><button class="btn" id="urlCopiar">Copiar dirección</button><button class="btn btn-ghost" id="tokListo">Ya lo copié</button></div>');
    function copiar(texto, msg) {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(function () { toast(msg); }, function () { toast('No pude copiar: seleccionalo a mano.'); });
      else toast('Tu navegador no deja copiar: seleccionalo a mano.');
    }
    document.getElementById('tokCopiar').onclick = function () { copiar(token, 'Código copiado'); };
    document.getElementById('urlCopiar').onclick = function () { copiar(ATAJO_URL_BASE, 'Dirección copiada'); };
    document.getElementById('tokListo').onclick = function () {
      // El token deja de estar en pantalla
      document.getElementById('tokTexto').textContent = '';
      cerrarModal();
    };
  }
  function revocarAtajo(id, nombre) {
    confirmar('¿Revocar «' + escapeHtml(nombre) + '»? Ese celular deja de poder anotar gastos al instante.', function () {
      sbClient.from('tokens_atajo').update({ revocado: true }).eq('id', id).then(function (res) {
        if (res.error) toast('No se pudo revocar (' + (res.error.message || 'error') + ')');
        else toast('Celular revocado');
        renderAtajos();
      });
    }, 'Sí, revocar');
  }

  // --- Pendientes ---
  function actualizarBadgePendientes(n) {
    var b = document.getElementById('pendBadge'), btn = document.getElementById('pendBtn');
    if (btn) btn.style.display = puedeAtajos() ? '' : 'none';
    if (!b) return;
    b.textContent = n > 9 ? '9+' : String(n);
    b.style.display = n > 0 ? '' : 'none';
  }
  function cargarPendientes() {
    if (!puedeAtajos()) { pendientesCache = []; actualizarBadgePendientes(0); return Promise.resolve([]); }
    return sbClient.from('movimientos_pendientes').select('*').eq('estado', 'pendiente')
      .order('creado_en', { ascending: false }).limit(50).then(function (res) {
        if (res.error) return pendientesCache;
        pendientesCache = res.data || [];
        actualizarBadgePendientes(pendientesCache.length);
        try { renderKpisPC(); } catch (e) { /* la tarjeta es solo de PC */ }
        return pendientesCache;
      });
  }
  function iniciarPollPendientes() {
    if (pendPollTimer) clearInterval(pendPollTimer);
    cargarPendientes();
    pendPollTimer = setInterval(function () { if (!document.hidden) cargarPendientes(); }, 20000);
  }
  function filasDeCategoriaMes(cat, mk) {
    var m = estado.meses[mk];
    return ((m && m.gastos) || []).filter(function (g) { return g.categoria === cat; }).map(function (g) { return g.nombre; });
  }
  function opcionesFilaPend(cat, mk, elegida) {
    var filas = filasDeCategoriaMes(cat, mk);
    if (elegida && filas.indexOf(elegida) === -1) filas.push(elegida);
    return '<option value="">' + escapeHtml(nombreAcumulador(cat)) + ' (general)</option>' +
      filas.filter(function (f) { return f !== nombreAcumulador(cat); }).map(function (f) {
        return '<option value="' + escapeAttr(f) + '"' + (f === elegida ? ' selected' : '') + '>' + escapeHtml(f) + '</option>';
      }).join('');
  }
  function modalPendientes(foco) {
    if (!puedeAtajos()) return;
    cargarPendientes().then(function (lista) {
      var cuerpo;
      if (!lista.length) {
        cuerpo = '<p class="empty-hint">No hay nada pendiente 🎉<br>Acá aparecen los pagos que detectó tu celular y los de Mercado Pago que todavía no cargaste.</p>';
      } else {
        cuerpo = lista.map(function (p) {
          var esIng = p.tipo === 'ingreso';
          var mk = String(p.fecha).slice(0, 7);
          // Lo que se eligió la última vez para este comercio le gana a la sugerencia del servidor
          var apr = esIng ? null : comercioAprendido(p.comercio);
          var catSug = apr ? apr.categoria : p.categoria_sugerida;
          var filaSug = apr ? apr.fila : p.fila_sugerida;
          var conocido = !esIng && CAT_MAP[catSug] && (apr || (p.confianza != null && Number(p.confianza) >= 0.7));
          var rep = esIng ? null : pendienteRepetido(p);
          var opcCat = CATEGORIAS.map(function (c) {
            return '<option value="' + c.id + '"' + (c.id === catSug ? ' selected' : '') + '>' + c.icon + '  ' + escapeHtml(getCatNombre(c.id)) + '</option>';
          }).join('');
          var origen = p.origen === 'android-notif' ? 'Android' : p.origen === 'mercadopago' ? 'Mercado Pago' : p.origen === 'ios-comprobante' ? 'iPhone · comprobante' : 'Atajo';
          return '<div class="pend-item" data-pid="' + escapeAttr(p.id) + '" data-mes="' + escapeAttr(mk) + '"' + (conocido && !rep ? ' data-conocido="1"' : '') + (rep ? ' data-repetido="1"' : '') + '>' +
            '<div class="pend-top"><div class="grow"><div class="rt">' + escapeHtml(p.comercio || (esIng ? 'Ingreso' : 'Pago sin nombre')) + '</div>' +
            '<div class="rs">' + fechaCortaApp(String(p.fecha)) + ' · ' + origen + (apr ? ' · como la última vez' : (conocido ? ' · comercio conocido' : '')) + '</div></div>' +
            '<div class="amt">' + (esIng ? '+ ' : '- ') + fmt(p.monto) + '</div></div>' +
            (rep ? '<div class="pend-aviso">Parece repetido: ya cargaste ' + fmt(rep.monto) + ' el ' + fechaCortaApp(rep.fecha) + (rep.nota ? ' (' + escapeHtml(rep.nota) + ')' : '') + '.</div>' : '') +
            (esIng ? '' : '<div class="pend-sel"><select class="pCat" aria-label="Categoría">' + (catSug ? '' : '<option value="">Elegí una categoría…</option>') + opcCat + '</select>' +
              '<select class="pFila" aria-label="Fila">' + opcionesFilaPend(catSug || '', mk, filaSug) + '</select></div>' +
              '<input type="text" class="pNota" maxlength="80" placeholder="Nota (opcional): qué compraste" aria-label="Nota" style="width:100%;margin-top:6px">') +
            '<div class="pend-acc">' + (p.origen === 'mercadopago' && p.contraparte ? '<button type="button" class="chip" data-pend="interna" title="Plata que se mueve entre ustedes: no es un gasto">Entre nosotros</button>' : '') +
            '<button type="button" class="chip" data-pend="ignorar">Ignorar</button><button type="button" class="chip lc-ok" data-pend="registrar">Registrar</button></div></div>';
        }).join('');
      }
      var nConocidos = (cuerpo.match(/data-conocido="1"/g) || []).length;
      abrirModal('<h3>Pendientes de confirmar</h3><p class="sub">Revisá la categoría y registrá, o ignorá lo que no sea un gasto tuyo.</p>' +
        (nConocidos > 1 ? '<button class="btn btn-primary" id="pendTodos" style="width:100%;margin-bottom:10px">Registrar los ' + nConocidos + ' que ya conozco</button>' : '') +
        '<div class="pend-lista">' + cuerpo + '</div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" id="pendRevisarMP" title="Mira los últimos 30 días y te sugiere lo que no está cargado. No registra nada solo.">Revisar Mercado Pago</button>' +
        '<button class="btn btn-ghost" id="pendCerrar">Cerrar</button></div>');
      document.getElementById('pendCerrar').onclick = cerrarModal;
      document.getElementById('pendRevisarMP').onclick = revisarMercadoPagoAhora;
      var bTodos = document.getElementById('pendTodos');
      if (bTodos) bTodos.onclick = function () { registrarPendientesConocidos(bTodos); };
      if (foco) {
        var el = document.querySelector('.pend-item[data-pid="' + String(foco).replace(/[^a-z0-9-]/gi, '') + '"]');
        if (el) { el.style.outline = '2px solid var(--accent, #7aa2ff)'; el.style.borderRadius = '12px'; setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 60); }
      }
    });
  }
  // Categoría y fila que se eligieron la última vez para un comercio (se aprende al registrar)
  function comercioAprendido(comercio) {
    var k = normalizarTexto(comercio || '').trim();
    if (!k || !estado.comercioCat) return null;
    var a = estado.comercioCat[k];
    return a && CAT_MAP[a.categoria] ? a : null;
  }
  function aprenderComercio(comercio, categoria, fila) {
    var k = normalizarTexto(comercio || '').trim();
    if (!k || !CAT_MAP[categoria]) return;
    if (!estado.comercioCat) estado.comercioCat = {};
    estado.comercioCat[k] = { categoria: categoria, fila: fila || null };
  }
  // ¿Ya hay un gasto cargado por el mismo monto el mismo día o uno antes/después?
  function pendienteRepetido(p) {
    var mk = String(p.fecha).slice(0, 7), movId = 'rp_' + p.id;
    var f = new Date(String(p.fecha).slice(0, 10) + 'T12:00:00').getTime();
    var monto = Math.round(Number(p.monto) || 0);
    var hallado = null;
    [mk].concat(Object.keys(estado.meses).filter(function (k) { return k !== mk; })).forEach(function (k) {
      if (hallado || !estado.meses[k]) return;
      (estado.meses[k].movimientos || []).forEach(function (mv) {
        if (hallado || mv.id === movId || Math.round(Number(mv.monto) || 0) !== monto || !mv.fecha) return;
        var d = Math.abs(new Date(String(mv.fecha).slice(0, 10) + 'T12:00:00').getTime() - f) / 86400000;
        if (d <= 1.01) hallado = mv;
      });
    });
    return hallado;
  }
  // "Registrar los que ya conozco": de a uno, con la categoría ya elegida (los repetidos y los ingresos quedan para revisar a mano)
  function registrarPendientesConocidos(btn) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.pend-item[data-conocido="1"]'));
    if (!items.length) return;
    btn.disabled = true;
    var hechos = 0, i = 0;
    function siguiente() {
      if (i >= items.length) {
        btn.textContent = hechos === 1 ? 'Registré 1' : 'Registré ' + hechos;
        toast(hechos === items.length ? 'Listo: registré ' + hechos : 'Registré ' + hechos + ' de ' + items.length + '. Revisá los que quedaron.');
        return;
      }
      var it = items[i++];
      btn.textContent = 'Registrando ' + i + ' de ' + items.length + '…';
      var p = pendientesCache.filter(function (x) { return x.id === it.getAttribute('data-pid'); })[0];
      var catSel = it.querySelector('.pCat');
      if (!p || !catSel || !CAT_MAP[catSel.value] || !document.body.contains(it)) return siguiente();
      var filaSel = it.querySelector('.pFila'), notaIn = it.querySelector('.pNota');
      return Promise.resolve(resolverPendiente(p, it, { categoria: catSel.value, fila: filaSel && filaSel.value ? filaSel.value : null, nota: notaIn ? notaIn.value.trim().slice(0, 80) : '' }, true))
        .then(function (ok) { if (ok) hechos++; return siguiente(); });
    }
    siguiente();
  }
  // Aviso push de un pago nuevo: ?pendiente=<id> abre la propuesta para elegir categoría; con &nota=1 (ya registrado solo) pide la nota.
  function abrirPendienteDesdeAviso(id, pedirNota) {
    if (!id || !puedeAtajos()) return;
    cargarPendientes().then(function (lista) {
      if (lista.some(function (x) { return x.id === id; })) { modalPendientes(id); return; }
      var movId = 'rp_' + id;
      var mv = null;
      Object.keys(estado.meses).forEach(function (k) {
        (estado.meses[k].movimientos || []).forEach(function (x) { if (x.id === movId) mv = x; });
      });
      if (!mv) { toast('Ese pago ya estaba resuelto.'); return; }
      abrirModal('<h3>Pago registrado</h3><p class="sub">' + fmt(mv.monto) + ' en ' + escapeHtml(getCatNombre(mv.categoria)) + ' (' + escapeHtml(mv.nota || '') + ')</p>' +
        '<label class="sub" for="notaAuto">' + (pedirNota ? '¿Qué compraste? (opcional)' : 'Nota') + '</label>' +
        '<input type="text" id="notaAuto" maxlength="80" style="width:100%" placeholder="Ej: yerba y galletitas">' +
        '<div class="modal-actions"><button class="btn btn-ghost" id="notaAutoNo">Dejar así</button><button class="btn" id="notaAutoSi">Guardar nota</button></div>');
      document.getElementById('notaAutoNo').onclick = cerrarModal;
      document.getElementById('notaAutoSi').onclick = function () {
        var t = (document.getElementById('notaAuto').value || '').trim().slice(0, 80);
        if (t) { mv.nota = (mv.nota ? mv.nota + ' · ' : '') + t; guardar(); render(false); toast('Nota guardada'); }
        cerrarModal();
      };
    });
  }
  // Lee el mensaje real de error de gasto-rapido ({error, mensaje}) en vez del genérico de supabase-js
  function mensajeErrorFuncion(error, porDefecto) {
    return (async function () {
      try {
        if (error && error.context && typeof error.context.json === 'function') {
          var body = await error.context.json();
          if (body && body.mensaje) return String(body.mensaje);
        }
      } catch (e) {}
      return porDefecto;
    })();
  }
  // "Revisar Mercado Pago": mira los últimos 30 días y deja en Pendientes lo que no está cargado. No registra nada.
  function revisarMercadoPagoAhora() {
    var btn = document.getElementById('pendRevisarMP');
    if (!btn || btn.disabled) return;
    btn.disabled = true; btn.textContent = 'Revisando…';
    sbClient.functions.invoke('gasto-rapido/mp-revisar', { body: {} }).then(function (res) {
      if (res.error) {
        return mensajeErrorFuncion(res.error, 'No se pudo revisar Mercado Pago. Probá de nuevo en un rato.').then(function (m) {
          toast(m); btn.disabled = false; btn.textContent = 'Revisar Mercado Pago';
        });
      }
      var r = res.data || {};
      var partes = [];
      partes.push(r.nuevos ? (r.nuevos === 1 ? '1 pago sin cargar' : r.nuevos + ' pagos sin cargar') : 'No falta nada');
      if (r.ya_cargados) partes.push(r.ya_cargados + ' ya estaban cargados');
      if (r.entre_ustedes) partes.push(r.entre_ustedes + (r.entre_ustedes === 1 ? ' transferencia' : ' transferencias') + ' entre ustedes');
      toast(partes.join(' · '));
      modalPendientes();
    });
  }
  // "Entre nosotros": esa transferencia es plata que se mueve entre ustedes. Se oculta y las próximas con esa cuenta no se sugieren.
  function marcarPendienteInterna(p) {
    confirmar('¿Es plata que se mueve entre ustedes (por ejemplo, una transferencia a tu pareja)?<br>No se registra como gasto y las próximas transferencias con esa misma cuenta ya no se van a sugerir.', function () {
      sbClient.functions.invoke('gasto-rapido/mp-interna', { body: { id: p.id } }).then(function (res) {
        if (res.error) {
          return mensajeErrorFuncion(res.error, 'No se pudo marcar. Probá de nuevo.').then(function (m) { toast(m); modalPendientes(p.id); });
        }
        var ocultas = (res.data && res.data.ocultas) || [p.id];
        pendientesCache = pendientesCache.filter(function (x) { return ocultas.indexOf(x.id) === -1; });
        actualizarBadgePendientes(pendientesCache.length);
        toast(ocultas.length > 1 ? 'Listo: oculté ' + ocultas.length + ' transferencias entre ustedes' : 'Listo: no cuenta como gasto');
        modalPendientes();
      });
    }, 'Sí, es entre nosotros');
  }
  function pendienteClick(e) {
    var b = e.target.closest('[data-pend]');
    if (!b) return;
    var it = b.closest('.pend-item');
    var p = pendientesCache.filter(function (x) { return x.id === it.getAttribute('data-pid'); })[0];
    if (!p) return;
    if (b.getAttribute('data-pend') === 'interna') { if (!it.getAttribute('data-ocupado')) marcarPendienteInterna(p); return; }
    if (b.getAttribute('data-pend') === 'ignorar') resolverPendiente(p, it, null);
    else {
      var catSel = it.querySelector('.pCat');
      var cat = catSel ? catSel.value : null;
      if (p.tipo !== 'ingreso' && !CAT_MAP[cat]) { toast('Elegí una categoría.'); return; }
      if (it.getAttribute('data-repetido') && !it.getAttribute('data-repok')) {
        it.setAttribute('data-repok', '1');
        b.textContent = 'Sí, registrar igual';
        toast('Parece repetido. Si igual querés cargarlo, tocá de nuevo.');
        return;
      }
      var filaSel = it.querySelector('.pFila');
      var notaIn = it.querySelector('.pNota');
      resolverPendiente(p, it, { categoria: cat, fila: filaSel && filaSel.value ? filaSel.value : null, nota: notaIn ? notaIn.value.trim().slice(0, 80) : '' });
    }
  }
  function pendienteCambio(e) {
    if (!e.target.classList.contains('pCat')) return;
    var it = e.target.closest('.pend-item');
    it.querySelector('.pFila').innerHTML = opcionesFilaPend(e.target.value, it.getAttribute('data-mes'), null);
  }
  function movimientoYaRegistrado(movId) {
    return Object.keys(estado.meses).some(function (k) {
      var m = estado.meses[k];
      return (m.movimientos || []).some(function (x) { return x.id === movId; }) || (m.ingresos || []).some(function (x) { return x.id === movId; });
    });
  }
  function marcarPendiente(p, cambios) {
    cambios.resuelto_en = new Date().toISOString();
    cambios.resuelto_por = miUsuario.id;
    return sbClient.from('movimientos_pendientes').update(cambios).eq('id', p.id).eq('estado', 'pendiente').select('id');
  }
  // Registrar / ignorar. Registrar es idempotente: el id del movimiento sale del id de la propuesta (rp_<id>), y la
  // propuesta recién se marca como registrada cuando el guardado en la nube tuvo éxito. Si algo falla, repetir no duplica.
  // Devuelve una promesa: true si quedó resuelta. "callado" evita el aviso de cada una (lo usa "registrar todos").
  function resolverPendiente(p, it, destino, callado) {
    if (it.getAttribute('data-ocupado')) return Promise.resolve(false);
    it.setAttribute('data-ocupado', '1');
    function listo(msg) {
      pendientesCache = pendientesCache.filter(function (x) { return x.id !== p.id; });
      actualizarBadgePendientes(pendientesCache.length);
      it.remove();
      if (!callado) toast(msg);
      if (!pendientesCache.length) { var l = document.querySelector('.pend-lista'); if (l) l.innerHTML = '<p class="empty-hint">No hay nada pendiente 🎉</p>'; }
      return true;
    }
    function fallo(msg) { it.removeAttribute('data-ocupado'); toast(msg); return false; }
    if (!destino) {
      return marcarPendiente(p, { estado: 'ignorado' }).then(function (res) {
        if (res.error) return fallo('No se pudo ignorar (' + (res.error.message || 'error') + ')');
        return listo('Ignorado');
      });
    }
    var movId = 'rp_' + p.id;
    var mk = String(p.fecha).slice(0, 7);
    if (!movimientoYaRegistrado(movId)) {
      if (!estado.meses[mk]) {
        if (mk === mesActualKey()) asegurarMesActual();
        else return Promise.resolve(fallo('El mes ' + mesKeyLabel(mk) + ' no está creado en la app: creálo primero.'));
      }
      var m = estado.meses[mk];
      var extra = { id: movId, origen: p.origen === 'android-notif' ? 'detector-android' : p.origen === 'mercadopago' ? 'mercadopago' : 'atajo-ios', dispositivo: p.origen === 'android-notif' ? 'Android' : p.origen === 'mercadopago' ? 'Mercado Pago' : 'iPhone', creadoEn: new Date().toISOString() };
      if (p.tipo === 'ingreso') {
        if (!m.ingresos) m.ingresos = [];
        m.ingresos.push({ id: movId, nombre: p.comercio || 'Ingreso', monto: Number(p.monto), origen: extra.origen, dispositivo: extra.dispositivo, creadoEn: extra.creadoEn });
      } else {
        var previo = mesActivo;
        mesActivo = mk; // registrarCompra escribe en el mes que se está viendo
        try { registrarCompra(destino.categoria, Number(p.monto), (p.comercio || '') + (destino.nota ? (p.comercio ? ' · ' : '') + destino.nota : '') || null, null, String(p.fecha), destino.fila ? { nombre: destino.fila } : null, extra); }
        finally { mesActivo = previo; }
        aprenderComercio(p.comercio, destino.categoria, destino.fila);
      }
      guardar();
    }
    return guardarYEsperar().then(function (ok) {
      if (!ok) return fallo('No se pudo guardar en la nube. Reintentá: no se duplica.');
      render(false);
      return marcarPendiente(p, { estado: 'registrado', categoria_final: destino.categoria || null, fila_final: destino.fila || null, movimiento_id: movId }).then(function (res) {
        if (res.error) return fallo('Se registró, pero no se pudo marcar como resuelta. Reintentá: no se duplica.');
        return listo(p.tipo === 'ingreso' ? 'Ingreso registrado' : 'Gasto registrado');
      });
    }, function () { return fallo('No se pudo guardar en la nube. Reintentá: no se duplica.'); });
  }
  // Guarda ya y devuelve una promesa con true si el proyecto quedó guardado (sin esperar el retraso de 800 ms)
  function guardarYEsperar() {
    clearTimeout(guardarCuentaTimer);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
    var intentos = 0;
    function intentar() {
      if (guardandoCuenta && intentos++ < 40) return new Promise(function (ok) { setTimeout(ok, 250); }).then(intentar);
      return guardarEnProyecto().then(function (r) { return !!(r && r.ok); });
    }
    return intentar();
  }

  // ---------- Persistencia ----------
  function guardar() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); }
    catch (e) { console.error('No se pudo guardar', e); }
    if (modoCuenta) {
      if (miRol === 'lector') return; // solo lectura: nunca escribe al proyecto compartido
      clearTimeout(guardarCuentaTimer);
      guardarCuentaTimer = setTimeout(guardarEnProyecto, 800);
    } else if (nubeActiva()) {
      clearTimeout(guardarNubeTimer);
      guardarNubeTimer = setTimeout(nubeGuardar, 800); // subida con leve retraso
    }
  }

  function cargar() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (raw) {
      try { estado = JSON.parse(raw); } catch (e) { estado = null; }
    }
    if (!estado || !estado.meses) {
      estado = construirDesdeSemilla();
      guardar();
    }
    // normalizar campos que pueden faltar en copias viejas
    if (!estado.deudas) estado.deudas = [];
    if (!estado.catNombres) estado.catNombres = {};
    if (!estado.presupuestos) estado.presupuestos = {};
    if (!estado.chats) estado.chats = [];
  }

  // Convierte los datos precargados del Excel al formato interno (con ids)
  function construirDesdeSemilla() {
    var semilla = window.DATOS_INICIALES || { meses: {}, deudas: [] };
    var out = { version: 1, meses: {}, deudas: [], catNombres: {}, presupuestos: {}, chats: [] };
    Object.keys(semilla.meses || {}).forEach(function (k) {
      var m = semilla.meses[k];
      out.meses[k] = {
        ingresos: (m.ingresos || []).map(function (i) { return { id: uid(), nombre: i.nombre, monto: i.monto }; }),
        gastos: (m.gastos || []).map(function (g) { return { id: uid(), categoria: g.categoria, nombre: g.nombre, monto: g.monto }; })
      };
    });
    out.deudas = (semilla.deudas || []).map(function (d) {
      return {
        id: uid(), nombre: d.nombre, saldo: d.saldo || 0,
        cuotaActual: d.cuotaActual, cuotaTotal: d.cuotaTotal,
        cuotaMensual: d.cuotaMensual || 0, activa: true
      };
    });
    if (Object.keys(out.meses).length === 0) {
      var hoy = new Date();
      var k = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
      out.meses[k] = { ingresos: [], gastos: [] };
    }
    return out;
  }

  // ============================================================
  //  NUBE (Supabase) — sincronización con el bot de Telegram
  // ============================================================
  function cargarNubeCfg() {
    try { nubeCfg = JSON.parse(localStorage.getItem(NUBE_KEY) || 'null'); } catch (e) { nubeCfg = null; }
  }
  function nubeActiva() { return !!(nubeCfg && nubeCfg.url && nubeCfg.key); }
  function nubeHeaders(extra) {
    var h = { 'apikey': nubeCfg.key, 'Authorization': 'Bearer ' + nubeCfg.key, 'Content-Type': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function nubeUrl(path) { return nubeCfg.url.replace(/\/+$/, '') + '/rest/v1/' + path; }

  // Trae la fila completa {data, rev} o null si no existe
  function nubeTraer() {
    return fetch(nubeUrl('finanzas?id=eq.' + FILA_ID + '&select=data,rev'), { headers: nubeHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) { return rows[0] || null; });
  }

  // Sube el estado actual (upsert) incrementando la revisión
  function nubeGuardar() {
    if (!nubeActiva() || guardandoNube) return Promise.resolve();
    guardandoNube = true;
    nubeRev = (nubeRev < 0 ? 0 : nubeRev) + 1;
    var body = [{ id: FILA_ID, data: estado, rev: nubeRev, updated_by: 'app', updated_at: new Date().toISOString() }];
    return fetch(nubeUrl('finanzas'), {
      method: 'POST',
      headers: nubeHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(body)
    }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t); }); })
      .catch(function (e) { console.warn('nube: no se pudo guardar', e); })
      .then(function () { guardandoNube = false; });
  }

  // Revisa periódicamente si el bot (u otro dispositivo) cambió algo
  function nubeIniciarPoll() {
    if (nubePollTimer) clearInterval(nubePollTimer);
    nubePollTimer = setInterval(function () {
      if (!nubeActiva() || guardandoNube || modoCuenta) return;
      fetch(nubeUrl('finanzas?id=eq.' + FILA_ID + '&select=rev'), { headers: nubeHeaders() })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
          var row = rows[0];
          if (!row || row.rev <= nubeRev) return;
          // hay cambios remotos; evitamos interrumpir si estás escribiendo
          var ae = document.activeElement;
          if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
          return nubeTraer().then(function (full) {
            if (!full) return;
            estado = full.data; nubeRev = full.rev;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
            if (!estado.meses[mesActivo]) mesActivo = mesesOrdenados().slice(-1)[0];
            render(true);
            toast('Actualizado desde la nube ☁️');
          });
        })
        .catch(function () {});
    }, 5000);
  }

  // Conecta al arrancar: baja lo remoto o sube lo local si es la primera vez
  function nubeConectar() {
    if (!nubeActiva()) return Promise.resolve();
    return nubeTraer().then(function (row) {
      if (row) {
        estado = row.data; nubeRev = row.rev;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
        mesActivo = asegurarMesActual();
        render(true);
      } else {
        nubeRev = 0;
        return nubeGuardar(); // primera vez: subimos lo que ya tenías local
      }
    }).then(function () {
      nubeIniciarPoll();
      actualizarIndicadorNube(true);
    }).catch(function (e) {
      console.warn('nube: no se pudo conectar', e);
      actualizarIndicadorNube(false);
      toast('No se pudo conectar a la nube ☁️');
    });
  }

  function actualizarIndicadorNube(ok) {
    var b = document.getElementById('menuBtn');
    if (b) b.classList.toggle('conectado', nubeActiva() && ok !== false);
  }

  // ============================================================
  //  CUENTA CON GOOGLE — login real, un proyecto compartido por persona
  //  Solo corre en la versión hosteada (http/https). El archivo local
  //  (file://) ignora todo esto y sigue funcionando como siempre.
  // ============================================================
  function esHosteado() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }
  function mostrarLoginGate(mostrar) {
    var g = document.getElementById('loginGate');
    if (g) g.style.display = mostrar ? 'flex' : 'none';
  }
  function mostrarBotonVincular(mostrar) {
    var b = document.getElementById('conectarGoogleBtn');
    if (b) b.style.display = mostrar ? '' : 'none';
  }
  function entrarComoInvitado() {
    try { localStorage.setItem('misFinanzas_invitado', '1'); } catch (e) {}
    mostrarLoginGate(false);
    mostrarBotonVincular(true);
  }
  function iniciarLoginGoogle() {
    // Dentro del APK de Android: Google no deja iniciar sesión dentro de un WebView, así que el
    // login se hace en el navegador (Chrome Custom Tab) y vuelve a la app por misfinanzas://auth
    // (esa dirección tiene que estar en Supabase > Authentication > URL Configuration > Redirect URLs).
    if (window.MisFinanzasApk && window.MisFinanzasApk.abrirLoginGoogle) {
      sbClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: 'misfinanzas://auth', skipBrowserRedirect: true } }).then(function (r) {
        if (r && r.data && r.data.url) window.MisFinanzasApk.abrirLoginGoogle(r.data.url);
        else toast('No se pudo iniciar el login con Google.');
      });
      return;
    }
    sbClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
  }

  // Link de invitación (?invite=token en la URL): lo guardamos apenas se
  // detecta, para que sobreviva el ida-y-vuelta del login con Google.
  function capturarInviteLinkDeUrl() {
    try {
      var params = new URLSearchParams(location.search);
      var tokenUrl = params.get('invite');
      if (tokenUrl) localStorage.setItem('misFinanzas_inviteToken', tokenUrl);
    } catch (e) {}
  }
  function hayInviteLinkPendiente() {
    try { return !!localStorage.getItem('misFinanzas_inviteToken'); } catch (e) { return false; }
  }
  function tomarInviteLinkPendiente() {
    var t = null;
    try { t = localStorage.getItem('misFinanzas_inviteToken'); } catch (e) {}
    try { localStorage.removeItem('misFinanzas_inviteToken'); } catch (e) {}
    return t;
  }

  // sbClient.functions.invoke() envuelve cualquier respuesta no-2xx en un error
  // genérico ("Edge Function returned a non-2xx status code") y esconde el
  // mensaje real que mandó la función (ej: "ya tenés tu proyecto con datos").
  // El texto real vive en error.context, que es la Response cruda — hay que
  // leerla a mano para mostrar algo útil en vez del genérico.
  function errorDeEdgeFunction(error) {
    return (async function () {
      try {
        if (error && error.context && typeof error.context.json === 'function') {
          var body = await error.context.json();
          if (body && body.error) return new Error(body.error);
        }
      } catch (e) {}
      return error;
    })();
  }

  // Compara el estado actual (ignorando ids autogenerados) contra una semilla
  // recién construida, para saber si un invitado realmente cargó datos propios
  // o si todavía está mirando los datos de ejemplo sin haberlos tocado —
  // así al vincular con Google no le mandamos datos de muestra a su cuenta real.
  function huellaEstado(st) {
    var claves = Object.keys(st.meses || {}).sort();
    return JSON.stringify({
      meses: claves.map(function (k) {
        var m = st.meses[k] || {};
        return {
          k: k,
          ingresos: (m.ingresos || []).map(function (i) { return [i.nombre, i.monto]; }),
          gastos: (m.gastos || []).map(function (g) { return [g.categoria, g.nombre, g.monto]; })
        };
      }),
      deudas: (st.deudas || []).map(function (d) {
        return [d.nombre, d.saldo, d.cuotaActual, d.cuotaTotal, d.cuotaMensual, d.activa];
      })
    });
  }
  // Cuántos movimientos tiene un estado (todos los meses) y si tiene algún dato real cargado.
  function cantidadMovimientos(st) {
    var n = 0;
    if (st && st.meses) Object.keys(st.meses).forEach(function (k) { n += ((st.meses[k] || {}).movimientos || []).length; });
    return n;
  }
  function tieneDatosReales(st) {
    if (!st || !st.meses) return false;
    if (cantidadMovimientos(st) || (st.deudas || []).length) return true;
    return Object.keys(st.meses).some(function (k) {
      var m = st.meses[k] || {};
      return (m.ingresos || []).concat(m.gastos || []).some(function (x) { return Number(x && x.monto) > 0; });
    });
  }
  function invitadoTieneDatosPropios() {
    return huellaEstado(estado) !== huellaEstado(construirDesdeSemilla());
  }

  // Decide a qué proyecto pertenece este usuario (el propio, uno al que lo
  // invitaron, o le crea uno nuevo si es la primera vez que entra) y carga
  // sus datos reales, reemplazando lo que hubiera local/de semilla.
  var bootstrapEnCurso = false;
  async function bootstrapProyecto(user) {
    if (bootstrapEnCurso) return; // ya se está resolviendo, evita crear proyectos duplicados
    bootstrapEnCurso = true;
    try {
      var r1 = await sbClient.from('miembros').select('proyecto_id,rol')
        .eq('user_id', user.id).eq('estado', 'aceptado').maybeSingle();
      if (r1.error) throw r1.error;
      var miProps = r1.data;

      // Si vino de un link de invitación (?invite=token, compartido por WhatsApp
      // o cualquier otro medio), lo canjeamos antes que nada — ahí el rol y el
      // proyecto ya están definidos por el dueño, sin importar con qué mail
      // se haya logueado. Esto corre SIEMPRE que haya un token pendiente, sin
      // importar si la cuenta ya tiene membresía propia: si no lo hiciéramos así,
      // alguien que ya entró antes (aunque sea de curioso, con un proyecto propio
      // vacío) se quedaría viendo su proyecto viejo en vez de unirse al compartido,
      // sin ningún error visible. La función del servidor ya sabe manejar ese caso
      // (borra el proyecto propio si nunca se usó, o avisa con un error claro si
      // tiene datos reales).
      if (hayInviteLinkPendiente()) {
        var tokenInvite = tomarInviteLinkPendiente();
        var rJoin = await sbClient.functions.invoke('unirse-por-link', { body: { token: tokenInvite } });
        if (rJoin.error) throw await errorDeEdgeFunction(rJoin.error);
        if (rJoin.data && rJoin.data.requiereConfirmacion) {
          // Ya tiene datos propios cargados: no los pisamos en silencio, le
          // preguntamos primero y solo si confirma le pedimos a la función que
          // borre su proyecto viejo y la sume al compartido (forzar:true).
          var quiereForzar = await confirmarUnionForzada(rJoin.data.duenoEmail);
          if (quiereForzar) {
            var rJoin2 = await sbClient.functions.invoke('unirse-por-link', { body: { token: tokenInvite, forzar: true } });
            if (rJoin2.error) throw await errorDeEdgeFunction(rJoin2.error);
            if (rJoin2.data && rJoin2.data.error) throw new Error(rJoin2.data.error);
            miProps = { proyecto_id: rJoin2.data.proyectoId, rol: rJoin2.data.rol };
            toast('¡Te sumaste al proyecto compartido! 🎉');
          }
          // Si cancela, seguimos con miProps tal cual (su propio proyecto de siempre).
        } else if (rJoin.data && rJoin.data.error) {
          throw new Error(rJoin.data.error);
        } else {
          miProps = { proyecto_id: rJoin.data.proyectoId, rol: rJoin.data.rol };
          toast('¡Te sumaste al proyecto compartido! 🎉');
        }
      } else if (!miProps) {
        var mail = (user.email || '').toLowerCase();
        var r2 = await sbClient.from('miembros').select('id,proyecto_id,rol')
          .eq('email', mail).eq('estado', 'pendiente').is('user_id', null).maybeSingle();
        if (r2.error) throw r2.error;

        if (r2.data) {
          var r3 = await sbClient.from('miembros')
            .update({ user_id: user.id, estado: 'aceptado' }).eq('id', r2.data.id);
          if (r3.error) throw r3.error;
          miProps = { proyecto_id: r2.data.proyecto_id, rol: r2.data.rol };
          toast('¡Te sumaste a un proyecto compartido! 🎉');
        } else {
          // Generamos el id acá mismo: pedirle a Supabase que nos devuelva el id
          // recién creado (.select()) no funciona todavía en este punto, porque
          // la política de lectura de "proyectos" exige una fila en "miembros"
          // que recién se crea en el siguiente paso — sin esto, el insert se
          // rechaza igual (RLS) aunque los datos sean correctos.
          var nuevoProyectoId = crypto.randomUUID();
          var datosInvitado = invitadoTieneDatosPropios() ? estado : null;
          var insertProyecto = { id: nuevoProyectoId, dueno_id: user.id };
          if (datosInvitado) insertProyecto.data = datosInvitado;
          var r4 = await sbClient.from('proyectos').insert(insertProyecto);
          if (r4.error) throw r4.error;
          var r5 = await sbClient.from('miembros').insert({
            proyecto_id: nuevoProyectoId, user_id: user.id, email: mail, rol: 'dueno', estado: 'aceptado'
          });
          if (r5.error) throw r5.error;
          miProps = { proyecto_id: nuevoProyectoId, rol: 'dueno' };
          if (datosInvitado) toast('Tus datos de invitado se vincularon a tu cuenta ✅');
        }
      }

      miProyectoId = miProps.proyecto_id;
      miRol = miProps.rol;

      var r6 = await sbClient.from('proyectos').select('data,rev').eq('id', miProyectoId).single();
      if (r6.error) throw r6.error;

      // Si este dispositivo tenía cambios sin subir (quedó offline, se cerró a mitad de un guardado), se fusionan
      // con lo del proyecto en vez de tirarlos: la base guardada dice cuál era el último estado sincronizado.
      var baseGuardada = leerBaseGuardada();
      var localPrevio = estado;
      // Una copia local SIN datos (app recién instalada o datos del navegador borrados) nunca se toma como "cambios
      // sin subir": la fusión la leería como que borraste todo y subiría el proyecto vacío.
      var tieneLocalSinSubir = !!(baseGuardada && window.MFSync && localPrevio && localPrevio.meses &&
        tieneDatosReales(localPrevio) && JSON.stringify(localPrevio) !== JSON.stringify(baseGuardada));
      estado = tieneLocalSinSubir ? window.MFSync.merge(baseGuardada, localPrevio, r6.data.data) : r6.data.data;
      normalizarEstadoRemoto();
      cuentaRev = r6.data.rev;
      setBaseCuenta(JSON.parse(JSON.stringify(r6.data.data)));
      // La copia local queda igual a lo que se bajó (antes quedaba la vacía del primer arranque y, al reabrir la app,
      // se comparaba con la base como si hubieras borrado todo)
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
      if (tieneLocalSinSubir) guardar();
      mesActivo = asegurarMesActual();
      render(true);
      actualizarChipUsuario(user);
      iniciarPollProyectoCuenta();
      iniciarPollPendientes();
    } catch (e) {
      console.error('bootstrapProyecto', e);
      toast((e && e.message) || 'No se pudo cargar tu proyecto — recargá la página para reintentar.');
    } finally {
      bootstrapEnCurso = false;
    }
  }

  // Avisa a los demás miembros que hubo actividad — pero no en cada guardado
  // (guardar() dispara esto cada ~800ms mientras alguien tipea, sería spam).
  // Como mucho uno cada 2 minutos.
  var ultimoAvisoActividad = 0;
  // Se pisa cada vez que se agrega/edita un gasto o ingreso concreto (ver
  // registrarCompra y conectarItemEvents), para que el aviso diga QUÉ pasó
  // en vez de un genérico "actualizó tus finanzas". Si no hay nada puntual
  // (ej. se borró una fila, se tocó una deuda), cae al genérico.
  var ultimaAccionDescripcion = null;
  function avisarActividad() {
    if (!miUsuario) return;
    var ahora = Date.now();
    if (ahora - ultimoAvisoActividad < 2 * 60 * 1000) return;
    ultimoAvisoActividad = ahora;
    var meta = miUsuario.user_metadata || {};
    var nombre = meta.full_name || meta.name || (miUsuario.email || '').split('@')[0] || 'Alguien';
    var detalle = ultimaAccionDescripcion || 'actualizó tus finanzas compartidas';
    ultimaAccionDescripcion = null;
    sbClient.functions.invoke('enviar-notificacion', {
      body: { proyectoId: miProyectoId, excluirUserId: miUsuario.id, titulo: 'Mis Finanzas', cuerpo: nombre + ' ' + detalle + '.' }
    }).catch(function () {}); // best-effort: si falla, no interrumpe el guardado real
  }

  // ---- Sincronización con el proyecto compartido (ver movil/sync-merge.js) ----
  // Se guarda con condición de rev; si otra persona (u otro dispositivo, el atajo, el bot) se adelantó, se fusiona
  // con lo suyo en vez de pisarlo, y se reintenta.
  function claveBase() { return 'misFinanzas_base_' + miProyectoId; }
  function setBaseCuenta(b) {
    cuentaBase = b;
    try { localStorage.setItem(claveBase(), JSON.stringify(b)); } catch (e) { /* sin lugar: la base queda solo en memoria */ }
  }
  function leerBaseGuardada() {
    try { var r = localStorage.getItem(claveBase()); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  }
  function normalizarEstadoRemoto() {
    if (!estado.deudas) estado.deudas = [];
    if (!estado.catNombres) estado.catNombres = {};
    if (!estado.presupuestos) estado.presupuestos = {};
    if (!estado.chats) estado.chats = [];
    if (!estado.meses) estado.meses = {};
  }
  function hayCambiosSinSubir() {
    return !!cuentaBase && JSON.stringify(estado) !== JSON.stringify(cuentaBase);
  }

  // En el APK de Android: avisa que se guardó algo para que los widgets se actualicen (la app nativa
  // limita la frecuencia, así que se puede llamar en cada guardado sin gastar pedidos de más).
  function avisarApk() {
    try { if (window.MisFinanzasApk && window.MisFinanzasApk.refrescarWidgets) window.MisFinanzasApk.refrescarWidgets(); } catch (e) {}
  }

  // Freno: nunca se sube un proyecto sin movimientos encima de uno que tenía muchos, salvo "Empezar de cero".
  var permitirVaciar = false;
  var FRENO_VACIO = 'freno: no se sube un proyecto vacío';
  function frenaVaciado(data) {
    return !permitirVaciar && cantidadMovimientos(data) === 0 && cantidadMovimientos(cuentaBase) >= 10;
  }

  function guardarEnProyecto() {
    if (!modoCuenta || !miProyectoId || guardandoCuenta || miRol === 'lector') return Promise.resolve({ ok: false, omitido: true });
    if (!window.MFSync) { console.error('Falta sync-merge.js: no se guarda en la nube para no pisar datos de otros.'); return Promise.resolve({ ok: false, error: 'sin sync-merge' }); }
    guardandoCuenta = true;
    return window.MFSync.sincronizar({
      getLocal: function () { return estado; },
      setLocal: function (e) { estado = e; normalizarEstadoRemoto(); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (err) {} },
      getBase: function () { return cuentaBase; },
      setBase: setBaseCuenta,
      getRev: function () { return cuentaRev; },
      setRev: function (n) { cuentaRev = n; },
      escribir: function (data, revEsperado) {
        if (frenaVaciado(data)) return Promise.resolve({ error: FRENO_VACIO });
        // UPDATE ... WHERE rev = el que leí: si alguien escribió antes, no actualiza nada (conflicto) y no se pisa su cambio
        return sbClient.from('proyectos').update({
          data: data, rev: revEsperado + 1, updated_by: 'app', updated_at: new Date().toISOString()
        }).eq('id', miProyectoId).eq('rev', revEsperado).select('rev').then(function (res) {
          if (res.error) return { error: res.error.message || 'error' };
          if (res.data && res.data.length) return { ok: true, rev: res.data[0].rev };
          return { conflicto: true };
        });
      },
      leerRemoto: function () {
        return sbClient.from('proyectos').select('data,rev').eq('id', miProyectoId).single().then(function (res) {
          if (res.error || !res.data) throw new Error(res.error ? res.error.message : 'sin datos');
          return res.data;
        });
      }
    }).then(function (r) {
      guardandoCuenta = false;
      if (r.mergeado) {
        // Se bajó y fusionó lo de otra persona: se redibuja
        if (!estado.meses[mesActivo]) mesActivo = mesesOrdenados().slice(-1)[0];
        render(true);
      }
      if (r.error === FRENO_VACIO) {
        // Algo dejó la copia del celular vacía: se vuelve a lo último sincronizado en vez de subirla
        console.error('guardarEnProyecto: se frenó un guardado que dejaba el proyecto vacío');
        estado = JSON.parse(JSON.stringify(cuentaBase));
        normalizarEstadoRemoto();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
        if (!estado.meses[mesActivo]) mesActivo = mesesOrdenados().slice(-1)[0];
        render(true);
        toast('Evité guardar tu proyecto vacío y volví a cargar tus datos.');
        return r;
      }
      if (r.ok) {
        permitirVaciar = false;
        avisarActividad();
        avisarApk();
        if (hayCambiosSinSubir()) guardar(); // se tocó algo mientras se guardaba
      } else if (r.conflicto) {
        toast('Hay cambios de otro dispositivo en curso. Reintento en unos segundos…');
        clearTimeout(guardarCuentaTimer);
        guardarCuentaTimer = setTimeout(guardarEnProyecto, 4000);
      } else {
        console.warn('guardarEnProyecto: no se pudo guardar', r.error);
      }
      return r;
    });
  }

  function iniciarPollProyectoCuenta() {
    if (cuentaPollTimer) clearInterval(cuentaPollTimer);
    cuentaPollTimer = setInterval(function () {
      if (!modoCuenta || !miProyectoId || guardandoCuenta) return;
      sbClient.from('proyectos').select('rev').eq('id', miProyectoId).single().then(function (res) {
        // `!==` y no `>`: si el rev retrocede (base restaurada) también hay que ponerse al día
        if (res.error || !res.data || res.data.rev === cuentaRev) return;
        var ae = document.activeElement;
        if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
        var revAlPedir = cuentaRev;
        sbClient.from('proyectos').select('data,rev').eq('id', miProyectoId).single().then(function (res2) {
          if (res2.error || !res2.data || guardandoCuenta) return;
          // Si mientras se bajaba se guardó algo (cambió el rev conocido), esta copia ya es vieja: se descarta
          if (cuentaRev !== revAlPedir) return;
          var remoto = res2.data.data;
          var sucio = hayCambiosSinSubir();
          // Con cambios locales todavía sin subir se fusiona (no se tiran); si no, se toma lo remoto tal cual
          estado = (sucio && window.MFSync) ? window.MFSync.merge(cuentaBase, estado, remoto) : remoto;
          normalizarEstadoRemoto();
          cuentaRev = res2.data.rev;
          setBaseCuenta(JSON.parse(JSON.stringify(remoto)));
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); } catch (e) {}
          if (!estado.meses[mesActivo]) mesActivo = mesesOrdenados().slice(-1)[0];
          render(true);
          toast('Actualizado ☁️');
          if (hayCambiosSinSubir()) guardar();
        });
      });
    }, 5000);
  }

  function actualizarChipUsuario(user) {
    miUsuario = user;
    var meta = user.user_metadata || {};
    var nombre = meta.full_name || meta.name || (user.email || '').split('@')[0] || 'Usuario';
    var avatarUrl = meta.avatar_url || meta.picture;
    // Mientras no sepamos el rol (bootstrapProyecto todavía no terminó, o falló),
    // mostramos un texto genérico — igual confirma que la sesión de Google está activa.
    var rolTxt = miRol === 'dueno' ? 'Dueño del proyecto'
      : miRol === 'editor' ? 'Colaborador (edición)'
      : miRol === 'lector' ? 'Colaborador (solo lectura)'
      : 'Cuenta Google';
    var elNombre = document.getElementById('userNombre'); if (elNombre) elNombre.textContent = nombre;
    var elSub = document.getElementById('userSub'); if (elSub) elSub.textContent = rolTxt;
    var avatarEl = document.getElementById('userAvatar');
    if (avatarEl) {
      if (avatarUrl) avatarEl.innerHTML = '<img src="' + escapeAttr(avatarUrl) + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">';
      else avatarEl.textContent = nombre.slice(0, 2).toUpperCase();
    }
    var salirBtn = document.getElementById('cerrarSesionBtn');
    if (salirBtn) salirBtn.style.display = '';
    var chipEl = document.getElementById('userChip');
    if (chipEl) { chipEl.classList.add('clickable'); chipEl.onclick = modalCuenta; }
  }

  // Modal de cuenta: quién sos, tu rol, invitar colaboradores (solo el dueño) y cerrar sesión.
  function modalCuenta() {
    if (!modoCuenta || !miUsuario) return;
    var meta = miUsuario.user_metadata || {};
    var nombre = meta.full_name || meta.name || (miUsuario.email || '').split('@')[0] || 'Usuario';
    var rolTxt = miRol === 'dueno' ? 'Dueño del proyecto'
      : miRol === 'editor' ? 'Colaborador (edición)'
      : miRol === 'lector' ? 'Colaborador (solo lectura)'
      : 'Cuenta Google';

    var htmlInvitar = miRol === 'dueno' ?
      '<div class="field-row">' +
        '<div class="field" style="flex:2"><label>Invitar por mail</label><input id="cuInviteMail" placeholder="mail@ejemplo.com"></div>' +
        '<div class="field" style="flex:1"><label>Permiso</label><select id="cuInviteRol">' +
          '<option value="editor">Puede editar</option>' +
          '<option value="lector">Solo lectura</option>' +
        '</select></div>' +
      '</div>' +
      '<div>' +
        '<div class="modal-actions" style="justify-content:flex-start;margin-top:-4px;flex-wrap:wrap">' +
          '<button class="btn btn-primary btn-sm" id="cuInviteBtn">✉️ Enviar invitación a ese mail</button>' +
        '</div>' +
        '<p class="sub" style="margin:10px 0 6px">O generá un link con el permiso de arriba y compartilo vos — quien lo abra elige la cuenta de Google que quiera.</p>' +
        '<div class="modal-actions" style="justify-content:flex-start;margin-top:0">' +
          '<button class="btn btn-sm" id="cuInviteLink">🔗 Generar link para WhatsApp</button>' +
        '</div>' +
        '<p class="sub" id="cuInviteMsg" style="min-height:16px;margin:6px 0 0"></p>' +
        '<div id="cuMiembros" style="margin-top:6px;font-size:13px;color:var(--text-mute)">Cargando compañeros…</div>' +
      '</div>' : '';

    abrirModal('<h3>Tu cuenta</h3>' +
      '<p class="sub"><b>' + escapeHtml(nombre) + '</b><br>' + escapeHtml(miUsuario.email || '') + '<br>' + rolTxt + '</p>' +
      '<div class="modal-actions" style="justify-content:flex-start;margin-top:0">' +
        '<button class="btn btn-sm" id="cuNotif">🔔 Activar notificaciones</button>' +
      '</div>' +
      htmlInvitar +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cerrar</button>' +
      '<button class="btn" id="cuSalir" style="color:var(--danger)">Cerrar sesión</button></div>');

    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('cuSalir').onclick = function () { cerrarModal(); cerrarSesionCuenta(); };
    document.getElementById('cuNotif').onclick = activarNotificaciones;

    if (miRol === 'dueno') {
      cargarMiembrosModal();
      var mailEl = document.getElementById('cuInviteMail');
      var rolEl = document.getElementById('cuInviteRol');
      var msg = document.getElementById('cuInviteMsg');

      function leerDatosInvitacion() {
        var mail = mailEl.value.trim().toLowerCase();
        if (!mail || mail.indexOf('@') < 0) { msg.style.color = 'var(--danger)'; msg.textContent = 'Ingresá un mail válido.'; return null; }
        return { mail: mail, rol: rolEl.value };
      }

      document.getElementById('cuInviteBtn').onclick = function () {
        var datos = leerDatosInvitacion(); if (!datos) return;
        msg.style.color = 'var(--text-mute)'; msg.textContent = 'Enviando invitación…';
        crearInvitacionMiembro(datos.mail, datos.rol, true).then(function () {
          msg.style.color = 'var(--cyan)'; msg.textContent = '¡Invitación enviada a ' + datos.mail + '!';
          mailEl.value = '';
          cargarMiembrosModal();
        }).catch(function (e) {
          msg.style.color = 'var(--danger)';
          msg.textContent = 'No se pudo invitar (' + (e && e.message ? e.message : 'error') + ')';
        });
      };

      document.getElementById('cuInviteLink').onclick = function () {
        var rol = rolEl.value;
        // Hay que abrir la pestaña YA, en el mismo click — si se abre recién
        // después de esperar la respuesta del servidor, el navegador la bloquea.
        var ventana = window.open('', '_blank');
        msg.style.color = 'var(--text-mute)'; msg.textContent = 'Generando link…';
        generarLinkInvitacion(rol).then(function (token) {
          msg.style.color = 'var(--cyan)'; msg.textContent = '¡Listo! Elegí el contacto en WhatsApp para mandarle el link.';
          var link = location.origin + location.pathname + '?invite=' + token;
          var texto = 'Te invité a ver Mis Finanzas conmigo 💜 Entrá acá y elegí con qué cuenta de Google conectarte: ' + link;
          if (ventana) ventana.location.href = 'https://wa.me/?text=' + encodeURIComponent(texto);
        }).catch(function (e) {
          if (ventana) ventana.close();
          msg.style.color = 'var(--danger)';
          msg.textContent = 'No se pudo generar el link (' + (e && e.message ? e.message : 'error') + ')';
        });
      };
    }
  }

  function crearInvitacionMiembro(mail, rol, enviarMail) {
    return sbClient.functions.invoke('invitar-colaborador', { body: { email: mail, rol: rol, enviarMail: enviarMail } }).then(function (res) {
      if (res.error) throw res.error;
      if (res.data && res.data.error) throw new Error(res.data.error);
      return res.data;
    });
  }

  // El link no requiere el mail del invitado: elige su propia cuenta de
  // Google al abrirlo, así que esto solo necesita crear el token con el
  // rol ya definido (inserción directa, sin pasar por una Edge Function).
  function generarLinkInvitacion(rol) {
    return sbClient.from('invitaciones_link').insert({
      proyecto_id: miProyectoId, rol: rol, creado_por: miUsuario.id
    }).select('token').single().then(function (res) {
      if (res.error) throw res.error;
      return res.data.token;
    });
  }

  // Link para conectar el bot de Telegram sin pegar ninguna clave a mano:
  // al abrirlo, Telegram le manda "/start CODIGO" al bot, que lo canjea y
  // vincula ese chat a este proyecto (ver nube/telegram-bot/index.ts).
  function generarLinkTelegram() {
    var codigo = crypto.randomUUID();
    return sbClient.from('bot_codigos_vinculo').insert({
      codigo: codigo, proyecto_id: miProyectoId, creado_por: miUsuario.id
    }).then(function (res) {
      if (res.error) throw res.error;
      return 'https://t.me/' + TELEGRAM_BOT_USERNAME + '?start=' + codigo;
    });
  }

  // pushManager.subscribe() pide la applicationServerKey como Uint8Array, no
  // como el string base64url que da VAPID — hay que convertirla a mano.
  function urlBase64ToUint8Array(base64) {
    var padding = '='.repeat((4 - (base64.length % 4)) % 4);
    var base64Segura = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
    var binario = atob(base64Segura);
    var salida = new Uint8Array(binario.length);
    for (var i = 0; i < binario.length; i++) salida[i] = binario.charCodeAt(i);
    return salida;
  }

  // Pide permiso de notificaciones, suscribe este navegador/celular a Web Push
  // y guarda la suscripción para que enviar-notificacion la encuentre.
  function activarNotificaciones() {
    if (!modoCuenta || !miProyectoId) { toast('Iniciá sesión primero.'); return; }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast('Este navegador no soporta notificaciones push.');
      return;
    }
    Notification.requestPermission().then(function (permiso) {
      if (permiso !== 'granted') { toast('No diste permiso para notificaciones.'); return; }
      navigator.serviceWorker.ready.then(function (reg) {
        return reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }).then(function (sub) {
        var json = sub.toJSON();
        return sbClient.from('push_subscripciones').upsert({
          proyecto_id: miProyectoId, user_id: miUsuario.id,
          endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth,
        }, { onConflict: 'endpoint' });
      }).then(function (res) {
        if (res && res.error) throw res.error;
        toast('¡Notificaciones activadas! 🔔');
      }).catch(function (e) {
        toast('No se pudo activar (' + (e && e.message ? e.message : 'error') + ')');
      });
    });
  }

  function cargarMiembrosModal() {
    if (!miProyectoId) return;
    sbClient.from('miembros').select('email,rol,estado').eq('proyecto_id', miProyectoId).order('rol').then(function (res) {
      var cont = document.getElementById('cuMiembros'); // el modal pudo haberse cerrado mientras tanto
      if (!cont || res.error) return;
      var filas = (res.data || []).filter(function (m) { return m.rol !== 'dueno'; });
      if (!filas.length) { cont.textContent = 'Todavía no invitaste a nadie.'; return; }
      cont.innerHTML = filas.map(function (m) {
        var rolTxt2 = m.rol === 'editor' ? 'Edición' : 'Solo lectura';
        var estTxt = m.estado === 'aceptado' ? '✅ activo' : '⏳ pendiente';
        return '<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0">' +
          '<span>' + escapeHtml(m.email) + '</span><span>' + rolTxt2 + ' · ' + estTxt + '</span></div>';
      }).join('');
    });
  }

  function cerrarSesionCuenta() {
    try { localStorage.removeItem('misFinanzas_invitado'); } catch (e) {}
    sbClient.auth.signOut().then(function () { location.reload(); });
  }

  // Punto de entrada: arranca el login solo si la app corre hosteada y el
  // cliente de Supabase (cargado por CDN) está disponible.
  function iniciarAuth() {
    if (!esHosteado() || !window.supabase) return;
    capturarInviteLinkDeUrl();
    var yaEligioInvitado = false;
    try { yaEligioInvitado = localStorage.getItem('misFinanzas_invitado') === '1'; } catch (e) {}
    var tieneInviteLink = hayInviteLinkPendiente();
    if (tieneInviteLink) {
      var msgEl = document.getElementById('loginGateMsg');
      if (msgEl) msgEl.textContent = 'Te invitaron a un proyecto compartido — elegí con qué cuenta de Google querés conectarte.';
    }
    // Si ya había elegido "invitado" antes, no tapamos el dashboard de nuevo —
    // salvo que ahora venga con un link de invitación, ahí preferimos mostrarle
    // el login para que pueda unirse al proyecto compartido.
    if (!yaEligioInvitado || tieneInviteLink) mostrarLoginGate(true);
    // persistSession/autoRefreshToken ya son el default, pero los dejamos
    // explícitos: así la sesión sobrevive a cerrar y reabrir el navegador
    // (se guarda en localStorage y se refresca sola en vez de pedir login).
    sbClient = window.supabase.createClient(CUENTA_URL, CUENTA_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.localStorage }
    });

    sbClient.auth.onAuthStateChange(function (event, session) {
      if (event === 'SIGNED_IN' && session && !modoCuenta) {
        modoCuenta = true;
        if (nubePollTimer) clearInterval(nubePollTimer); // la cuenta de Google manda, no la nube manual vieja
        try { localStorage.removeItem('misFinanzas_invitado'); } catch (e) {}
        mostrarLoginGate(false);
        mostrarBotonVincular(false);
        actualizarChipUsuario(session.user);
        bootstrapProyecto(session.user);
      } else if (event === 'SIGNED_OUT') {
        modoCuenta = false;
        mostrarLoginGate(true);
      }
    });

    sbClient.auth.getSession().then(function (res) {
      var session = res.data && res.data.session;
      // El evento SIGNED_IN de arriba puede haber llegado primero y ya haber
      // arrancado todo esto — sin este chequeo, bootstrapProyecto se dispara
      // dos veces en simultáneo justo después del login y las dos peticiones
      // de creación de proyecto se pisan entre sí.
      if (session && !modoCuenta) {
        modoCuenta = true;
        if (nubePollTimer) clearInterval(nubePollTimer); // la cuenta de Google manda, no la nube manual vieja
        mostrarLoginGate(false);
        actualizarChipUsuario(session.user);
        bootstrapProyecto(session.user);
      } else if (session) {
        // ya se está resolviendo por el otro camino, no hacer nada
      } else if (yaEligioInvitado && !tieneInviteLink) {
        mostrarLoginGate(false);
        mostrarBotonVincular(true);
      } else {
        mostrarLoginGate(true);
      }
    });

    var loginBtn = document.getElementById('loginGoogleBtn');
    if (loginBtn) loginBtn.onclick = iniciarLoginGoogle;
    var invitadoBtn = document.getElementById('loginInvitadoBtn');
    if (invitadoBtn) invitadoBtn.onclick = entrarComoInvitado;
    var vincularBtn = document.getElementById('conectarGoogleBtn');
    if (vincularBtn) vincularBtn.onclick = iniciarLoginGoogle;
    var salirBtn = document.getElementById('cerrarSesionBtn');
    if (salirBtn) salirBtn.onclick = cerrarSesionCuenta;
  }

  // ---------- Cálculos ----------
  function mesData() { return estado.meses[mesActivo] || { ingresos: [], gastos: [] }; }
  function totalIngresos(k) {
    var m = estado.meses[k]; if (!m) return 0;
    return m.ingresos.reduce(function (s, i) { return s + (Number(i.monto) || 0); }, 0);
  }
  function totalGastos(k) {
    var m = estado.meses[k]; if (!m) return 0;
    return m.gastos.reduce(function (s, g) { return s + (Number(g.monto) || 0); }, 0);
  }
  function gastosPorCategoria(k) {
    var m = estado.meses[k]; var res = {};
    if (!m) return res;
    m.gastos.forEach(function (g) { res[g.categoria] = (res[g.categoria] || 0) + (Number(g.monto) || 0); });
    return res;
  }
  function totalCuotasDeuda() {
    return estado.deudas.reduce(function (s, d) {
      return s + (d.activa !== false ? (Number(d.cuotaMensual) || 0) : 0);
    }, 0);
  }
  function totalDeuda() {
    return estado.deudas.reduce(function (s, d) { return s + (Number(d.saldo) || 0); }, 0);
  }
  // Registro de pagos de deuda hechos en un mes: { deudaId: {cuotaActual, saldo, activa} (valores previos) }
  function pagosDelMes(k) {
    var m = estado.meses[k]; if (!m) return {};
    if (!m.deudasPagadas) m.deudasPagadas = {};
    return m.deudasPagadas;
  }
  function deudaPagadaEnMes(id, k) { return !!pagosDelMes(k)[id]; }
  // Suma de las cuotas que YA marcaste como pagadas este mes (lo que se descuenta del disponible)
  // Desde el 14/12/2026 cada pago guarda el monto de la cuota de ese momento: así un mes viejo no
  // cambia si después editás la cuota o borrás la deuda. Los pagos anteriores usan la cuota actual.
  function montoPago(id, p) {
    if (p && Number(p.monto) > 0) return Number(p.monto);
    var d = estado.deudas.find(function (x) { return x.id === id; });
    return d ? Number(d.cuotaMensual) || 0 : 0;
  }
  function cuotasPagadas(k) {
    var pagos = pagosDelMes(k), total = 0;
    Object.keys(pagos).forEach(function (id) { total += montoPago(id, pagos[id]); });
    return total;
  }
  function balanceMes(k) {
    return totalIngresos(k) - totalGastos(k) - cuotasPagadas(k);
  }
  // ---- Ahorro aparte, cuotas que faltan y pronóstico (mejoras del 14/12/2026) ----
  // Lo cargado en "Ahorro e Inversión" es plata apartada: no está disponible, pero tampoco es consumo.
  function totalAhorro(k) { return gastosPorCategoria(k)['ahorro'] || 0; }
  function totalConsumo(k) { return totalGastos(k) - totalAhorro(k); }
  // Cuotas activas que todavía no se marcaron pagadas en el mes k. En un mes ya cerrado no se cuentan:
  // esa plata no se va a pagar "en ese mes".
  function cuotasPendientesMes(k) {
    if (k < mesActualKey()) return { total: 0, cant: 0, items: [] };
    var pagos = pagosDelMes(k), total = 0, cant = 0, items = [];
    estado.deudas.forEach(function (d) {
      if (d.activa !== false && !pagos[d.id] && (Number(d.cuotaMensual) || 0) > 0) {
        total += Number(d.cuotaMensual) || 0; cant++;
        items.push({ nombre: d.nombre || 'Cuota', monto: Number(d.cuotaMensual) || 0 });
      }
    });
    return { total: total, cant: cant, items: items };
  }
  // Gastos fijos (alquiler, luz, filas con monto sin compras) que todavía no se marcaron "Pagado" en el mes k.
  // Igual que con las cuotas, en un mes ya cerrado no se cuentan: ahí todo se toma como hecho.
  function fijosPendientesMes(k) {
    var vacio = { total: 0, cant: 0, ahorro: 0, items: [] };
    var m = estado.meses[k];
    if (k < mesActualKey() || !m) return vacio;
    var cpf = comprasPorFila(m), total = 0, cant = 0, ahorro = 0, items = [];
    (m.gastos || []).forEach(function (g) {
      if (!esGastoFijo(g, cpf[g.id]) || g.pagado) return;
      var monto = Number(g.monto) || 0;
      total += monto; cant++;
      if (g.categoria === 'ahorro') ahorro += monto;
      items.push({ nombre: g.nombre || getCatNombre(g.categoria), monto: monto });
    });
    return { total: total, cant: cant, ahorro: ahorro, items: items };
  }
  // La plata que tenés hoy: lo que entró menos lo que ya gastaste y ya pagaste.
  // Las cuotas y los gastos fijos que todavía no pagaste NO se restan (eso lo muestra "Pagando todo").
  function plataActualMes(k) { return balanceMes(k) + fijosPendientesMes(k).total; }
  // Lo que queda si pagás todo lo del mes: ingresos - gastos (fijos incluidos, pagados o no) - cuotas pagadas - cuotas que faltan
  function balanceReal(k) { return balanceMes(k) - cuotasPendientesMes(k).total; }
  // Compras del día a día (movimientos) sin lo que fue a ahorro
  function movsConsumo(k) {
    var m = estado.meses[k];
    return ((m && m.movimientos) || []).filter(function (mv) { return mv.categoria !== 'ahorro'; });
  }
  function diasDelMes(k) { var p = k.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  // Ritmo de gasto variable y cómo terminaría el mes si sigue igual (solo para el mes en curso)
  function pronosticoMes(k) {
    if (k !== mesActualKey()) return null;
    var hoy = new Date().getDate(), diasMes = diasDelMes(k);
    var variable = movsConsumo(k).reduce(function (s, mv) { return s + (Number(mv.monto) || 0); }, 0);
    var ritmo = variable / Math.max(1, hoy);
    var restantes = Math.max(0, diasMes - hoy);
    var proy = ritmo * restantes;
    return { ritmo: ritmo, restantes: restantes, proyeccion: proy, finMes: balanceReal(k) - proy, variable: variable };
  }

  // ============================================================
  //  RENDER
  // ============================================================
  function render(animate) {
    if (animate === undefined) animate = true;
    document.getElementById('monthLabel').textContent = mesKeyLabel(mesActivo);
    actualizarSubtitulo();
    var hoyBtn = document.getElementById('hoyBtn');
    if (hoyBtn) hoyBtn.style.display = (mesActivo === mesActualKey()) ? 'none' : '';
    renderKPIs(animate);
    renderDonut(animate);
    renderEvolucion(animate);
    renderInicioPC();
    renderGastos();
    renderIngresos();
    renderDeudas();
    renderFuncionesNuevas();
    if (vistaActual === 'historial') renderHistorial();
    else if (vistaActual === 'analiticas') renderAnaliticas();
  }

  // Marca qué pestaña de la barra de abajo está activa (en Ajustes no hay ninguna)
  function marcarNavActivo(pagina) {
    document.querySelectorAll('.nav a').forEach(function (a) {
      var on = a.getAttribute('data-page') === pagina;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // Cambia entre las páginas completas de la app (no apiladas: solo una visible a la vez)
  var PAGINAS = ['resumen', 'gastos', 'deudas', 'historial', 'analiticas', 'ajustes'];
  var TITULOS_PAGINA = { resumen: 'Mis Finanzas', gastos: 'Gastos', deudas: 'Deudas', historial: 'Historial', analiticas: 'Análisis', ajustes: 'Ajustes' };
  var paginaAntesDeAjustes = 'resumen';
  // Subtítulo del encabezado: el mes que se está mirando (Historial y Ajustes no filtran por mes)
  function actualizarSubtitulo() {
    var sinMes = (vistaActual === 'historial' || vistaActual === 'ajustes');
    var sub = document.getElementById('pageSub');
    if (sub) sub.textContent = sinMes ? '' : mesKeyLabel(mesActivo);
    // Encabezado grande de PC: en Inicio "Resumen de <mes>" con la fecha de hoy; en el resto, el nombre de la página
    var ps = document.getElementById('pheadSub'), pt = document.getElementById('pheadTitle');
    if (!ps || !pt) return;
    var mesNom = MESES_NOMBRE[parseInt(mesActivo.split('-')[1], 10) - 1].toLowerCase();
    if (vistaActual === 'resumen') {
      var hoy = new Date();
      ps.textContent = 'Actualizado hoy, ' + hoy.getDate() + ' de ' + MESES_NOMBRE[hoy.getMonth()].toLowerCase();
      pt.textContent = 'Resumen de ' + mesNom;
    } else {
      ps.textContent = sinMes ? '' : mesKeyLabel(mesActivo);
      pt.textContent = TITULOS_PAGINA[vistaActual] === 'Mis Finanzas' ? 'Inicio' : (TITULOS_PAGINA[vistaActual] || '');
    }
  }
  // ---- Volver a donde estabas: al reabrir la app (o si Android la cerró en segundo plano) vuelve a la
  // misma página y a la misma altura, si pasaron menos de 12 horas. Se guarda solo en este dispositivo.
  var LUGAR_KEY = 'misFinanzas_lugar', LUGAR_VIGENCIA_MS = 12 * 3600 * 1000, lugarTimer = null;
  function guardarLugar() {
    try {
      localStorage.setItem(LUGAR_KEY, JSON.stringify({ p: vistaActual, y: Math.round(window.scrollY || 0), t: Date.now() }));
    } catch (e) {}
  }
  function guardarLugarPronto() { clearTimeout(lugarTimer); lugarTimer = setTimeout(guardarLugar, 400); }
  function restaurarLugar() {
    var l = null;
    try { l = JSON.parse(localStorage.getItem(LUGAR_KEY) || 'null'); } catch (e) {}
    if (!l || typeof l.t !== 'number' || Date.now() - l.t > LUGAR_VIGENCIA_MS) return;
    if (PAGINAS.indexOf(l.p) === -1) return;
    if (l.p !== vistaActual) mostrarPagina(l.p);
    var y = Number(l.y) || 0;
    if (y > 0) {
      // dos intentos: uno apenas se dibuja y otro cuando terminan de llegar los datos de la cuenta
      requestAnimationFrame(function () { window.scrollTo(0, y); });
      setTimeout(function () { if ((window.scrollY || 0) < 4) window.scrollTo(0, y); }, 900);
    }
  }
  function escucharLugar() {
    window.addEventListener('scroll', guardarLugarPronto, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') guardarLugar(); });
    window.addEventListener('pagehide', guardarLugar);
  }

  function mostrarPagina(nombre) {
    if (nombre !== 'ajustes') paginaAntesDeAjustes = nombre;
    vistaActual = nombre;
    var tit = document.getElementById('pageTitle'); if (tit) tit.textContent = TITULOS_PAGINA[nombre] || '';
    var hd = document.getElementById('hdr'); if (hd) hd.classList.toggle('inicio', nombre === 'resumen');
    document.body.setAttribute('data-pagina', nombre);
    actualizarSubtitulo();
    // El selector de mes aplica a todo menos Historial (tiene su propio filtro) y Ajustes
    var mnav = document.getElementById('mnav'); if (mnav) mnav.style.display = (nombre === 'historial' || nombre === 'ajustes') ? 'none' : '';
    marcarNavActivo(nombre === 'ajustes' ? null : nombre);
    var ajBtn = document.getElementById('ajustesBtn'); if (ajBtn) ajBtn.setAttribute('aria-pressed', nombre === 'ajustes' ? 'true' : 'false');
    window.scrollTo(0, 0);
    PAGINAS.forEach(function (n) {
      var el = document.getElementById('vista' + n.charAt(0).toUpperCase() + n.slice(1));
      if (!el) return;
      var esNueva = n === nombre;
      el.classList.toggle('view-hidden', !esNueva);
      if (esNueva) {
        // reinicia la animación de entrada aunque ya tuviera la clase de una vez anterior
        el.classList.remove('page-entrando');
        void el.offsetWidth;
        el.classList.add('page-entrando');
      }
    });
    if (nombre === 'deudas') layoutWallet(true);
    if (nombre === 'historial') renderHistorial();
    else if (nombre === 'analiticas') renderAnaliticas();
    else if (nombre === 'ajustes') { renderAjustes(); renderAtajos(); }
    guardarLugar();
  }

  // Solo recalcula números y gráficos (sin re-dibujar listas: no pierde el foco al tipear)
  function actualizarCalculos() {
    renderKPIs(false);
    renderDonut(false);
    renderEvolucion(false);
    renderInicioPC();
    document.getElementById('gastosTotal').textContent = fmt(totalGastos(mesActivo));
    document.getElementById('ingresosTotal').textContent = fmt(totalIngresos(mesActivo));
    // totales y barra por categoría
    var porCat = gastosPorCategoria(mesActivo);
    var totalMes = totalGastos(mesActivo);
    document.querySelectorAll('.cat-group').forEach(function (el) {
      var cid = el.getAttribute('data-cat');
      var t = el.querySelector('.cat-total');
      if (t) t.textContent = fmt(porCat[cid] || 0);
      actualizarBarraCategoria(el, cid, porCat[cid] || 0, totalMes);
    });
  }

  function renderKPIs(animate) {
    updateKPIs(animate);
  }

  // Resumen del mes (hero de Inicio), totales de Gastos y totales de Deudas.
  // Mismos números de siempre; solo cambia dónde y cómo se muestran.
  // "Hoy" (plata que tenés) o "Pagando todo" (simulación). Arranca siempre en "Hoy" y no se guarda.
  var heroSimular = false;
  function updateKPIs(animate) {
    var ing = totalIngresos(mesActivo);
    var gas = totalGastos(mesActivo);
    var pagadas = cuotasPagadas(mesActivo);   // cuotas que YA marcaste pagadas este mes
    var cuotasTotales = totalCuotasDeuda();    // obligación mensual total (informativo)
    var faltan = cuotasPendientesMes(mesActivo); // cuotas que todavía hay que pagar este mes
    var fijosF = fijosPendientesMes(mesActivo);  // gastos fijos sin marcar "Pagado"
    var ahorro = totalAhorro(mesActivo), consumo = gas - ahorro;
    var pendiente = faltan.total + fijosF.total;
    if (pendiente <= 0) heroSimular = false;
    var sim = heroSimular;
    // Hoy: solo lo que ya salió. Pagando todo: también las cuotas y los fijos que faltan.
    var ahorroHecho = ahorro - fijosF.ahorro, consumoHecho = consumo - (fijosF.total - fijosF.ahorro);
    var bal = sim ? (ing - gas - pagadas - faltan.total) : (ing - (gas - fijosF.total) - pagadas);
    var pct = ing > 0 ? Math.round(((ing - bal) / ing) * 100) : 0;

    // Gastos: totales del mes
    var gIng = document.getElementById('gIngTotal'); if (gIng) gIng.textContent = fmt(ing);
    var gGas = document.getElementById('gGasTotal'); if (gGas) gGas.textContent = fmt(gas);
    // Deudas: total adeudado y cuota mensual
    var dTot = document.getElementById('deudaTotalVal'); if (dTot) dTot.textContent = fmt(totalDeuda());
    var dMes = document.getElementById('deudaMesVal'); if (dMes) dMes.textContent = fmt(cuotasTotales);

    // Selector Hoy / Pagando todo (solo si hay algo sin pagar en el mes)
    var simTg = document.getElementById('heroSimToggle');
    if (simTg) {
      simTg.hidden = pendiente <= 0;
      simTg.querySelectorAll('[data-sim]').forEach(function (b) {
        var on = (b.getAttribute('data-sim') === '1') === sim;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    // Hero: la plata que tenés (o la que te quedaría pagando todo)
    var pos = bal >= 0;
    document.getElementById('heroBalLabel').textContent = sim
      ? (pos ? 'Si pagás todo lo del mes, te quedan' : 'Si pagás todo lo del mes, te faltan')
      : (pos ? 'Tu plata hoy' : 'Gastaste más de lo que entró');
    var heroVal = document.getElementById('heroBalVal');
    heroVal.style.color = pos ? '' : 'var(--badt)';
    // en déficit mostramos el signo menos: -$ 37.907
    var fmtSigno = function (v) { return (pos ? '' : '-') + fmt(v); };
    if (saldoOculto) {
      heroVal.dataset.raw = Math.round(Math.abs(bal));
      heroVal.textContent = (pos ? '' : '-') + '$ ••••••';
    } else {
      countUp(heroVal, Math.abs(bal), animate, fmtSigno);
    }
    var heroEyeIcon = document.getElementById('heroEyeIcon');
    if (heroEyeIcon) heroEyeIcon.innerHTML = ico(saldoOculto ? 'eyeOff' : 'eye', 24);
    var eyeBtn = document.getElementById('heroEyeBtn');
    eyeBtn.title = saldoOculto ? 'Mostrar saldo' : 'Ocultar saldo';
    eyeBtn.setAttribute('aria-label', eyeBtn.title);
    // Barra de avance: cuánto de los ingresos ya se fue (o se iría pagando todo)
    var fill = document.getElementById('heroBarFill');
    if (fill) {
      fill.style.width = Math.min(100, pct) + '%';
      fill.style.background = pct > 100 ? 'var(--bad)' : (pct >= 75 ? 'var(--warn)' : 'var(--accent)');
    }
    var salidas = sim ? (consumo + pagadas + faltan.total) : (consumoHecho + pagadas);
    var hIng = document.getElementById('heroIng'); if (hIng) hIng.textContent = saldoOculto ? '$ ••••••' : fmt(ing);
    var hGas = document.getElementById('heroGas'); if (hGas) hGas.textContent = saldoOculto ? '$ ••••••' : fmt(salidas);
    var hGasLab = document.getElementById('heroGasLab');
    if (hGasLab) hGasLab.textContent = sim ? 'Gastos y cuotas, todo pago' : (pagadas > 0 ? 'Gastos y cuotas pagadas' : 'Gastos');
    document.getElementById('heroBalDelta').innerHTML = ing > 0
      ? '<span>' + (sim ? 'Pagando todo usarías el ' + pct + '% de lo que ingresó' : 'Ya usaste el ' + pct + '% de lo que ingresó') + '</span><span></span>'
      : '<span>Todavía no cargaste ingresos este mes</span><span></span>';
    var desg = document.getElementById('heroDesglose');
    if (desg) {
      var partesD = [];
      if (sim) {
        partesD.push(fmt(consumo) + ' en gastos');
        if (pagadas + faltan.total > 0) partesD.push(fmt(pagadas + faltan.total) + ' en cuotas');
        if (ahorro > 0) partesD.push(fmt(ahorro) + ' apartados en ahorro');
      } else {
        partesD.push(fmt(consumoHecho) + ' en gastos');
        if (pagadas > 0) partesD.push(fmt(pagadas) + ' en cuotas pagadas');
        if (ahorroHecho > 0) partesD.push(fmt(ahorroHecho) + ' apartados en ahorro');
        if (pendiente > 0) {
          var que = [];
          if (faltan.cant) que.push(faltan.cant + (faltan.cant === 1 ? ' cuota' : ' cuotas'));
          if (fijosF.cant) que.push(fijosF.cant + (fijosF.cant === 1 ? ' gasto fijo' : ' gastos fijos'));
          partesD.push('falta pagar ' + fmt(pendiente) + ' (' + que.join(' y ') + ')');
        }
      }
      desg.textContent = saldoOculto ? '' : partesD.join(' · ');
    }
    // Lista de lo que se simula pagar
    var simBox = document.getElementById('heroSim');
    if (simBox) {
      if (!sim || saldoOculto) { simBox.hidden = true; simBox.innerHTML = ''; }
      else {
        var hs = '<div class="hero-sim-row tot ini"><span class="grow">Tu plata hoy</span><b>' + fmt(ing - (gas - fijosF.total) - pagadas) + '</b></div>' +
          '<div class="hero-sim-tit">Lo que falta pagar este mes</div>';
        faltan.items.concat(fijosF.items).forEach(function (it, i) {
          var tipo = i < faltan.items.length ? 'Cuota' : 'Gasto fijo';
          hs += '<div class="hero-sim-row"><span class="grow">' + escapeHtml(it.nombre) + ' <small>' + tipo + '</small></span><b>− ' + fmt(it.monto) + '</b></div>';
        });
        hs += '<div class="hero-sim-row tot fin"><span class="grow">' + (pos ? 'Te quedan' : 'Te faltan') + '</span><b' + (pos ? '' : ' style="color:var(--badt)"') + '>' + fmt(Math.abs(bal)) + '</b></div>';
        simBox.innerHTML = hs;
        simBox.hidden = false;
      }
    }
    var pron = document.getElementById('heroPronostico');
    if (pron) {
      var pr = pronosticoMes(mesActivo);
      if (!pr || saldoOculto || pr.variable <= 0 || pr.restantes <= 0) { pron.innerHTML = ''; pron.hidden = true; }
      else {
        var bien = pr.finMes >= 0;
        pron.hidden = false;
        pron.innerHTML = 'Vas ' + fmt(pr.ritmo) + ' por día en el día a día. A este ritmo terminás el mes ' +
          (bien ? 'con <b style="color:var(--okt)">' + fmt(pr.finMes) + '</b>' : '<b style="color:var(--badt)">' + fmt(-pr.finMes) + ' abajo</b>') + '.';
      }
    }
  }

  // Anima un número de su valor anterior al nuevo (efecto "contador")
  function countUp(el, to, animate, fmtFn) {
    fmtFn = fmtFn || fmt;
    to = Math.round(Number(to) || 0);
    var from = parseFloat(el.dataset.raw || '0');
    el.dataset.raw = to;
    if (!animate || from === to) { el.textContent = fmtFn(to); return; }
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    var dur = 600, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtFn(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmtFn(to);
    }
    requestAnimationFrame(step);
  }

  // ---- Donut de gastos por categoría ----
  function renderDonut(animate) {
    var porCat = gastosPorCategoria(mesActivo);
    var data = CATEGORIAS.map(function (c) { return { c: c, v: porCat[c.id] || 0 }; })
      .filter(function (d) { return d.v > 0; })
      .sort(function (a, b) { return b.v - a.v; });
    var total = data.reduce(function (s, d) { return s + d.v; }, 0);
    document.getElementById('donutTotal').textContent = fmt(total);

    var body = document.getElementById('donutBody');
    if (total === 0) {
      body.innerHTML = '<p class="empty-hint">Todavía no cargaste gastos este mes. Agregalos desde el botón “+”.</p>';
      return;
    }

    var R = 52, C = 2 * Math.PI * R, off = 0, GAP = 3;
    var segs = '';
    data.forEach(function (d) {
      var frac = d.v / total;
      var len = Math.max(0.1, frac * C - (data.length > 1 ? GAP : 0));
      segs += '<circle cx="60" cy="60" r="' + R + '" style="stroke:' + d.c.color + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) +
        '" stroke-dashoffset="' + (-off).toFixed(2) + '"></circle>';
      off += frac * C;
    });
    var svg = '<div class="donut-box"><svg viewBox="0 0 120 120" width="140" height="140" role="img" aria-label="Gastos por categoría: ' + escapeAttr(fmt(total)) + ' en total">' +
      '<circle cx="60" cy="60" r="52" fill="none" style="stroke:var(--track)" stroke-width="14"/>' +
      '<g transform="rotate(-90 60 60)" fill="none" stroke-width="14">' + segs + '</g></svg>' +
      '<div class="donut-center"><b>' + (saldoOculto ? '$ ••••' : fmtCorto(total)) + '</b><span class="rs">gastado</span></div></div>';

    // Mosaicos: una tarjeta de vidrio por categoría (nombre, monto, barra y % del gasto total)
    var tiles = '<div class="cat-tiles">';
    data.forEach(function (d, i) {
      var pct = Math.round((d.v / total) * 100);
      var pctTxt = (pct === 0 && d.v > 0 ? '<1' : pct) + '%';
      tiles += '<div class="ctile" style="animation-delay:' + (0.15 + i * 0.05).toFixed(2) + 's">' +
        '<div class="cn">' + escapeHtml(getCatNombre(d.c.id)) + '</div>' +
        '<div class="ca">' + (saldoOculto ? '$ ••••' : fmt(d.v)) + '</div>' +
        '<div class="cb"><i style="width:' + Math.max(3, pct) + '%;background:' + d.c.color + '"></i></div>' +
        '<div class="cp" style="color:' + d.c.color + '">' + pctTxt + '</div></div>';
    });
    tiles += '</div>';

    body.innerHTML = '<div class="donut-wrap' + (animate ? ' donut-in' : '') + '">' + svg + tiles + '</div>';
  }

  // ---- Inicio en PC: últimos movimientos, presupuestos, ingresos y gastos por mes, deudas ----
  function renderInicioPC() {
    if (!document.getElementById('ultMovDesk')) return;
    var oculto = function (txt) { return saldoOculto ? '$ ••••' : txt; };

    // Subtítulo del gráfico de evolución
    var mesNom = MESES_NOMBRE[parseInt(mesActivo.split('-')[1], 10) - 1].toLowerCase();
    var subs = { diario: 'Gasto diario · ' + mesNom, semanal: 'Gasto por semana · ' + mesNom, mensual: 'Ingresos y gastos por mes', anual: 'Ingresos y gastos por año' };
    var es = document.getElementById('evoSubDesk'); if (es) es.textContent = subs[evoModo] || '';

    // Movimientos: los 4 últimos o, si elegiste un día en el calendario, los de ese día
    var todosMovs = todosLosMovimientos();
    var movs = calSel ? todosMovs.filter(function (r) { return r.mv.fecha === calSel; }).slice(0, 8) : todosMovs.slice(0, 4), hm = '';
    var tit = document.getElementById('ultMovTitulo'); if (tit) tit.textContent = calSel ? 'Movimientos del ' + fechaCortaApp(calSel) : 'Últimos movimientos';
    if (!movs.length) hm = '<p class="empty-hint">' + (calSel ? 'Sin movimientos ese día.' : 'Todavía no hay movimientos cargados.') + '</p>';
    movs.forEach(function (r, i) {
      var mv = r.mv, desc = mv.nota || mv.fila || 'Compra';
      hm += (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:10px 0">' + tileCat(mv.categoria) +
        '<div class="grow"><div class="rt">' + escapeHtml(desc) + '</div><div class="rs">' + etiquetaDia(mv.fecha) + ' · ' + escapeHtml(getCatNombre(mv.categoria)) + '</div></div>' +
        '<div class="amt txt-bad">− ' + oculto(fmt(mv.monto)) + '</div></div>';
    });
    document.getElementById('ultMovDesk').innerHTML = hm;

    // Presupuesto por categoría (las 4 más cerca del tope)
    var porCat = gastosPorCategoria(mesActivo), pres = estado.presupuestos || {}, filas = [];
    CATEGORIAS.forEach(function (c) {
      var tope = Number(pres[c.id]) || 0; if (tope <= 0) return;
      var g = porCat[c.id] || 0; filas.push({ c: c, g: g, tope: tope, est: estadoPresupuesto(g, tope) });
    });
    filas.sort(function (a, b) { return b.est.ratio - a.est.ratio; });
    var hp = '';
    if (!filas.length) hp = '<p class="empty-hint">Todavía no definiste presupuestos. Elegí un tope mensual por categoría y acá ves cómo vas.</p>';
    filas.slice(0, 4).forEach(function (f) {
      var pasado = f.g > f.tope;
      hp += '<div class="pd-row"><div class="pd-top"><span class="pd-n">' + escapeHtml(getCatNombre(f.c.id)) + '</span>' +
        (pasado ? '<span class="txt-bad pd-v">Te pasaste ' + oculto(fmt(f.g - f.tope)) + '</span>'
                : '<span class="rs pd-v">' + oculto(fmt(f.g)) + ' de ' + oculto(fmt(f.tope)) + '</span>') + '</div>' +
        '<div class="bar"><i style="width:' + Math.min(100, Math.round(f.est.ratio * 100)) + '%;background:' + f.est.color + '"></i></div></div>';
    });
    document.getElementById('presDeskBody').innerHTML = hp;

    // Ingresos y gastos por mes (últimos 6 meses con datos)
    var ms = mesesOrdenados().slice(-6), hb = '';
    if (!ms.length) hb = '<p class="empty-hint">Todavía no hay meses cargados.</p>';
    else {
      var datos = ms.map(function (k) { return { k: k, ing: totalIngresos(k), gas: totalGastos(k) + cuotasPagadas(k) }; });
      var mx = Math.max.apply(null, datos.map(function (d) { return Math.max(d.ing, d.gas); })) || 1;
      var paso = 318 / datos.length, rects = '';
      datos.forEach(function (d, i) {
        var x = i * paso + (paso - 36) / 2, hi = Math.max(2, d.ing / mx * 80), hg = Math.max(2, d.gas / mx * 80);
        rects += '<rect x="' + x.toFixed(1) + '" y="' + (96 - hi).toFixed(1) + '" width="16" height="' + hi.toFixed(1) + '" rx="5" fill="var(--okt)"><title>' + escapeAttr(mesKeyLabel(d.k) + ' · Ingresos ' + fmt(d.ing)) + '</title></rect>' +
          '<rect x="' + (x + 20).toFixed(1) + '" y="' + (96 - hg).toFixed(1) + '" width="16" height="' + hg.toFixed(1) + '" rx="5" fill="var(--bad)"><title>' + escapeAttr(mesKeyLabel(d.k) + ' · Gastos ' + fmt(d.gas)) + '</title></rect>';
      });
      hb = '<svg viewBox="0 0 318 96" width="100%" height="140" preserveAspectRatio="none" role="img" aria-label="Ingresos y gastos de los últimos meses">' + rects + '</svg>' +
        '<div class="rs ig-labels">' + datos.map(function (d) { return '<span>' + mesCorto(d.k) + '</span>'; }).join('') + '</div>';
    }
    document.getElementById('ingGasBody').innerHTML = hb;

    // Deudas
    var act = (estado.deudas || []).filter(function (d) { return d.activa !== false; });
    var hd = '';
    if (!act.length) hd = '<p class="empty-hint">No tenés deudas cargadas.</p>';
    else {
      hd = '<div class="dd-tot"><div><div class="rs">Total que debés</div><div class="dd-big txt-bad">' + oculto(fmt(totalDeuda())) + '</div></div>' +
        '<div class="tr"><div class="rs">Este mes pagás</div><div class="amt" style="font-size:18px">' + oculto(fmt(totalCuotasDeuda())) + '</div></div></div>';
      act.slice(0, 3).forEach(function (d) {
        var p = d.cuotaActual && d.cuotaTotal ? Math.min(100, Math.round(d.cuotaActual / d.cuotaTotal * 100)) : 0;
        hd += '<div class="pd-row"><div class="pd-top"><span class="pd-n">' + escapeHtml(d.nombre) + (d.cuotaActual && d.cuotaTotal ? ' · cuota ' + d.cuotaActual + ' de ' + d.cuotaTotal : '') + '</span>' +
          (p ? '<span class="rs pd-v">' + p + '%</span>' : '') + '</div><div class="bar"><i style="width:' + p + '%;background:linear-gradient(90deg,var(--okt),var(--accent))"></i></div></div>';
      });
    }
    document.getElementById('deudasDeskBody').innerHTML = hd;
    renderMiniCal();
    renderKpisPC();
  }

  // ---- Mini calendario (PC): una semana a la vez; tocar un día filtra los movimientos de ese día ----
  var calSel = null;     // día elegido (YYYY-MM-DD) o null
  var calLunes = null;   // lunes de la semana que se muestra
  function isoDeFecha(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function lunesDe(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  function renderMiniCal() {
    var el = document.getElementById('miniCal'); if (!el) return;
    if (!calLunes) calLunes = lunesDe(new Date());
    var porDia = {};
    todosLosMovimientos().forEach(function (r) { var f = r.mv.fecha; if (!porDia[f]) porDia[f] = { n: 0, t: 0 }; porDia[f].n++; porDia[f].t += Number(r.mv.monto) || 0; });
    var hoy = isoHoyApp(), nombres = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    var medio = new Date(calLunes.getFullYear(), calLunes.getMonth(), calLunes.getDate() + 3);
    var celdas = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(calLunes.getFullYear(), calLunes.getMonth(), calLunes.getDate() + i), iso = isoDeFecha(d);
      celdas += '<button type="button" class="mcal-dia' + (iso === hoy ? ' hoy' : '') + (iso === calSel ? ' sel' : '') + (porDia[iso] ? ' tiene' : '') + '" data-iso="' + iso + '" aria-pressed="' + (iso === calSel) + '">' +
        '<span class="mcal-dn">' + nombres[i] + '</span><span class="mcal-n">' + d.getDate() + '</span></button>';
    }
    var res = calSel && porDia[calSel] ? porDia[calSel].n + (porDia[calSel].n === 1 ? ' movimiento' : ' movimientos') + ' · ' + (saldoOculto ? '$ ••••' : fmt(porDia[calSel].t))
      : (calSel ? 'Sin movimientos ese día' : 'Tocá un día para ver sus movimientos');
    el.innerHTML = '<div class="card-head"><div class="h2">' + MESES_NOMBRE[medio.getMonth()] + ' ' + medio.getFullYear() + '</div>' +
      '<div class="mcal-nav"><button type="button" class="mb" id="calPrev" aria-label="Semana anterior">' + ico('chevL', 18) + '</button>' +
      '<button type="button" class="mb hoy" id="calHoy">Hoy</button>' +
      '<button type="button" class="mb" id="calNext" aria-label="Semana siguiente">' + ico('chevR', 18) + '</button></div></div>' +
      '<div class="mcal-sem">' + celdas + '</div><div class="rs mcal-res">' + res + '</div>';
  }

  // ---- Métricas nuevas de Inicio (PC) ----
  // Columnas de puntos: cada columna es una categoría/comercio y tiene tantos puntos como pesa
  function matrizPuntos(items) {
    if (!items.length) return '<p class="empty-hint">Todavía no hay datos este mes.</p>';
    var cols = items.map(function (it) {
      var n = Math.max(3, Math.round(it.pct / 2.2)), pts = '';
      for (var i = 0; i < n; i++) pts += '<i></i>';
      return '<div class="dotcol"><div class="dotpct" style="color:' + it.color + '">' + it.pct + '%</div><div class="dotgrid" style="--dc:' + it.color + '">' + pts + '</div></div>';
    }).join('');
    var leyenda = items.map(function (it) { return '<span><i style="background:' + it.color + '"></i>' + escapeHtml(it.nombre) + '</span>'; }).join('');
    return '<div class="dotm">' + cols + '</div><div class="dot-ley rs">' + leyenda + '</div>';
  }
  function renderKpisPC() {
    if (!document.getElementById('kpiGastoBody')) return;
    var oc = function (txt) { return saldoOculto ? '$ ••••' : txt; };
    var sd = serieDiariaDelMes(), ing = totalIngresos(mesActivo);
    var gasMes = totalConsumo(mesActivo) + cuotasPagadas(mesActivo);

    // 1) Gasto del mes: una rayita por día; el día más alto en rojo
    var maxDia = 0; for (var d = 1; d <= sd.diasEnMes; d++) if (sd.totalesPorDia[d] > maxDia) maxDia = sd.totalesPorDia[d];
    var ticks = '';
    for (d = 1; d <= sd.diasEnMes; d++) {
      var v = sd.totalesPorDia[d], alto = maxDia > 0 ? Math.max(4, Math.round(v / maxDia * 100)) : 4;
      ticks += '<i' + (v > 0 && d === sd.diaPico ? ' class="pk"' : '') + ' style="height:' + alto + '%;' + (v > 0 ? '' : 'opacity:.25') + '" title="' + escapeAttr(d + ' · ' + fmt(v)) + '"></i>';
    }
    var movTotal = sd.totalesPorDia.reduce(function (s, x) { return s + x; }, 0);
    var picoTxt = maxDia > 0 && movTotal > 0 ? 'Pico el día ' + sd.diaPico + ' · ' + Math.round(maxDia / movTotal * 100) + '% de lo cargado' : 'Todavía no hay gastos con fecha este mes';
    document.getElementById('kpiGastoBody').innerHTML =
      '<div class="kpi-big">' + oc(fmt(gasMes)) + '<small>' + (ing > 0 ? 'de ' + oc(fmt(ing)) + ' que ingresó' : 'sin ingresos cargados') + '</small></div>' +
      '<div class="tick-chart">' + ticks + '</div>' +
      '<div class="tick-labels"><span>1</span><span>8</span><span>15</span><span>22</span><span>' + sd.diasEnMes + '</span></div><div class="kpi-sub">' + picoTxt + '</div>';

    // 2) Actividad: movimientos por día de la semana
    var porSemana = [0, 0, 0, 0, 0, 0, 0], diasSem = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], nomSem = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
    var pm = mesActivo.split('-');
    sd.movs.forEach(function (mv) {
      var dd = parseInt(mv.fecha.split('-')[2], 10);
      if (dd >= 1 && dd <= sd.diasEnMes) porSemana[(new Date(+pm[0], +pm[1] - 1, dd).getDay() + 6) % 7]++;
    });
    var maxS = Math.max.apply(null, porSemana), iMax = porSemana.indexOf(maxS);
    document.getElementById('kpiActividadBody').innerHTML =
      '<div class="kpi-big">' + sd.movs.length + '<small>' + (sd.movs.length === 1 ? 'movimiento' : 'movimientos') + '</small></div>' +
      '<div class="tick-chart wd">' + porSemana.map(function (n, i) {
        return '<i' + (maxS > 0 && i === iMax ? ' class="pk"' : '') + ' style="height:' + (maxS > 0 ? Math.max(4, Math.round(n / maxS * 100)) : 4) + '%;' + (n ? '' : 'opacity:.25') + '" title="' + nomSem[i] + ': ' + n + '"></i>';
      }).join('') + '</div>' +
      '<div class="tick-labels wd">' + diasSem.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="kpi-sub">' + (maxS > 0 ? 'Más movimiento los ' + nomSem[iMax] + ' (' + maxS + ')' : 'Sin movimientos este mes') + '</div>';

    // 3) Desglose por categoría: columnas de puntos de las 4 que más pesan
    var porCat = gastosPorCategoria(mesActivo), totCat = 0;
    var cats = CATEGORIAS.map(function (c) { return { c: c, v: porCat[c.id] || 0 }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    cats.forEach(function (x) { totCat += x.v; });
    var itemsCat = cats.slice(0, 4).map(function (x) { return { nombre: getCatNombre(x.c.id), pct: Math.round(x.v / totCat * 100), color: x.c.color }; });
    document.getElementById('kpiCategoriasBody').innerHTML =
      '<div class="kpi-big kpi-txt">' + (cats.length ? escapeHtml(getCatNombre(cats[0].c.id)) : 'Sin gastos') + '<small>' + (cats.length ? 'es lo que más pesa · ' + cats.length + (cats.length === 1 ? ' categoría' : ' categorías') : '') + '</small></div>' + matrizPuntos(itemsCat);

    // 4) Presupuesto total: regla vertical con una marca en lo gastado
    var pres = estado.presupuestos || {}, tope = 0, gastado = 0;
    CATEGORIAS.forEach(function (c) { var t = Number(pres[c.id]) || 0; if (t > 0) { tope += t; gastado += porCat[c.id] || 0; } });
    if (tope > 0) {
      var ratio = Math.min(1, gastado / tope), pasado = gastado > tope;
      document.getElementById('kpiPresupuestoBody').innerHTML =
        '<div class="kpi-big">' + oc(fmt(tope)) + '<small>en topes este mes</small></div>' +
        '<div class="ruler-wrap"><div class="ruler"><div class="ruler-m' + (pasado ? ' mal' : '') + '" style="bottom:' + (ratio * 100).toFixed(1) + '%"><span>' + oc(fmt(gastado)) + '</span></div></div>' +
        '<div class="ruler-ax"><span>' + oc(fmtCorto(tope)) + '</span><span>' + oc(fmtCorto(tope * 0.75)) + '</span><span>' + oc(fmtCorto(tope * 0.5)) + '</span><span>' + oc(fmtCorto(tope * 0.25)) + '</span><span>$0</span></div></div>' +
        '<div class="kpi-sub">' + (pasado ? 'Te pasaste ' + oc(fmt(gastado - tope)) : 'Disponible ' + oc(fmt(tope - gastado))) + '</div>';
    } else {
      document.getElementById('kpiPresupuestoBody').innerHTML = '<p class="empty-hint">Todavía no definiste presupuestos. Elegí un tope por categoría en Análisis.</p>';
    }

    // 5) Pendientes: pagos del detector por confirmar + cuotas sin pagar este mes
    var pend = (typeof pendientesCache !== 'undefined' ? pendientesCache : []), cuotas = cuotasPendientesEsteMes();
    var lp = pend.slice(0, 3).map(function (p) {
      return '<div class="row" style="padding:6px 0"><div class="grow"><div class="rt">' + escapeHtml(p.comercio || (p.tipo === 'ingreso' ? 'Ingreso' : 'Pago sin nombre')) + '</div><div class="rs">' + fechaCortaApp(String(p.fecha)) + '</div></div><div class="amt">' + (p.tipo === 'ingreso' ? '+ ' : '- ') + oc(fmt(p.monto)) + '</div></div>';
    }).join('');
    document.getElementById('kpiPendientesBody').innerHTML =
      '<div class="kpi-big">' + pend.length + '<small>' + (pend.length === 1 ? 'pago por confirmar' : 'pagos por confirmar') + '</small></div>' + (lp || '<p class="empty-hint">' + (puedeAtajos() ? 'No hay nada pendiente.' : 'Conectá el detector en Ajustes → Atajos del celular.') + '</p>') +
      '<div class="kpi-sub">' + (cuotas.length ? cuotas.length + (cuotas.length === 1 ? ' cuota de deuda sin pagar' : ' cuotas de deudas sin pagar') + ' este mes' : 'Todas las cuotas de este mes están pagas') + '</div>';
    var br = document.getElementById('kpiPendRevisar'); if (br) br.style.display = puedeAtajos() ? '' : 'none';

    // 6) Mayores gastos: lo que más se llevó plata este mes (por comercio / nota)
    var grupos = {}, totG = 0;
    sd.movs.forEach(function (mv) {
      var nom = (mv.nota || mv.fila || 'Compra').trim(), k = nom.toLowerCase();
      if (!grupos[k]) grupos[k] = { nombre: nom, v: 0 };
      grupos[k].v += Number(mv.monto) || 0; totG += Number(mv.monto) || 0;
    });
    var top = Object.keys(grupos).map(function (k) { return grupos[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    var colores = ['var(--c1)', 'var(--c4)', 'var(--c6)', 'var(--c7)'];
    var itemsTop = top.map(function (g, i) { return { nombre: g.nombre, pct: totG > 0 ? Math.round(g.v / totG * 100) : 0, color: colores[i] }; });
    document.getElementById('kpiTopBody').innerHTML = top.length
      ? '<div class="kpi-big kpi-txt">' + escapeHtml(top[0].nombre) + '<small>' + oc(fmt(top[0].v)) + ' este mes</small></div>' + matrizPuntos(itemsTop)
      : '<p class="empty-hint">Todavía no hay gastos con detalle este mes.</p>';
  }

  // Arma la serie de datos del gráfico según el modo (semanal/mensual/anual)
  function serieEvolucion() {
    var all = mesesOrdenados();
    if (all.length === 0) return [];

    if (evoModo === 'anual') {
      var years = {};
      all.forEach(function (k) {
        var y = k.split('-')[0];
        if (!years[y]) years[y] = { ing: 0, gas: 0, last: k };
        years[y].ing += totalIngresos(k);
        years[y].gas += totalGastos(k);
        years[y].last = k;
      });
      return Object.keys(years).sort().map(function (y) {
        return { label: y, ing: years[y].ing, gas: years[y].gas, goto: years[y].last,
                 active: y === mesActivo.split('-')[0], titulo: 'Año ' + y };
      });
    }

    // mensual (por defecto): últimos 12 meses
    var enCurso = mesActualKey();
    return all.slice(-12).map(function (k) {
      return { label: mesCortoConAnio(k) + (k === enCurso ? ' *' : ''), ing: totalIngresos(k), gas: totalGastos(k), goto: k, enCurso: k === enCurso,
               active: k === mesActivo, titulo: mesKeyLabel(k) + (k === enCurso ? ' (en curso)' : '') + ' — Ingresos ' + fmt(totalIngresos(k)) + ' · Gastos ' + fmt(totalGastos(k)) };
    });
  }

  // Gastos reales día por día del mes activo — la comparten el modo "Día" de
  // Evolución y la tarjeta "Gastos por día" de Analíticas, para no calcular
  // lo mismo dos veces.
  function serieDiariaDelMes() {
    var movs = mesData().movimientos || [];
    var partes = mesActivo.split('-');
    var anio = parseInt(partes[0], 10), mes = parseInt(partes[1], 10);
    var diasEnMes = new Date(anio, mes, 0).getDate();
    var totalesPorDia = new Array(diasEnMes + 1).fill(0); // índice 1..diasEnMes
    movs.forEach(function (mv) {
      var dia = parseInt(mv.fecha.split('-')[2], 10);
      if (dia >= 1 && dia <= diasEnMes) totalesPorDia[dia] += (Number(mv.monto) || 0);
    });
    var diaPico = 1;
    for (var d = 2; d <= diasEnMes; d++) if (totalesPorDia[d] > totalesPorDia[diaPico]) diaPico = d;
    return { movs: movs, totalesPorDia: totalesPorDia, diasEnMes: diasEnMes, mes: mes, diaPico: diaPico };
  }

  // Desglose real por semana DENTRO del mes activo — a diferencia del viejo
  // modo "Sem" (que dividía el total del mes entre 4 de forma pareja), esto
  // agrupa los movimientos reales de gastos por día. Los ingresos no tienen
  // fecha por día en el modelo de datos, así que esta vista es solo gastos.
  function serieSemanalDelMes() {
    var movs = mesData().movimientos || [];
    var partes = mesActivo.split('-');
    var anio = parseInt(partes[0], 10), mes = parseInt(partes[1], 10);
    var diasEnMes = new Date(anio, mes, 0).getDate();
    var nSemanas = Math.ceil(diasEnMes / 7);
    var totales = new Array(nSemanas).fill(0);
    movs.forEach(function (mv) {
      var dia = parseInt(mv.fecha.split('-')[2], 10);
      var w = Math.min(nSemanas - 1, Math.floor((dia - 1) / 7));
      totales[w] += Number(mv.monto) || 0;
    });
    var hoyDia = (mesActivo === mesActualKey()) ? new Date().getDate() : -1;
    var semanaHoy = hoyDia > 0 ? Math.min(nSemanas - 1, Math.floor((hoyDia - 1) / 7)) : -1;
    return totales.map(function (t, i) {
      var diaIni = i * 7 + 1, diaFin = Math.min(diasEnMes, diaIni + 6);
      return { label: 'Sem ' + (i + 1), gas: t, active: i === semanaHoy, rango: diaIni + '–' + diaFin };
    });
  }

  // ---- Gráfico de evolución (Chart.js: ingresos verde, gastos rojo) ----
  // Colores y fuente de los gráficos, tomados del tema activo (oscuro/claro)
  function conAlfa(color, a) {
    color = (color || '').trim();
    if (color.charAt(0) !== '#') return color;
    if (color.length === 4) color = '#' + color[1] + color[1] + color[2] + color[2] + color[3] + color[3];
    var r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function chartTema() {
    var acc = colorCss('--okt', '#8CE8BC'), gas = colorCss('--bad', '#FF8F7D');
    var T = {
      ing: acc, gas: gas, gasSuave: conAlfa(gas, 0.14), accSuave: conAlfa(acc, 0.45),
      pico: colorCss('--warn', '#FBBF24'), muted: colorCss('--muted', '#8DB3A0'), text: colorCss('--text', '#EAF7F0'),
      fuente: "'Manrope', system-ui, sans-serif"
    };
    if (typeof Chart !== 'undefined') { Chart.defaults.font.family = T.fuente; Chart.defaults.color = T.muted; }
    return T;
  }

  var evoChartInstance = null;
  function renderEvolucion(animate) {
    var canvas = document.getElementById('evoChart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (evoChartInstance) { evoChartInstance.destroy(); evoChartInstance = null; }
    var T = chartTema();

    var evoNotaD = document.getElementById('evoNota'); if (evoNotaD && evoModo !== 'mensual') evoNotaD.hidden = true;
    if (evoModo === 'diario') {
      var sd = serieDiariaDelMes();
      if (!sd.movs.length) return;
      var labelsD = [], dataD = [], coloresD = [];
      for (var di = 1; di <= sd.diasEnMes; di++) {
        labelsD.push(String(di));
        dataD.push(sd.totalesPorDia[di]);
        coloresD.push(di === sd.diaPico && sd.totalesPorDia[di] > 0 ? T.pico : T.accSuave);
      }
      evoChartInstance = new Chart(canvas, {
        type: 'bar',
        data: { labels: labelsD, datasets: [{ label: 'Gastos', data: dataD, backgroundColor: coloresD, borderRadius: 3, maxBarThickness: 16 }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          animation: animate ? { duration: 500 } : false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return 'Día ' + items[0].label + ' de ' + mesKeyLabel(mesActivo); },
              label: function (ctx) { return 'Gastos: ' + fmt(ctx.parsed.y); },
            } },
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { family: "'Manrope',sans-serif", size: 10, weight: 600 }, maxRotation: 0, autoSkipPadding: 6 } },
            y: { display: false },
          },
        },
      });
      return;
    }

    if (evoModo === 'semanal') {
      var semanas = serieSemanalDelMes();
      if (!semanas.length) return;
      evoChartInstance = new Chart(canvas, {
        type: 'line',
        data: {
          labels: semanas.map(function (s) { return s.label; }),
          datasets: [{
            label: 'Gastos', data: semanas.map(function (s) { return s.gas; }),
            borderColor: T.gas, backgroundColor: T.gasSuave, borderWidth: 2.5,
            pointRadius: semanas.map(function (s) { return s.active ? 6 : 4; }), pointHoverRadius: 7,
            pointBackgroundColor: T.gas, tension: 0.25, fill: true,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          animation: animate ? { duration: 500 } : false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return 'Días ' + semanas[items[0].dataIndex].rango + ' de ' + mesKeyLabel(mesActivo); },
              label: function (ctx) { return 'Gastos: ' + fmt(ctx.parsed.y); },
            } },
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { family: "'Manrope',sans-serif", size: 10, weight: 600 } } },
            y: { display: false },
          },
        },
      });
      return;
    }

    var serie = serieEvolucion();
    var evoNota = document.getElementById('evoNota');
    if (evoNota) {
      var hayCurso = evoModo === 'mensual' && serie.some(function (p) { return p.enCurso; });
      evoNota.hidden = !hayCurso;
      evoNota.textContent = hayCurso ? '* Mes en curso: todavía faltan ' + Math.max(0, diasDelMes(mesActualKey()) - new Date().getDate()) + ' días, por eso parece más bajo.' : '';
    }
    if (serie.length === 0) return;

    var radios = serie.map(function (p) { return p.active ? 6 : 3; });

    evoChartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels: serie.map(function (p) { return p.label; }),
        datasets: [
          {
            label: 'Ingresos', data: serie.map(function (p) { return p.ing; }),
            borderColor: T.ing, backgroundColor: 'transparent', borderWidth: 2.5,
            pointRadius: radios, pointHoverRadius: 7, pointBackgroundColor: T.ing, tension: 0.25,
          },
          {
            label: 'Gastos', data: serie.map(function (p) { return p.gas; }),
            borderColor: T.gas, backgroundColor: T.gasSuave, borderWidth: 2.5,
            pointRadius: radios, pointHoverRadius: 7, pointBackgroundColor: T.gas, tension: 0.25, fill: true,
          },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: animate ? { duration: 500 } : false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'start', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { family: "'Manrope',sans-serif", size: 12, weight: 600 } } },
          tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + fmt(ctx.parsed.y); } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: "'Manrope',sans-serif", size: 10, weight: 600 } } },
          y: { display: false },
        },
        onClick: function (evt, elements) {
          if (!elements.length) return;
          mesActivo = serie[elements[0].index].goto;
          render(true);
        },
      },
    });
  }

  // ---- Lista de gastos por categoría ----
  // Barra de cada categoría: contra su presupuesto si tiene uno (con color de estado),
  // y si no, qué parte del total del mes representa.
  function datosBarraCategoria(cid, gastado, totalMes) {
    var tope = Number((estado.presupuestos || {})[cid]) || 0;
    if (tope > 0) {
      var est = estadoPresupuesto(gastado, tope);
      var p = Math.round((gastado / tope) * 100);
      return { ancho: Math.min(100, p), color: est.color, texto: p + '%', titulo: p + '% de tu presupuesto de ' + fmt(tope) };
    }
    var s = totalMes > 0 ? Math.round((gastado / totalMes) * 100) : 0;
    return { ancho: s, color: (CAT_MAP[cid] || {}).color || 'var(--accent)', texto: s + '%', titulo: s + '% de los gastos del mes' };
  }
  function actualizarBarraCategoria(el, cid, gastado, totalMes) {
    var d = datosBarraCategoria(cid, gastado, totalMes);
    var bar = el.querySelector('.cat-bar'); if (bar) { bar.style.width = d.ancho + '%'; bar.style.background = d.color; }
    var pct = el.querySelector('.cat-pct'); if (pct) { pct.textContent = d.texto; pct.title = d.titulo; }
  }

  function renderGastos() {
    var m = mesData();
    document.getElementById('gastosTotal').textContent = fmt(totalGastos(mesActivo));
    var porCat = gastosPorCategoria(mesActivo);
    var totalMes = totalGastos(mesActivo);
    var body = document.getElementById('gastosBody');
    var html = fijosResumenHTML(m) + '<div class="tip">En el monto podés escribir una cuenta y se calcula sola. Ej: escribí <b>200+120</b> y queda <b>320</b>.</div>';
    var movsPorFila = comprasPorFila(m);
    // Las categorías con gastos van primero; las vacías quedan juntas al final, detrás de un botón
    var conGastos = [], vacias = [];
    CATEGORIAS.forEach(function (c) {
      (m.gastos.some(function (g) { return g.categoria === c.id; }) ? conGastos : vacias).push(c);
    });
    var ordenCats = conGastos.concat(mostrarCatVacias ? vacias : []);
    ordenCats.forEach(function (c) {
      var items = m.gastos.filter(function (g) { return g.categoria === c.id; });
      // Las categorías vacías arrancan cerradas para que la lista no sea eterna
      var estaCerrada = colapsadas[c.id] === undefined ? items.length === 0 : colapsadas[c.id];
      var colapsada = estaCerrada ? ' collapsed' : '';
      var gastado = porCat[c.id] || 0;
      var bd = datosBarraCategoria(c.id, gastado, totalMes);
      html += '<div class="card cat-group' + colapsada + '" data-cat="' + c.id + '">';
      html += '<div class="cat-head" data-toggle="' + c.id + '">' + tileCat(c.id) +
        '<div class="cat-mid"><span class="cat-name-wrap"><span class="cat-name">' + escapeHtml(getCatNombre(c.id)) + '</span>' +
        '<button class="cat-edit" data-editcat="' + c.id + '" title="Cambiar nombre" aria-label="Cambiar nombre de la categoría">' + ico('pencil', 15) + '</button></span>' +
        '<div class="bar" style="height:6px"><i class="cat-bar" style="width:' + bd.ancho + '%;background:' + bd.color + '"></i></div></div>' +
        '<div class="cat-right"><div class="amt cat-total">' + fmt(gastado) + '</div><div class="rs cat-pct" title="' + escapeAttr(bd.titulo) + '">' + bd.texto + '</div></div>' +
        '<span class="cat-caret">' + ico('chevDown', 18, 2.4) + '</span></div>';
      html += '<div class="cat-items">';
      items.forEach(function (g) {
        html += itemRowHTML(g.id, g.nombre, g.monto) + metaGastoHTML(g) + filaExtrasHTML(g, movsPorFila[g.id] || 0);
      });
      html += '<button class="add-line" data-addgasto="' + c.id + '">' + ico('plus', 16, 2.6) + ' Agregar en ' + escapeHtml(getCatNombre(c.id)) + '</button>';
      html += '</div></div>';
    });
    if (vacias.length) {
      html += '<button class="btn btn-ghost cat-vacias-btn" data-catvacias="1">' + (mostrarCatVacias ? 'Ocultar las categorías sin gastos' :
        'Ver ' + vacias.length + (vacias.length === 1 ? ' categoría sin gastos' : ' categorías sin gastos')) + '</button>';
    }
    body.innerHTML = html;

    var bv = body.querySelector('[data-catvacias]');
    if (bv) bv.addEventListener('click', function () { mostrarCatVacias = !mostrarCatVacias; renderGastos(); });
    // tildar "pagado" en un gasto fijo
    body.querySelectorAll('[data-pagado]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = buscarItem('gasto', b.getAttribute('data-pagado')); if (!g) return;
        if (g.pagado) delete g.pagado; else g.pagado = isoHoyApp();
        ultimaAccionDescripcion = (g.pagado ? 'marcó como pagado: ' : 'desmarcó el pago de: ') + (g.nombre || 'un gasto fijo');
        guardar(); renderGastos();
      });
    });
    body.querySelectorAll('[data-vence]').forEach(function (b) {
      b.addEventListener('click', function () { modalVence(b.getAttribute('data-vence')); });
    });
    body.querySelectorAll('[data-vercompras]').forEach(function (b) {
      b.addEventListener('click', function () { modalComprasFila(b.getAttribute('data-vercompras')); });
    });
    body.querySelectorAll('[data-fijoir]').forEach(function (b) {
      b.addEventListener('click', function () {
        var row = body.querySelector('.item-row[data-id="' + b.getAttribute('data-fijoir') + '"]');
        if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('nueva'); }
      });
    });

    // abrir/cerrar categoría
    body.querySelectorAll('[data-toggle]').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        if (ev.target.closest('input, button')) return;
        var cid = el.getAttribute('data-toggle');
        colapsadas[cid] = el.parentElement.classList.toggle('collapsed');
      });
    });
    // renombrar categoría
    body.querySelectorAll('[data-editcat]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        editarNombreCategoria(btn.getAttribute('data-editcat'), btn.closest('.cat-name-wrap'));
      });
    });
    // agregar gasto
    body.querySelectorAll('[data-addgasto]').forEach(function (el) {
      el.addEventListener('click', function () {
        var cid = el.getAttribute('data-addgasto');
        mesData().gastos.push({ id: uid(), categoria: cid, nombre: '', monto: 0 });
        colapsadas[cid] = false;
        guardar(); renderGastos(); actualizarCalculos();
        // foco en el nuevo concepto + resaltado
        var rows = document.querySelectorAll('.cat-group[data-cat="' + cid + '"] .item-row');
        var last = rows[rows.length - 1];
        if (last) { last.classList.add('nueva'); var inp = last.querySelector('.i-name'); if (inp) inp.focus(); }
      });
    });
    conectarItemEvents(body, 'gasto');
  }

  var mostrarCatVacias = false;

  // Día de vencimiento de un gasto fijo: el suyo o, si no tiene, el que tuvo la
  // misma fila (categoría + nombre) en algún mes anterior. Así no se pierde
  // cuando el mes lo arma el bot de Telegram, que no copia este dato.
  function venceDe(g) {
    if (g.vence) return g.vence;
    if (!g.nombre) return 0;
    var nom = normalizarTexto(g.nombre);
    var previos = mesesOrdenados().filter(function (k) { return k < mesActivo; }).reverse();
    for (var i = 0; i < previos.length; i++) {
      var gs = (estado.meses[previos[i]] || {}).gastos || [];
      for (var j = 0; j < gs.length; j++) {
        if (gs[j].vence && gs[j].categoria === g.categoria && normalizarTexto(gs[j].nombre || '') === nom) return gs[j].vence;
      }
    }
    return 0;
  }
  // Fijo = fila con monto que no se arma con compras (alquiler, luz, plazo fijo…)
  function esGastoFijo(g, nCompras) { return !g.bot && !nCompras && (Number(g.monto) || 0) > 0; }
  function comprasPorFila(m) {
    var r = {};
    (m.movimientos || []).forEach(function (mv) { if (mv.filaId) r[mv.filaId] = (r[mv.filaId] || 0) + 1; });
    return r;
  }

  // Botones chicos debajo de cada fila: pagado y vencimiento (fijos) o el detalle de compras
  function filaExtrasHTML(g, nCompras) {
    var partes = [];
    if (esGastoFijo(g, nCompras)) {
      var v = venceDe(g);
      partes.push('<button class="fila-chip' + (g.pagado ? ' ok' : '') + '" data-pagado="' + g.id + '">' + (g.pagado ? ico('check', 13, 3) + ' Pagado' : 'Marcar pagado') + '</button>');
      partes.push('<button class="fila-chip" data-vence="' + g.id + '">' + (v ? 'Vence el ' + v : 'Poner vencimiento') + '</button>');
    }
    if (nCompras) partes.push('<button class="fila-chip" data-vercompras="' + g.id + '">Ver ' + nCompras + (nCompras === 1 ? ' compra' : ' compras') + '</button>');
    return partes.length ? '<div class="fila-extras">' + partes.join('') + '</div>' : '';
  }

  // Tarjeta de arriba de Gastos: cuántos fijos pagaste y qué vence primero
  function fijosResumenHTML(m) {
    var cpf = comprasPorFila(m);
    var fijos = (m.gastos || []).filter(function (g) { return esGastoFijo(g, cpf[g.id]); });
    if (!fijos.length) return '';
    var pagados = fijos.filter(function (g) { return g.pagado; });
    var faltan = fijos.filter(function (g) { return !g.pagado; });
    var montoFalta = faltan.reduce(function (s, g) { return s + (Number(g.monto) || 0); }, 0);
    var esMesActual = mesActivo === mesActualKey();
    var hoyD = new Date().getDate();
    var prox = faltan.map(function (g) { return { g: g, v: venceDe(g) }; })
      .sort(function (a, b) { return (a.v || 99) - (b.v || 99); }).slice(0, 3);
    var html = '<div class="card pad-sm fijos-card"><div class="fijos-top"><div><div class="rt">Gastos fijos del mes</div>' +
      '<div class="rs">' + (faltan.length ? 'Pagaste ' + pagados.length + ' de ' + fijos.length + ' · faltan ' + fmt(montoFalta) : 'Pagaste los ' + fijos.length + '. Listo este mes') + '</div></div>' +
      '<span class="badge ' + (faltan.length ? 'b-warn' : 'b-ok') + '">' + pagados.length + '/' + fijos.length + '</span></div>' +
      '<div class="bar" style="height:6px"><i style="width:' + Math.round(pagados.length / fijos.length * 100) + '%;background:var(--ok, #2e9e6a)"></i></div>';
    if (prox.length) {
      html += '<div class="fijos-prox">';
      prox.forEach(function (x) {
        var tarde = esMesActual && x.v && x.v < hoyD;
        var cuando = x.v ? (tarde ? 'venció el ' + x.v : 'vence el ' + x.v) : 'sin fecha';
        html += '<button class="fijos-item" data-fijoir="' + x.g.id + '"><span class="grow">' + escapeHtml(x.g.nombre || getCatNombre(x.g.categoria)) + '</span>' +
          '<span class="rs"' + (tarde ? ' style="color:var(--badt, #c0392b)"' : '') + '>' + cuando + '</span><b>' + fmt(x.g.monto) + '</b></button>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  function modalVence(id) {
    var g = buscarItem('gasto', id); if (!g) return;
    var v = venceDe(g);
    abrirModal('<h3>¿Qué día vence?</h3><p class="sub">' + escapeHtml(g.nombre || 'Este gasto') + '. Se usa el mismo día los meses que siguen.</p>' +
      '<input id="mVence" type="number" min="1" max="31" inputmode="numeric" placeholder="Ej: 10" value="' + (v || '') + '">' +
      '<div class="modal-actions">' + (v ? '<button class="btn btn-ghost" id="mVenceQuitar">Quitar</button>' : '<button class="btn btn-ghost" id="mVenceCancel">Cancelar</button>') +
      '<button class="btn btn-primary" id="mVenceOk">Guardar</button></div>');
    var inp = document.getElementById('mVence'); inp.focus();
    var q = document.getElementById('mVenceQuitar'), c = document.getElementById('mVenceCancel');
    if (c) c.onclick = cerrarModal;
    if (q) q.onclick = function () { g.vence = 0; cerrarModal(); guardar(); renderGastos(); };
    document.getElementById('mVenceOk').onclick = function () {
      var d = parseInt(inp.value, 10);
      if (!(d >= 1 && d <= 31)) { toast('Poné un día entre 1 y 31'); return; }
      g.vence = d; cerrarModal(); guardar(); renderGastos();
    };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('mVenceOk').click(); });
  }

  // Detalle de las compras que forman el monto de una fila (las del bot o el FAB)
  function modalComprasFila(id) {
    var g = buscarItem('gasto', id); if (!g) return;
    var movs = (mesData().movimientos || []).filter(function (mv) { return mv.filaId === id; })
      .sort(function (a, b) { return (b.fecha || '').localeCompare(a.fecha || ''); });
    var suma = movs.reduce(function (s, mv) { return s + (Number(mv.monto) || 0); }, 0);
    var html = '<h3>' + escapeHtml(g.nombre || getCatNombre(g.categoria)) + '</h3>' +
      '<p class="sub">' + movs.length + (movs.length === 1 ? ' compra' : ' compras') + ' por ' + fmt(suma) + ' este mes.</p><div class="compras-lista">';
    movs.forEach(function (mv) {
      html += '<div class="compra-row"><span class="rs">' + fechaCortaApp(mv.fecha) + '</span><span class="grow">' + escapeHtml(mv.nota || (mv.items && mv.items[0] && mv.items[0].nombre) || 'Sin nota') +
        (mv.por ? ' <span class="rs">· ' + escapeHtml(mv.por) + '</span>' : '') + '</span><b>' + fmt(mv.monto) + '</b></div>';
    });
    html += '</div>';
    var dif = Math.round((Number(g.monto) || 0) - suma);
    if (dif) html += '<p class="rs">El total de la fila (' + fmt(g.monto) + ') ' + (dif > 0 ? 'tiene ' + fmt(dif) + ' más' : 'tiene ' + fmt(-dif) + ' menos') + ' que la suma de las compras, por ajustes a mano.</p>';
    html += '<p class="rs">Para borrar o corregir una compra, usá Historial.</p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCompHist">Ir a Historial</button><button class="btn btn-primary" id="mCompOk">Listo</button></div>';
    abrirModal(html);
    document.getElementById('mCompOk').onclick = cerrarModal;
    document.getElementById('mCompHist').onclick = function () { cerrarModal(); mostrarPagina('historial'); };
  }

  // Editar el nombre de una categoría (in situ)
  function editarNombreCategoria(cid, wrap) {
    if (!wrap) return;
    var actual = getCatNombre(cid);
    wrap.innerHTML = '<input class="cat-name-input" type="text" value="' + escapeAttr(actual) + '">';
    var inp = wrap.querySelector('input');
    inp.focus(); inp.select();
    var guardado = false;
    function commit(cancelar) {
      if (guardado) return; guardado = true;
      if (!cancelar) {
        var val = inp.value.trim();
        if (!estado.catNombres) estado.catNombres = {};
        if (!val || val === CAT_MAP[cid].nombre) delete estado.catNombres[cid];
        else estado.catNombres[cid] = val;
        guardar();
      }
      renderGastos(); renderDonut(false);
    }
    inp.addEventListener('blur', function () { commit(false); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
      else if (e.key === 'Escape') { commit(true); }
    });
  }

  function renderIngresos() {
    var m = mesData();
    document.getElementById('ingresosTotal').textContent = fmt(totalIngresos(mesActivo));
    var body = document.getElementById('ingresosBody');
    var html = '<div class="ing-list">';
    m.ingresos.forEach(function (i) { html += itemRowHTML(i.id, i.nombre, i.monto); });
    html += '<button class="add-line" data-addingreso="1">' + ico('plus', 16, 2.6) + ' Agregar ingreso</button></div>';
    body.innerHTML = html;

    body.querySelector('[data-addingreso]').addEventListener('click', agregarIngresoRapido);
    conectarItemEvents(body, 'ingreso');
  }

  // Extraída aparte para poder llamarla directo desde el FAB de acciones
  // rápidas (Inicio), sin depender de que el usuario esté viendo la lista.
  function agregarIngresoRapido() {
    mesData().ingresos.push({ id: uid(), nombre: '', monto: 0 });
    guardar(); renderIngresos(); actualizarCalculos();
    var body = document.getElementById('ingresosBody');
    var rows = body.querySelectorAll('.item-row');
    var last = rows[rows.length - 1];
    if (last) { last.classList.add('nueva'); var inp = last.querySelector('.i-name'); if (inp) inp.focus(); }
  }

  function itemRowHTML(id, nombre, monto) {
    return '<div class="item-row" data-id="' + id + '">' +
      '<input class="i-name" type="text" placeholder="Concepto…" value="' + escapeAttr(nombre) + '">' +
      '<div class="i-amount-box"><span class="cur">$</span>' +
      '<input class="i-amount" type="text" inputmode="text" title="Podés escribir una cuenta, ej: 200+120" value="' + (monto ? formatInput(monto) : '') + '" placeholder="0"></div>' +
      '<button class="del" title="Eliminar" aria-label="Eliminar">' + ico('x', 18, 2.2) + '</button></div>';
  }

  // Fecha corta "Lun 22/06" a partir de un ISO YYYY-MM-DD
  function fechaCortaApp(iso) {
    if (!iso) return '';
    var p = iso.split('-'); if (p.length < 3) return '';
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return dias[d.getUTCDay()] + ' ' + p[2] + '/' + p[1];
  }
  // "Hoy · vie 9 oct", "Ayer · jue 8 oct" o "mié 7 oct" a partir de un ISO YYYY-MM-DD
  function etiquetaDia(iso) {
    if (!iso) return 'Sin fecha';
    var p = iso.split('-'); if (p.length < 3) return iso;
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    var base = dias[d.getUTCDay()] + ' ' + (+p[2]) + ' ' + MESES_NOMBRE[+p[1] - 1].slice(0, 3).toLowerCase();
    var hoy = isoHoyApp();
    var ay = new Date(); ay.setDate(ay.getDate() - 1);
    var ayer = ay.getFullYear() + '-' + String(ay.getMonth() + 1).padStart(2, '0') + '-' + String(ay.getDate()).padStart(2, '0');
    if (iso === hoy) return 'Hoy · ' + base;
    if (iso === ayer) return 'Ayer · ' + base;
    return base.charAt(0).toUpperCase() + base.slice(1);
  }
  // Subtítulo con el historial del gasto (fecha, nota, productos) — solo si viene del bot
  function metaGastoHTML(g) {
    var partes = [];
    if (g.fecha) partes.push('📅 ' + fechaCortaApp(g.fecha));
    if (g.items && g.items.length > 1) {
      partes.push('🛒 ' + g.items.map(function (it) { return escapeHtml(it.nombre); }).join(', '));
    }
    if (!partes.length) return '';
    return '<div class="item-meta">' + partes.join(' · ') + '</div>';
  }

  function conectarItemEvents(container, tipo) {
    container.querySelectorAll('.item-row').forEach(function (row) {
      var id = row.getAttribute('data-id');
      var nameEl = row.querySelector('.i-name');
      var amtEl = row.querySelector('.i-amount');
      var delEl = row.querySelector('.del');

      nameEl.addEventListener('input', function () {
        var obj = buscarItem(tipo, id); if (obj) { obj.nombre = nameEl.value; guardar(); }
      });
      amtEl.addEventListener('input', function () {
        var num = evalMonto(amtEl.value);
        var obj = buscarItem(tipo, id); if (obj) { obj.monto = num; guardar(); actualizarCalculos(); }
      });
      amtEl.addEventListener('blur', function () {
        var num = evalMonto(amtEl.value);
        var obj = buscarItem(tipo, id);
        if (obj) {
          obj.monto = num;
          if (num > 0) {
            ultimaAccionDescripcion = (tipo === 'ingreso' ? 'agregó un ingreso de ' : 'editó un gasto: ') +
              (tipo === 'ingreso' ? fmt(num) + (obj.nombre ? ' (' + obj.nombre + ')' : '') : (obj.nombre || 'sin nombre') + ' ' + fmt(num));
          }
          guardar(); actualizarCalculos();
        }
        amtEl.value = num ? formatInput(num) : '';
      });
      amtEl.addEventListener('focus', function () {
        var num = evalMonto(amtEl.value);
        // Con coma decimal (formato argentino): con punto, evalMonto lo tomaba como separador de miles y 1500.5 pasaba a 15005
        amtEl.value = num ? String(num).replace('.', ',') : '';
        amtEl.select();
      });
      amtEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') amtEl.blur(); });
      delEl.addEventListener('click', function () {
        var m = mesData();
        var arr = tipo === 'gasto' ? m.gastos : m.ingresos;
        var pos = -1;
        for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { pos = i; break; }
        if (pos < 0) return;
        var borrado = arr[pos], mesDelBorrado = mesActivo;
        if (tipo === 'gasto') m.gastos = m.gastos.filter(function (x) { return x.id !== id; });
        else m.ingresos = m.ingresos.filter(function (x) { return x.id !== id; });
        guardar();
        if (tipo === 'gasto') renderGastos(); else renderIngresos();
        actualizarCalculos();
        // Si tenía nombre o monto, se puede deshacer unos segundos
        if (borrado.nombre || borrado.monto) {
          toastAccion('Borraste ' + (borrado.nombre || 'una fila'), 'Deshacer', function () {
            var md = estado.meses[mesDelBorrado]; if (!md) return;
            var lista = tipo === 'gasto' ? md.gastos : md.ingresos;
            if (lista.some(function (x) { return x.id === borrado.id; })) return;
            lista.splice(Math.min(pos, lista.length), 0, borrado);
            guardar();
            if (tipo === 'gasto') renderGastos(); else renderIngresos();
            actualizarCalculos(); toast('Listo, lo volví a poner');
          });
        }
      });
    });
  }

  function buscarItem(tipo, id) {
    var m = mesData();
    var arr = tipo === 'gasto' ? m.gastos : m.ingresos;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  // ---- Deudas: billetera apilada ----
  // Cada deuda es una tarjeta de crédito. Quedan apiladas en escalera (se ve una
  // franja con nombre, saldo y estado) y al hacer scroll se abre una por vez,
  // con su detalle y la bandeja de acciones (editar, borrar, registrar / revertir).
  var WALLET_TONOS = ['grafito', 'bordo', 'marino', 'petroleo', 'oliva', 'ciruela'];
  var WALLET_CHIP = '<svg class="wf-chip" width="38" height="28" viewBox="0 0 38 28" aria-hidden="true"><rect x=".5" y=".5" width="37" height="27" rx="5" fill="#E2BF72" stroke="#A9843C"/><path d="M0 10h12M0 18h12M26 10h12M26 18h12M12 0v28M26 0v28" stroke="#A9843C" stroke-width="1"/></svg>';
  var WALLET_NFC = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8.5 7a7 7 0 010 10M12 4.5a11 11 0 010 15M5 9.5a3.5 3.5 0 010 5"/></svg>';
  var WALLET_NOMBRES_TONO = { grafito: 'Grafito', bordo: 'Bordó', marino: 'Azul marino', petroleo: 'Petróleo', oliva: 'Oliva', ciruela: 'Ciruela' };
  var walletM = null, walletRaf = 0;

  // Color de la tarjeta: el que eligió el usuario o, si no eligió, uno fijo según su lugar en la lista
  function tonoDeuda(d) {
    if (d.color && WALLET_TONOS.indexOf(d.color) >= 0) return d.color;
    var i = estado.deudas.indexOf(d);
    return WALLET_TONOS[(i < 0 ? 0 : i) % WALLET_TONOS.length];
  }

  // Mes de la última cuota ("Jul 2027"), contando desde el mes que se está viendo.
  // cuotaActual = cuotas ya pagadas; si la de este mes está pendiente, cuenta como una de las que faltan.
  function finDeuda(d, pagada) {
    if (!d.cuotaActual || !d.cuotaTotal || !mesActivo) return '';
    var restan = d.cuotaTotal - d.cuotaActual;
    if (restan <= 0) return '';
    var off = pagada ? restan : restan - 1;
    var a = parseInt(mesActivo.slice(0, 4), 10), m = parseInt(mesActivo.slice(5, 7), 10) - 1 + off;
    a += Math.floor(m / 12); m = m % 12;
    return MESES_CORTOS[m] + ' ' + a;
  }

  function renderDeudas() {
    var body = document.getElementById('deudasBody');
    renderDeudasPendientes();
    if (!estado.deudas.length) {
      walletM = null;
      body.style.height = '';
      body.innerHTML = '<p class="empty-hint">No tenés deudas cargadas. Si tenés cuotas o préstamos, agregalos con el botón “Agregar”.</p>';
      return;
    }
    var html = '';
    // Orden de la pila: primero las que tienen la cuota del mes sin pagar, después las
    // pagadas este mes y al final las saldadas (dentro de cada grupo, el orden en que se cargaron)
    var lista = estado.deudas.map(function (d, i) {
      var finalizada = !!(d.cuotaActual && d.cuotaTotal && d.cuotaActual >= d.cuotaTotal);
      var pagada = deudaPagadaEnMes(d.id, mesActivo);
      return { d: d, i: i, finalizada: finalizada, pagada: pagada, grupo: finalizada ? 2 : (pagada ? 1 : 0) };
    }).sort(function (x, y) { return x.grupo - y.grupo || x.i - y.i; });
    lista.forEach(function (it, idx) {
      var d = it.d;
      var tono = tonoDeuda(d);
      var finalizada = it.finalizada;
      var pagada = it.pagada;
      var sub = d.cuotaActual && d.cuotaTotal ? 'Cuota ' + d.cuotaActual + ' de ' + d.cuotaTotal : 'Cuota mensual';
      var badge = finalizada ? '<span class="wf-badge ok">Saldada</span>'
        : (pagada ? '<span class="wf-badge ok">Pagada este mes</span>' : '<span class="wf-badge warn">Pendiente</span>');
      var prog;
      if (d.cuotaActual && d.cuotaTotal) {
        var p = Math.min(100, Math.round((d.cuotaActual / d.cuotaTotal) * 100));
        var restan = Math.max(0, d.cuotaTotal - d.cuotaActual);
        prog = '<span class="wf-prog"><span class="wf-bar"><i style="width:' + p + '%"></i></span>' +
          '<span class="wf-legend"><span>' + p + '% pagado</span><span>' + (restan === 0 ? 'Sin cuotas pendientes' : 'Restan ' + restan + (restan === 1 ? ' cuota' : ' cuotas')) + '</span></span>' +
          (finDeuda(d, pagada) ? '<span class="wf-fin">Termina en ' + finDeuda(d, pagada) + '</span>' : '') + '</span>';
      } else {
        prog = '<span class="wf-prog"><span class="wf-legend"><span>Sin plan de cuotas</span></span></span>';
      }
      var accion = pagada
        ? '<button class="revert-btn" data-revertir="' + d.id + '" title="Revertir pago">' + ico('undo', 16) + ' Revertir</button>'
        : '<button class="pay-btn" data-pagar="' + d.id + '"' + (finalizada ? ' disabled' : '') + '>Registrar pago</button>';
      html += '<div class="wcard t-' + tono + (pagada ? ' pagada' : '') + '" data-id="' + d.id + '">' +
        '<button class="wcard-face" type="button" data-wfocus="' + idx + '" aria-label="Abrir ' + escapeAttr(d.nombre) + '">' +
          '<span class="wf-row"><span class="wf-name">' + escapeHtml(d.nombre) + '</span><span class="wf-amt">' + fmt(d.saldo) + '</span></span>' +
          '<span class="wf-row wf-sub"><span>' + sub + '</span>' + badge + '</span>' +
          '<span class="wf-mid">' + WALLET_CHIP + WALLET_NFC +
            '<span class="wf-cuota"><small>Por mes</small><b>' + fmt(d.cuotaMensual) + '</b></span></span>' +
          prog +
        '</button>' +
        '<div class="wcard-tray">' +
          '<button class="d-edit" data-editdeuda="' + d.id + '" title="Editar" aria-label="Editar ' + escapeAttr(d.nombre) + '">' + ico('pencil', 18) + '</button>' +
          '<button class="del" data-deldeuda="' + d.id + '" title="Eliminar" aria-label="Eliminar ' + escapeAttr(d.nombre) + '">' + ico('trash', 18) + '</button>' +
          '<div class="deuda-accion">' + accion + '</div>' +
        '</div>' +
      '</div>';
    });
    body.innerHTML = '<div class="wallet-pila">' + html + '</div>';

    body.querySelectorAll('[data-wfocus]').forEach(function (b) {
      b.addEventListener('click', function () { enfocarTarjetaDeuda(Number(b.getAttribute('data-wfocus'))); });
    });
    body.querySelectorAll('[data-pagar]').forEach(function (b) {
      b.addEventListener('click', function () { registrarPago(b.getAttribute('data-pagar')); });
    });
    body.querySelectorAll('[data-revertir]').forEach(function (b) {
      b.addEventListener('click', function () { revertirPago(b.getAttribute('data-revertir')); });
    });
    body.querySelectorAll('[data-editdeuda]').forEach(function (b) {
      b.addEventListener('click', function () { modalDeuda(b.getAttribute('data-editdeuda')); });
    });
    body.querySelectorAll('[data-deldeuda]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-deldeuda');
        var d = estado.deudas.find(function (x) { return x.id === id; });
        confirmar('¿Eliminar “' + (d ? d.nombre : 'esta deuda') + '”?', function () {
          estado.deudas = estado.deudas.filter(function (x) { return x.id !== id; });
          guardar(); render(); toast('Deuda eliminada');
        });
      });
    });
    layoutWallet(true);
  }

  // Alto del encabezado fijo: hasta ahí sube la pila antes de quedar quieta
  function walletTopFijo() {
    if (window.matchMedia('(min-width: 900px)').matches) return 96;
    var h = document.getElementById('hdr');
    return (h ? h.offsetHeight : 76) + 6;
  }

  // Mide las tarjetas (solo con la página visible) y arma la escalera
  function medirWallet(body) {
    var cards = body.querySelectorAll('.wcard');
    if (!cards.length) return null;
    var face = cards[0].querySelector('.wcard-face');
    var full = cards[0].offsetHeight;
    if (!full || !face) return null; // página oculta: se mide al mostrarla
    var n = cards.length;
    var top = walletTopFijo();
    var nav = document.querySelector('.nav');
    var navH = nav && !window.matchMedia('(min-width: 900px)').matches ? nav.offsetHeight + 30 : 24;
    var lugar = window.innerHeight - top - navH;
    var strip = n > 1 ? Math.max(40, Math.min(66, Math.floor((lugar - full) / (n - 1)))) : 0;
    var step = Math.round(Math.max(150, face.offsetHeight * 0.8));
    return { cards: cards, n: n, full: full, strip: strip, step: step, top: top };
  }

  function layoutWallet(remedir) {
    var body = document.getElementById('deudasBody');
    if (!body) return;
    if (remedir || !walletM || !walletM.cards[0] || !walletM.cards[0].isConnected) walletM = medirWallet(body);
    var m = walletM;
    if (!m) return;
    var pila = body.querySelector('.wallet-pila');
    // Al dibujar o medir de nuevo, las tarjetas se ubican sin animar (si no, se verían
    // deslizar desde arriba cada vez que se registra un pago o se entra a la página)
    if (remedir && pila) {
      pila.classList.add('quieta');
      requestAnimationFrame(function () { requestAnimationFrame(function () { pila.classList.remove('quieta'); }); });
    }
    var alto = (m.n - 1) * m.strip + m.full;
    body.style.height = (alto + (m.n - 1) * m.step) + 'px';
    if (pila) { pila.style.top = m.top + 'px'; pila.style.height = alto + 'px'; }
    var inicio = body.getBoundingClientRect().top + window.scrollY - m.top;
    var p = m.n > 1 ? Math.max(0, Math.min(m.n - 1, (window.scrollY - inicio) / m.step)) : 0;
    var y = 0;
    for (var i = 0; i < m.n; i++) {
      var c = m.cards[i];
      var e = Math.max(0, Math.min(1, 1 - Math.abs(p - i)));
      var arriba = i < p - 0.5;
      c.style.zIndex = String(i + 1);
      c.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) scale(' + (arriba ? 0.95 : 1) + ')';
      c.style.setProperty('--e', e.toFixed(2));
      c.classList.toggle('arriba', arriba);
      var tray = c.querySelector('.wcard-tray');
      if (tray) { if (e < 0.5) tray.setAttribute('inert', ''); else tray.removeAttribute('inert'); }
      y += m.strip + (m.full - m.strip) * e;
    }
  }

  // Tocar la franja de una tarjeta: scroll suave hasta que se abre
  function enfocarTarjetaDeuda(i) {
    var body = document.getElementById('deudasBody');
    var m = walletM;
    if (!body || !m || m.n < 2) return;
    var inicio = body.getBoundingClientRect().top + window.scrollY - m.top;
    window.scrollTo({ top: Math.round(inicio + i * m.step + 1), behavior: 'smooth' });
  }

  window.addEventListener('scroll', function () {
    if (vistaActual !== 'deudas' || !walletM || walletRaf) return;
    walletRaf = requestAnimationFrame(function () { walletRaf = 0; layoutWallet(false); });
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (vistaActual === 'deudas') layoutWallet(true);
  });

  // Lista simple de las cuotas del mes con la marca de pagada / pendiente
  function renderDeudasPendientes() {
    var body = document.getElementById('deudasPendBody');
    if (!body) return;
    var activas = estado.deudas.filter(function (d) { return d.activa !== false; });
    if (!activas.length) { body.innerHTML = '<p class="empty-hint" style="padding:12px 0">No hay cuotas activas este mes.</p>'; return; }
    body.innerHTML = activas.map(function (d, i) {
      var pagada = deudaPagadaEnMes(d.id, mesActivo);
      var cuotaTxt = d.cuotaActual && d.cuotaTotal ? 'Cuota ' + d.cuotaActual + ' de ' + d.cuotaTotal : 'Cuota mensual';
      return (i ? '<hr class="sep">' : '') + '<div class="row pend-row"><div class="grow"><div class="rt">' + escapeHtml(d.nombre) + '</div><div class="rs">' + cuotaTxt + '</div></div>' +
        '<div class="amt">' + fmt(d.cuotaMensual) + '</div>' +
        '<span class="radio' + (pagada ? ' on' : '') + '" role="img" aria-label="' + (pagada ? 'Pagada' : 'Pendiente') + '">' + (pagada ? ico('check', 14, 3.4) : '') + '</span></div>';
    }).join('');
  }

  function registrarPago(id) {
    var d = estado.deudas.find(function (x) { return x.id === id; });
    if (!d) return;
    var pagos = pagosDelMes(mesActivo);
    if (pagos[id]) return; // ya está marcada como pagada este mes
    // guardamos los valores previos para poder revertir exactamente
    pagos[id] = { cuotaActual: d.cuotaActual, saldo: d.saldo, activa: d.activa, monto: Number(d.cuotaMensual) || 0, fecha: isoHoyApp() };
    var saldada = false;
    d.saldo = Math.max(0, (Number(d.saldo) || 0) - (Number(d.cuotaMensual) || 0));
    if (d.cuotaActual && d.cuotaTotal) {
      d.cuotaActual = Math.min(d.cuotaTotal, d.cuotaActual + 1);
      if (d.cuotaActual >= d.cuotaTotal) { d.saldo = 0; d.activa = false; saldada = true; toast('¡' + d.nombre + ' saldada! 🎉'); }
      else toast('Pago registrado · se descontó del disponible');
    } else {
      toast('Pago registrado · se descontó del disponible');
    }
    guardar(); render(false);
    var row = document.querySelector('.wcard[data-id="' + id + '"]');
    if (row) row.classList.add('flash');
    if (saldada) confetti();
  }

  function revertirPago(id) {
    var d = estado.deudas.find(function (x) { return x.id === id; });
    var pagos = pagosDelMes(mesActivo);
    if (!d || !pagos[id]) return;
    var prev = pagos[id];
    var devuelto = montoPago(id, prev);
    d.cuotaActual = prev.cuotaActual;
    d.saldo = prev.saldo;
    d.activa = prev.activa;
    delete pagos[id];
    guardar(); render(false);
    var row = document.querySelector('.wcard[data-id="' + id + '"]');
    if (row) row.classList.add('flash');
    toast('Pago revertido · te devolví ' + fmt(devuelto));
  }

  // ============================================================
  //  FUNCIONES NUEVAS (14/12/2026): vencimientos, estrategia de deudas,
  //  gastos compartidos, metas de ahorro, resumen del mes y pesos de hoy.
  //  Todo vive en campos nuevos de `estado` (compartido, metas, ipcMensual):
  //  la sincronización los conserva sin cambios en la base.
  // ============================================================
  var MESES_LARGOS_MIN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function nombreMesMin(k) { return MESES_LARGOS_MIN[parseInt(k.split('-')[1], 10) - 1]; }
  function sumarMeses(k, n) {
    var p = k.split('-'), a = parseInt(p[0], 10), m = parseInt(p[1], 10) - 1 + n;
    a += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return a + '-' + String(m + 1).padStart(2, '0');
  }
  function mesesEntre(desde, hasta) {
    var a = desde.split('-'), b = hasta.split('-');
    return (parseInt(b[0], 10) - parseInt(a[0], 10)) * 12 + (parseInt(b[1], 10) - parseInt(a[1], 10));
  }

  // ---- Próximos vencimientos: gastos fijos con día + cuotas con día ----
  function vencimientosDelMes(k) {
    var m = estado.meses[k]; var out = [], sinFecha = 0;
    if (m) {
      var cpf = comprasPorFila(m);
      var mesAntes = mesActivo; mesActivo = k; // venceDe mira los meses anteriores al activo
      (m.gastos || []).forEach(function (g) {
        if (!esGastoFijo(g, cpf[g.id])) return;
        var v = venceDe(g);
        if (!v) { if (!g.pagado) sinFecha++; return; }
        out.push({ tipo: 'fijo', id: g.id, nombre: g.nombre || getCatNombre(g.categoria), monto: Number(g.monto) || 0, dia: v, pagado: !!g.pagado });
      });
      mesActivo = mesAntes;
    }
    estado.deudas.forEach(function (d) {
      if (d.activa === false || !(Number(d.cuotaMensual) > 0)) return;
      var pagada = deudaPagadaEnMes(d.id, k);
      if (!d.vence) { if (!pagada) sinFecha++; return; }
      out.push({ tipo: 'cuota', id: d.id, nombre: d.nombre, monto: Number(d.cuotaMensual) || 0, dia: d.vence, pagado: pagada });
    });
    out.sort(function (a, b) { return (a.pagado - b.pagado) || (a.dia - b.dia); });
    return { items: out, sinFecha: sinFecha };
  }
  function renderVencimientos() {
    var body = document.getElementById('vencBody'); if (!body) return;
    var k = mesActivo, esActual = k === mesActualKey(), hoyD = new Date().getDate();
    var tit = document.getElementById('vencTitulo');
    if (tit) tit.textContent = esActual ? 'Próximos vencimientos' : 'Vencimientos de ' + nombreMesMin(k);
    var r = vencimientosDelMes(k);
    if (!r.items.length) {
      body.innerHTML = '<p class="empty-hint" style="padding:6px 0 2px">' + (r.sinFecha
        ? 'Poné el día de vencimiento en tus gastos fijos (en Gastos) y en cada deuda, y acá vas a ver qué sale antes de cobrar.'
        : 'No hay gastos fijos ni cuotas este mes.') + '</p>';
      return;
    }
    var faltan = r.items.filter(function (x) { return !x.pagado; });
    var totalFalta = faltan.reduce(function (s, x) { return s + x.monto; }, 0);
    var html = '<div class="rs" style="padding-bottom:4px">' + (faltan.length
      ? 'Faltan ' + faltan.length + ' por ' + fmt(totalFalta)
      : 'Pagaste todo lo que tiene fecha') + '</div>';
    html += r.items.slice(0, 7).map(function (x, i) {
      var estadoTxt, color = 'var(--muted)';
      if (x.pagado) { estadoTxt = 'Pagado'; color = 'var(--okt)'; }
      else if (!esActual) { estadoTxt = (k < mesActualKey() ? 'Quedó sin pagar' : 'Vence el ' + x.dia); if (k < mesActualKey()) color = 'var(--badt)'; }
      else if (x.dia < hoyD) { estadoTxt = 'Venció el ' + x.dia; color = 'var(--badt)'; }
      else if (x.dia === hoyD) { estadoTxt = 'Vence hoy'; color = 'var(--badt)'; }
      else if (x.dia - hoyD <= 3) { estadoTxt = 'Vence el ' + x.dia + (x.dia - hoyD === 1 ? ' (mañana)' : ''); color = 'var(--warnt, var(--badt))'; }
      else estadoTxt = 'Vence el ' + x.dia;
      var accion = x.pagado ? '<span class="radio on" role="img" aria-label="Pagado">' + ico('check', 14, 3.4) + '</span>'
        : '<button class="fila-chip" type="button" data-vpagar="' + x.tipo + ':' + x.id + '">Pagué</button>';
      return (i ? '<hr class="sep">' : '') + '<div class="row venc-row"><div class="venc-dia"><b>' + x.dia + '</b></div>' +
        '<div class="grow"><div class="rt">' + escapeHtml(x.nombre) + '</div><div class="rs" style="color:' + color + '">' + estadoTxt + (x.tipo === 'cuota' ? ' · cuota' : '') + '</div></div>' +
        '<div class="amt">' + fmt(x.monto) + '</div>' + accion + '</div>';
    }).join('');
    if (r.items.length > 7) html += '<div class="rs" style="padding-top:6px">Y ' + (r.items.length - 7) + ' más.</div>';
    if (r.sinFecha) html += '<div class="rs" style="padding-top:8px">' + r.sinFecha + (r.sinFecha === 1 ? ' pago todavía no tiene' : ' pagos todavía no tienen') + ' día de vencimiento.</div>';
    body.innerHTML = html;
    body.querySelectorAll('[data-vpagar]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-vpagar').split(':'), tipo = p[0], id = p.slice(1).join(':');
        if (tipo === 'cuota') { registrarPago(id); return; }
        var g = ((estado.meses[mesActivo] || {}).gastos || []).find(function (x) { return x.id === id; });
        if (!g) return;
        g.pagado = true; guardar(); render(false);
        toastAccion('Marcaste ' + (g.nombre || 'el gasto') + ' como pagado', 'Deshacer', function () { g.pagado = false; guardar(); render(false); });
      };
    });
  }

  // ---- Qué deuda conviene adelantar ----
  // Con tasas cargadas: la de más interés primero (método avalancha). Sin tasas: la de menor saldo
  // primero (bola de nieve), porque se termina antes y libera su cuota.
  function mesesRestantesDeuda(d) {
    if (d.cuotaActual && d.cuotaTotal) return Math.max(0, d.cuotaTotal - d.cuotaActual);
    var c = Number(d.cuotaMensual) || 0;
    return c > 0 ? Math.ceil((Number(d.saldo) || 0) / c) : 0;
  }
  function renderEstrategiaDeudas() {
    var body = document.getElementById('estrategiaBody'); if (!body) return;
    var lista = estado.deudas.filter(function (d) { return d.activa !== false && (Number(d.saldo) || 0) > 0; });
    var card = document.getElementById('estrategiaCard'), h = document.getElementById('estrategiaH2');
    var mostrar = lista.length >= 1;
    if (card) card.hidden = !mostrar; if (h) h.hidden = !mostrar;
    if (!mostrar) { body.innerHTML = ''; return; }
    var conTasa = lista.filter(function (d) { return Number(d.tasa) > 0; });
    var html;
    if (conTasa.length) {
      var orden = conTasa.slice().sort(function (a, b) { return b.tasa - a.tasa; });
      var top = orden[0], n = mesesRestantesDeuda(top), i = top.tasa / 100 / 12;
      var extra = Math.min(Number(top.cuotaMensual) || Number(top.saldo) || 0, Number(top.saldo) || 0);
      var ahorro = n > 0 ? Math.round(extra * (Math.pow(1 + i, n) - 1)) : 0;
      html = '<div class="estr-top"><div class="rt">Adelantá primero <b>' + escapeHtml(top.nombre) + '</b></div>' +
        '<div class="rs">Es la que más interés te cobra (' + String(top.tasa).replace('.', ',') + '% anual).' +
        (ahorro > 0 ? ' Si le adelantás ' + fmt(extra) + ' te ahorrás unos ' + fmt(Math.round(ahorro / 1000) * 1000) + ' de intereses (estimado).' : '') + '</div></div>';
      if (orden.length > 1) html += '<div class="rs" style="padding-top:8px">Después: ' + orden.slice(1).map(function (d) { return escapeHtml(d.nombre) + ' (' + String(d.tasa).replace('.', ',') + '%)'; }).join(', ') + '.</div>';
      var sinTasa = lista.length - conTasa.length;
      if (sinTasa) html += '<div class="rs" style="padding-top:6px">' + sinTasa + (sinTasa === 1 ? ' deuda no tiene el interés cargado y no entra' : ' deudas no tienen el interés cargado y no entran') + ' en la cuenta.</div>';
    } else {
      var chica = lista.slice().sort(function (a, b) { return (Number(a.saldo) || 0) - (Number(b.saldo) || 0); })[0];
      var nR = mesesRestantesDeuda(chica);
      html = '<div class="estr-top"><div class="rt">Adelantá primero <b>' + escapeHtml(chica.nombre) + '</b></div>' +
        '<div class="rs">Es la que menos te falta (' + fmt(chica.saldo) + '). Al terminarla te quedan libres ' + fmt(chica.cuotaMensual) + ' por mes' +
        (nR > 0 ? ', que hoy pagarías hasta ' + mesKeyLabel(sumarMeses(mesActualKey(), nR - 1)).toLowerCase() : '') + '.</div></div>' +
        '<div class="rs" style="padding-top:8px">Si cargás el interés anual de cada deuda (tocá la tarjeta y Editar), te digo cuál te cuesta más.</div>';
    }
    body.innerHTML = html;
  }

  // ---- Gastos compartidos ----
  // movs: { id, fecha, tipo: 'gasto'|'pase', concepto, monto, pago: 0|1, reparto: 'mitad'|'otro' }
  // saldo > 0: personas[1] le debe a personas[0]; saldo < 0: al revés.
  function compartido() {
    if (!estado.compartido) estado.compartido = { personas: [nombreCortoUsuario() || 'Yo', 'Abi'], movs: [] };
    if (!estado.compartido.movs) estado.compartido.movs = [];
    return estado.compartido;
  }
  function yoIdx() {
    var c = estado.compartido, yo = nombreCortoUsuario();
    if (c && yo && normalizarTexto(c.personas[1] || '') === normalizarTexto(yo)) return 1;
    return 0;
  }
  function saldoCompartido() {
    var c = estado.compartido; if (!c) return 0;
    return (c.movs || []).reduce(function (s, mv) {
      var monto = Number(mv.monto) || 0, signo = mv.pago === 1 ? -1 : 1;
      if (mv.tipo === 'pase') return s + signo * monto;
      return s + signo * (mv.reparto === 'otro' ? monto : monto / 2);
    }, 0);
  }
  function textoSaldo(c, saldo) {
    if (Math.abs(saldo) < 1) return 'Están a mano';
    var di = saldo > 0 ? 1 : 0, ai = 1 - di, me = yoIdx(), m = fmt(Math.abs(saldo));
    if (di === me) return 'Le debés ' + m + ' a ' + escapeHtml(c.personas[ai]);
    if (ai === me) return escapeHtml(c.personas[di]) + ' te debe ' + m;
    return escapeHtml(c.personas[di]) + ' le debe ' + m + ' a ' + escapeHtml(c.personas[ai]);
  }
  function renderCompartido() {
    var body = document.getElementById('compBody'); if (!body) return;
    var c = estado.compartido, otro = c ? c.personas[1 - yoIdx()] : 'Abi';
    var tit = document.getElementById('compTitulo'); if (tit) tit.textContent = 'Gastos con ' + otro;
    var fab = document.getElementById('fabPase'); if (fab) fab.lastChild.textContent = 'Pasé plata a ' + otro;
    var movs = (c && c.movs) || [];
    if (!movs.length) {
      body.innerHTML = '<p class="empty-hint" style="padding:6px 0 10px">Anotá lo que pagan entre los dos y te digo quién le debe a quién.</p>' +
        '<div class="row" style="gap:8px"><button class="btng btn-sm" type="button" id="compAgregar">Agregar gasto compartido</button></div>';
    } else {
      var saldo = saldoCompartido();
      var html = '<div class="comp-saldo" style="color:' + (Math.abs(saldo) < 1 ? 'var(--okt)' : 'var(--text)') + '">' + textoSaldo(c, saldo) + '</div>';
      html += movs.slice().sort(function (a, b) { return String(b.fecha).localeCompare(String(a.fecha)); }).slice(0, 4).map(function (mv, i) {
        var me = yoIdx(), yoPago = mv.pago === me;
        var quien = escapeHtml(c.personas[mv.pago] || ''), otroN = escapeHtml(c.personas[1 - mv.pago] || '');
        var det = mv.tipo === 'pase' ? (yoPago ? 'Le pasaste plata a ' + otroN : quien + ' te pasó plata')
          : (yoPago ? 'Pagaste vos' : 'Pagó ' + quien) + (mv.reparto === 'otro' ? (yoPago ? ', era todo de ' + otroN : ', era todo tuyo') : ', a medias');
        return (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:8px 0"><div class="grow"><div class="rt">' + escapeHtml(mv.concepto || (mv.tipo === 'pase' ? 'Transferencia' : 'Gasto')) + '</div>' +
          '<div class="rs">' + fechaCortaApp(mv.fecha) + ' · ' + det + '</div></div><div class="amt">' + fmt(mv.monto) + '</div>' +
          '<button class="ibtn ibtn-sm" type="button" data-compborrar="' + mv.id + '" aria-label="Borrar">' + ico('x', 16, 2.4) + '</button></div>';
      }).join('');
      if (movs.length > 4) html += '<div class="rs" style="padding-top:4px">Y ' + (movs.length - 4) + ' más.</div>';
      html += '<div class="row" style="gap:8px;padding-top:10px;flex-wrap:wrap"><button class="btng btn-sm" type="button" id="compAgregar">Agregar gasto</button>' +
        '<button class="btng btn-sm" type="button" id="compPase">Pasé plata</button>' +
        (Math.abs(saldo) >= 1 ? '<button class="btng btn-sm" type="button" id="compSaldar">Saldar</button>' : '') + '</div>';
      body.innerHTML = html;
    }
    var bA = document.getElementById('compAgregar'); if (bA) bA.onclick = function () { modalCompartido('gasto'); };
    var bP = document.getElementById('compPase'); if (bP) bP.onclick = function () { modalCompartido('pase'); };
    var bS = document.getElementById('compSaldar'); if (bS) bS.onclick = saldarCompartido;
    body.querySelectorAll('[data-compborrar]').forEach(function (b) {
      b.onclick = function () {
        var cc = compartido(), id = b.getAttribute('data-compborrar');
        var idx = cc.movs.findIndex(function (x) { return x.id === id; }); if (idx < 0) return;
        var quitado = cc.movs.splice(idx, 1)[0];
        guardar(); renderCompartido();
        toastAccion('Borraste ' + (quitado.concepto || 'el movimiento'), 'Deshacer', function () { cc.movs.splice(idx, 0, quitado); guardar(); renderCompartido(); });
      };
    });
  }
  function modalCompartido(tipo) {
    var c = compartido(), yo = yoIdx(), otro = 1 - yo;
    var esPase = tipo === 'pase';
    abrirModal('<h3>' + (esPase ? 'Pasé plata' : 'Gasto compartido') + '</h3>' +
      '<p class="sub">' + (esPase ? 'Una transferencia entre ustedes dos.' : 'Algo que pagó uno de los dos.') + '</p>' +
      '<div class="field"><label>' + (esPase ? 'Nota' : 'Qué fue') + '</label><input id="cConcepto" placeholder="' + (esPase ? 'opcional' : 'Ej: súper del sábado') + '"></div>' +
      '<div class="field"><label>Monto</label><input id="cMonto" inputmode="numeric" placeholder="0"></div>' +
      '<div class="field"><label>' + (esPase ? 'Quién le pasó a quién' : 'Quién pagó') + '</label><select id="cPago">' +
        [yo, otro].map(function (p) { return '<option value="' + p + '">' + escapeHtml(esPase ? c.personas[p] + ' a ' + c.personas[1 - p] : c.personas[p]) + '</option>'; }).join('') +
      '</select></div>' +
      (esPase ? '' : '<div class="field"><label>Cómo se divide</label><select id="cReparto"><option value="mitad">A medias</option><option value="otro">Era todo del otro</option></select></div>') +
      '<div class="field"><label>Nombres</label><div class="field-row" style="margin:0"><input id="cN0" value="' + escapeAttr(c.personas[0]) + '" aria-label="Primera persona"><input id="cN1" value="' + escapeAttr(c.personas[1]) + '" aria-label="Segunda persona"></div></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button><button class="btn btn-primary" id="mOk">Guardar</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    var inM = document.getElementById('cMonto');
    inM.addEventListener('input', function () { inM.value = formatInput(parseNum(inM.value) || ''); });
    (esPase ? inM : document.getElementById('cConcepto')).focus();
    document.getElementById('mOk').onclick = function () {
      var monto = parseNum(inM.value);
      if (!(monto > 0)) { inM.focus(); return; }
      var n0 = document.getElementById('cN0').value.trim(), n1 = document.getElementById('cN1').value.trim();
      if (n0) c.personas[0] = n0; if (n1) c.personas[1] = n1;
      var mv = { id: uid(), fecha: isoHoyApp(), tipo: esPase ? 'pase' : 'gasto', concepto: document.getElementById('cConcepto').value.trim() || null,
        monto: monto, pago: parseInt(document.getElementById('cPago').value, 10) === 1 ? 1 : 0 };
      if (!esPase) mv.reparto = document.getElementById('cReparto').value === 'otro' ? 'otro' : 'mitad';
      c.movs.push(mv);
      guardar(); cerrarModal(); renderCompartido();
      toast('Listo · ' + textoSaldo(c, saldoCompartido()).replace(/&amp;/g, '&'));
    };
  }
  function saldarCompartido() {
    var c = compartido(), saldo = saldoCompartido();
    if (Math.abs(saldo) < 1) return;
    var deudor = saldo > 0 ? 1 : 0;
    var me = yoIdx(), m = fmt(Math.abs(saldo));
    var txt = deudor === me ? 'Le pasás ' + m + ' a ' + escapeHtml(c.personas[1 - deudor]) : escapeHtml(c.personas[deudor]) + ' te pasa ' + m;
    confirmar(txt + ' y quedan a mano.', function () {
      c.movs.push({ id: uid(), fecha: isoHoyApp(), tipo: 'pase', concepto: 'Saldaron', monto: Math.round(Math.abs(saldo)), pago: deudor });
      guardar(); renderCompartido(); toast('Quedaron a mano');
    }, 'Saldar');
  }

  // ---- Metas de ahorro ----
  // { id, nombre, objetivo, fecha: 'YYYY-MM', ahorrado }
  function renderMetas() {
    var body = document.getElementById('metasBody'); if (!body) return;
    var metas = estado.metas || [];
    if (!metas.length) {
      body.innerHTML = '<p class="empty-hint" style="padding:6px 0 10px">Poné un objetivo, por ejemplo el viaje a Mendoza, y te digo cuánto apartar por mes.</p>' +
        '<button class="btng btn-sm" type="button" id="metaNueva">Nueva meta</button>';
    } else {
      var hoyK = mesActualKey();
      body.innerHTML = metas.map(function (mt, i) {
        var obj = Number(mt.objetivo) || 0, ah = Number(mt.ahorrado) || 0, falta = Math.max(0, obj - ah);
        var pct = obj > 0 ? Math.min(100, Math.round(ah / obj * 100)) : 0;
        var meses = mt.fecha ? Math.max(1, mesesEntre(hoyK, mt.fecha) + 1) : 0;
        var detalle = falta <= 0 ? '¡Llegaste! 🎉'
          : (mt.fecha ? (mesesEntre(hoyK, mt.fecha) < 0 ? 'La fecha ya pasó: faltan ' + fmt(falta)
            : 'Apartá ' + fmt(Math.ceil(falta / meses)) + ' por mes hasta ' + mesKeyLabel(mt.fecha).toLowerCase()) : 'Faltan ' + fmt(falta));
        return (i ? '<hr class="sep">' : '') + '<div class="meta-row"><div class="row" style="gap:8px"><button class="grow meta-nombre" type="button" data-metaedit="' + mt.id + '"><span class="rt">' + escapeHtml(mt.nombre) + '</span>' +
          '<span class="rs"> · ' + fmt(ah) + ' de ' + fmt(obj) + '</span></button>' +
          '<button class="fila-chip" type="button" data-metasumar="' + mt.id + '">Sumar</button></div>' +
          '<div class="bar" style="margin:8px 0 6px"><i style="width:' + pct + '%;background:var(--okt)"></i></div>' +
          '<div class="rs">' + pct + '% · ' + detalle + '</div></div>';
      }).join('') + '<div style="padding-top:12px"><button class="btng btn-sm" type="button" id="metaNueva">Nueva meta</button></div>';
    }
    document.getElementById('metaNueva').onclick = function () { modalMeta(null); };
    body.querySelectorAll('[data-metaedit]').forEach(function (b) { b.onclick = function () { modalMeta(b.getAttribute('data-metaedit')); }; });
    body.querySelectorAll('[data-metasumar]').forEach(function (b) { b.onclick = function () { modalSumarMeta(b.getAttribute('data-metasumar')); }; });
  }
  function modalMeta(id) {
    var mt = id ? (estado.metas || []).find(function (x) { return x.id === id; }) : null;
    if (id && !mt) return;
    abrirModal('<h3>' + (mt ? 'Editar meta' : 'Nueva meta de ahorro') + '</h3><p class="sub">Para qué estás juntando plata.</p>' +
      '<div class="field"><label>Nombre</label><input id="mtNombre" placeholder="Ej: Viaje a Mendoza" value="' + escapeAttr(mt ? mt.nombre : '') + '"></div>' +
      '<div class="field-row"><div class="field"><label>Cuánto necesitás</label><input id="mtObj" inputmode="numeric" placeholder="0" value="' + (mt && mt.objetivo ? formatInput(mt.objetivo) : '') + '"></div>' +
      '<div class="field"><label>Para cuándo</label><input id="mtFecha" type="month" placeholder="AAAA-MM" value="' + (mt && mt.fecha ? mt.fecha : '') + '"></div></div>' +
      '<div class="field"><label>Lo que ya tenés juntado</label><input id="mtAh" inputmode="numeric" placeholder="0" value="' + (mt && mt.ahorrado ? formatInput(mt.ahorrado) : '') + '"></div>' +
      '<div class="modal-actions">' + (mt ? '<button class="btn btn-ghost" id="mBorrar">Borrar</button>' : '<button class="btn btn-ghost" id="mCancel">Cancelar</button>') +
      '<button class="btn btn-primary" id="mOk">Guardar</button></div>');
    ['mtObj', 'mtAh'].forEach(function (k) { var el = document.getElementById(k); el.addEventListener('input', function () { el.value = formatInput(parseNum(el.value) || ''); }); });
    var bc = document.getElementById('mCancel'); if (bc) bc.onclick = cerrarModal;
    var bb = document.getElementById('mBorrar');
    if (bb) bb.onclick = function () {
      var idx = estado.metas.indexOf(mt); estado.metas.splice(idx, 1);
      guardar(); cerrarModal(); renderMetas();
      toastAccion('Borraste la meta ' + mt.nombre, 'Deshacer', function () { estado.metas.splice(idx, 0, mt); guardar(); renderMetas(); });
    };
    document.getElementById('mtNombre').focus();
    document.getElementById('mOk').onclick = function () {
      var nombre = document.getElementById('mtNombre').value.trim(), obj = parseNum(document.getElementById('mtObj').value);
      if (!nombre) { document.getElementById('mtNombre').focus(); return; }
      if (!(obj > 0)) { document.getElementById('mtObj').focus(); return; }
      var f = document.getElementById('mtFecha').value;
      var datos = { nombre: nombre, objetivo: obj, fecha: /^\d{4}-\d{2}$/.test(f) ? f : null, ahorrado: parseNum(document.getElementById('mtAh').value) || 0 };
      if (mt) Object.assign(mt, datos);
      else { if (!estado.metas) estado.metas = []; datos.id = uid(); estado.metas.push(datos); }
      guardar(); cerrarModal(); renderMetas(); toast(mt ? 'Meta actualizada' : 'Meta creada');
    };
  }
  function modalSumarMeta(id) {
    var mt = (estado.metas || []).find(function (x) { return x.id === id; }); if (!mt) return;
    var puedeCargar = mesActivo === mesActualKey();
    abrirModal('<h3>Sumar a ' + escapeHtml(mt.nombre) + '</h3><p class="sub">Llevás ' + fmt(mt.ahorrado || 0) + ' de ' + fmt(mt.objetivo) + '.</p>' +
      '<div class="field"><label>Cuánto apartaste</label><input id="msMonto" inputmode="numeric" placeholder="0"></div>' +
      (puedeCargar ? '<label class="check-row"><input type="checkbox" id="msCargar" checked> Cargarlo también en Ahorro de este mes</label>' : '') +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button><button class="btn btn-primary" id="mOk">Sumar</button></div>');
    var inM = document.getElementById('msMonto');
    inM.addEventListener('input', function () { inM.value = formatInput(parseNum(inM.value) || ''); });
    inM.focus();
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('mOk').onclick = function () {
      var monto = parseNum(inM.value); if (!(monto > 0)) { inM.focus(); return; }
      mt.ahorrado = (Number(mt.ahorrado) || 0) + monto;
      var ck = document.getElementById('msCargar');
      if (ck && ck.checked) registrarCompra('ahorro', monto, 'Meta: ' + mt.nombre, null, isoHoyApp(), null, { origen: 'manual' });
      guardar(); cerrarModal(); render(false);
      toast(mt.ahorrado >= mt.objetivo ? '¡Llegaste a la meta ' + mt.nombre + '! 🎉' : 'Sumaste ' + fmt(monto) + ' a ' + mt.nombre);
    };
  }

  // ---- Resumen del mes que cerró (sin IA: reglas simples, sin costo) ----
  // Se ve en Inicio la primera semana del mes y se cierra con "Listo".
  function resumenMesAnterior() {
    var hoyK = mesActualKey(), k = mesAnteriorKey(hoyK), m = estado.meses[k];
    if (!m) return null;
    var ing = totalIngresos(k), gas = totalConsumo(k), cuotas = cuotasPagadas(k), ahorro = totalAhorro(k);
    if (!(ing > 0 || gas > 0)) return null;
    var lineas = [];
    var queda = balanceMes(k);
    lineas.push('Entraron ' + fmt(ing) + ', gastaste ' + fmt(gas) + (cuotas ? ' y pagaste ' + fmt(cuotas) + ' de cuotas' : '') +
      (ahorro ? '. Apartaste ' + fmt(ahorro) + ' en ahorro' : '') + '. ' + (queda >= 0 ? 'Te sobraron ' + fmt(queda) : 'Te faltaron ' + fmt(-queda)) + '.');
    var ant = mesAnteriorKey(k);
    var a = gastosPorCategoria(k), b = estado.meses[ant] ? gastosPorCategoria(ant) : null;
    if (b) {
      var gasAnt = totalConsumo(ant);
      if (gasAnt > 0) {
        var pct = Math.round((gas - gasAnt) / gasAnt * 100);
        lineas.push(Math.abs(pct) < 3 ? 'Gastaste casi lo mismo que en ' + nombreMesMin(ant) + '.'
          : 'Gastaste ' + Math.abs(pct) + '% ' + (pct > 0 ? 'más' : 'menos') + ' que en ' + nombreMesMin(ant) + '.');
      }
      var cambios = CATEGORIAS.filter(function (c) { return c.id !== 'ahorro'; })
        .map(function (c) { return { c: c, dif: (a[c.id] || 0) - (b[c.id] || 0) }; })
        .filter(function (x) { return Math.abs(x.dif) > 0; })
        .sort(function (x, y) { return Math.abs(y.dif) - Math.abs(x.dif); }).slice(0, 2);
      if (cambios.length) lineas.push('Lo que más cambió: ' + cambios.map(function (x) {
        return getCatNombre(x.c.id) + ' (' + (x.dif > 0 ? '+' : '-') + fmt(Math.abs(x.dif)) + ')';
      }).join(' y ') + '.');
    }
    // Consejo: la categoría que más se pasó del presupuesto, o la que más creció
    var consejo = '';
    var pres = estado.presupuestos || {};
    var pasadas = Object.keys(pres).filter(function (c) { return pres[c] > 0 && (a[c] || 0) > pres[c]; })
      .sort(function (x, y) { return ((a[y] || 0) - pres[y]) - ((a[x] || 0) - pres[x]); });
    if (pasadas.length) consejo = 'Te pasaste ' + fmt((a[pasadas[0]] || 0) - pres[pasadas[0]]) + ' en ' + getCatNombre(pasadas[0]) + '. Este mes probá ponerle un tope por semana.';
    else if (queda > 0 && !ahorro) consejo = 'Te sobró plata y no apartaste nada: si separás una parte apenas cobrás, no se va en el día a día.';
    else if (queda < 0) consejo = 'Gastaste más de lo que entró. Mirá Gastos fijos y suscripciones en Análisis para ver qué se puede recortar.';
    return { k: k, lineas: lineas, consejo: consejo };
  }
  function renderResumenMes() {
    var card = document.getElementById('resumenMesCard'); if (!card) return;
    var hoy = new Date(), r = (hoy.getDate() <= 7 && mesActivo === mesActualKey()) ? resumenMesAnterior() : null;
    var visto = null; try { visto = localStorage.getItem('mfResumenMesVisto'); } catch (e) {}
    if (!r || visto === r.k) { card.hidden = true; return; }
    card.hidden = false;
    document.getElementById('resumenMesTit').textContent = 'Cómo te fue en ' + nombreMesMin(r.k);
    document.getElementById('resumenMesBody').innerHTML = r.lineas.map(function (l) { return '<p class="resmes-l">' + escapeHtml(l) + '</p>'; }).join('') +
      (r.consejo ? '<p class="resmes-l resmes-tip"><b>Consejo:</b> ' + escapeHtml(r.consejo) + '</p>' : '');
    document.getElementById('resumenMesOk').onclick = function () {
      try { localStorage.setItem('mfResumenMesVisto', r.k); } catch (e) {}
      card.hidden = true;
    };
  }

  // ---- Gastos en pesos de hoy (ajustados por una inflación mensual que carga el usuario) ----
  function renderInflacion() {
    var body = document.getElementById('inflacionBody'); if (!body) return;
    var ipc = Number(estado.ipcMensual) || 0;
    var hoyK = mesActualKey();
    var keys = mesesOrdenados().filter(function (k) { return k <= hoyK && totalConsumo(k) > 0; }).slice(-6);
    var btn = '<button class="btng btn-sm" type="button" id="ipcBtn">' + (ipc ? 'Cambiar inflación (' + String(ipc).replace('.', ',') + '% por mes)' : 'Cargar inflación mensual') + '</button>';
    if (!ipc) {
      body.innerHTML = '<p class="empty-hint" style="padding:4px 0 10px">Cargá la inflación mensual (el último dato del INDEC, por ejemplo) y te muestro tus gastos de cada mes en pesos de hoy, para saber si gastás más o es la suba de precios.</p>' + btn;
    } else if (keys.length < 2) {
      body.innerHTML = '<p class="empty-hint" style="padding:4px 0 10px">Hacen falta al menos dos meses con gastos para comparar.</p>' + btn;
    } else {
      var filas = keys.map(function (k) {
        var nom = totalConsumo(k), n = Math.max(0, mesesEntre(k, hoyK));
        return { k: k, nom: nom, hoy: nom * Math.pow(1 + ipc / 100, n) };
      });
      var max = Math.max.apply(null, filas.map(function (f) { return f.hoy; }));
      var ult = filas[filas.length - 1], prev = filas[filas.length - 2];
      var real = prev.hoy > 0 ? Math.round((ult.hoy - prev.hoy) / prev.hoy * 100) : 0;
      var enCurso = ult.k === hoyK;
      var html = '<div class="rs" style="padding-bottom:8px">' + (enCurso
        ? mesKeyLabel(ult.k) + ' sigue en curso, así que todavía va a subir.'
        : 'En pesos de hoy, ' + nombreMesMin(ult.k) + ' te salió ' + (Math.abs(real) < 2 ? 'casi igual que ' : Math.abs(real) + '% ' + (real > 0 ? 'más caro que ' : 'más barato que ')) + nombreMesMin(prev.k) + '.') + '</div>';
      html += filas.map(function (f) {
        return '<div class="infl-row"><span class="infl-mes">' + mesKeyLabel(f.k).split(' ')[0].slice(0, 3) + '</span>' +
          '<div class="bar grow"><i style="width:' + Math.round(f.hoy / max * 100) + '%;background:var(--accent)"></i></div>' +
          '<span class="infl-val"><b>' + fmt(f.hoy) + '</b><br><span class="rs">' + (f.k === hoyK ? 'en curso' : 'eran ' + fmt(f.nom)) + '</span></span></div>';
      }).join('');
      body.innerHTML = html + '<p class="note" style="margin:8px 0 10px">Sin ahorro ni cuotas. Es una estimación con la misma inflación para todos los meses.</p>' + btn;
    }
    document.getElementById('ipcBtn').onclick = function () {
      abrirModal('<h3>Inflación mensual</h3><p class="sub">El porcentaje de suba de precios de un mes. Se usa solo para esta comparación.</p>' +
        '<div class="field"><label>Porcentaje por mes</label><input id="ipcIn" inputmode="decimal" placeholder="Ej: 2,5" value="' + (ipc ? String(ipc).replace('.', ',') : '') + '"></div>' +
        '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">' + (ipc ? 'Quitar' : 'Cancelar') + '</button><button class="btn btn-primary" id="mOk">Guardar</button></div>');
      document.getElementById('ipcIn').focus();
      document.getElementById('mCancel').onclick = function () {
        if (ipc) { delete estado.ipcMensual; guardar(); renderInflacion(); }
        cerrarModal();
      };
      document.getElementById('mOk').onclick = function () {
        var v = parseFloat(String(document.getElementById('ipcIn').value || '').replace(/[^0-9,.]/g, '').replace(',', '.'));
        if (!(v > 0 && v < 100)) { document.getElementById('ipcIn').focus(); return; }
        estado.ipcMensual = Math.round(v * 100) / 100; guardar(); cerrarModal(); renderInflacion();
      };
    };
  }

  function renderFuncionesNuevas() {
    renderVencimientos();
    renderMetas();
    renderCompartido();
    renderResumenMes();
    renderEstrategiaDeudas();
  }

  // ---- Página de Historial (movimientos de todos los meses, con filtros) ----
  var histLimite = 80; // filas que se dibujan de entrada; "Ver más" suma de a 80
  var ORIGEN_LABEL = { 'atajo-ios': 'Atajo iPhone', 'mercadopago': 'Mercado Pago', 'android-notif': 'Android', 'detector-android': 'Android', 'manual': 'App', '': 'App' };
  function origenDe(mv) { var o = mv.origen || ''; return Object.prototype.hasOwnProperty.call(ORIGEN_LABEL, o) ? ORIGEN_LABEL[o] : o; }

  // Todo lo que pasó por la plata: compras + ingresos + cuotas pagadas + lo cargado a mano en Gastos
  // (fijos como el alquiler). Solo hasta el mes actual: los meses futuros traen filas fijas copiadas.
  function registrosHistorial() {
    var out = todosLosMovimientos().map(function (r) { r.tipo = 'compra'; return r; });
    var hoyK = mesActualKey();
    mesesOrdenados().forEach(function (k) {
      if (k > hoyK) return;
      var m = estado.meses[k];
      (m.ingresos || []).forEach(function (i) {
        if (!(Number(i.monto) > 0)) return;
        out.push({ tipo: 'ingreso', mesKey: k, mv: { id: i.id, fecha: i.fecha || '', nombre: i.nombre || 'Ingreso', monto: Number(i.monto) } });
      });
      var pagos = m.deudasPagadas || {};
      Object.keys(pagos).forEach(function (id) {
        var d = estado.deudas.find(function (x) { return x.id === id; });
        var monto = Number(pagos[id] && pagos[id].monto) || (d ? Number(d.cuotaMensual) || 0 : 0);
        out.push({ tipo: 'cuota', mesKey: k, mv: { id: 'pago-' + id, fecha: (pagos[id] && pagos[id].fecha) || '', nombre: d ? d.nombre : 'Cuota', monto: monto } });
      });
      // Filas de Gastos que no son la acumuladora de la categoría: se muestra lo que no figura ya como compra
      var porFila = {};
      (m.movimientos || []).forEach(function (mv) { porFila[mv.filaId] = (porFila[mv.filaId] || 0) + (Number(mv.monto) || 0); });
      (m.gastos || []).forEach(function (g) {
        if (g.bot || g.nombre === nombreAcumulador(g.categoria)) return;
        var resto = (Number(g.monto) || 0) - (porFila[g.id] || 0);
        if (resto <= 0) return;
        out.push({ tipo: 'fijo', mesKey: k, mv: { id: g.id, fecha: g.fecha || '', nombre: g.nombre || 'Gasto', categoria: g.categoria, monto: resto } });
      });
    });
    out.forEach(function (r) { r.orden = r.mv.fecha || (r.mesKey + '-00'); });
    out.sort(function (a, b) {
      if (a.orden !== b.orden) return a.orden < b.orden ? 1 : -1;
      return (b.seq || 0) - (a.seq || 0);
    });
    return out;
  }

  function poblarFiltrosHistorial() {
    var selMes = document.getElementById('histFiltroMes');
    var selCat = document.getElementById('histFiltroCat');
    if (selCat && !selCat.dataset.built) {
      selCat.innerHTML = '<option value="">Todas las categorías</option>' + CATEGORIAS.map(function (c) {
        return '<option value="' + c.id + '">' + c.icon + ' ' + escapeHtml(getCatNombre(c.id)) + '</option>';
      }).join('');
      selCat.dataset.built = '1';
    }
    if (selMes) {
      var actual = selMes.value;
      var metas = mesesOrdenados().slice().reverse().map(function (k) {
        return '<option value="' + k + '">' + mesKeyLabel(k) + '</option>';
      }).join('');
      selMes.innerHTML = '<option value="">Todos los meses</option>' + metas;
      if (actual && mesesOrdenados().indexOf(actual) !== -1) selMes.value = actual;
    }
    // Origen y persona: el filtro aparece solo si hay más de un valor para elegir
    var origenes = {}, personas = {};
    todosLosMovimientos().forEach(function (r) {
      origenes[origenDe(r.mv)] = true;
      if (r.mv.por) personas[r.mv.por] = true;
    });
    function armar(id, valores, todos) {
      var sel = document.getElementById(id);
      if (!sel) return;
      var lista = Object.keys(valores).sort();
      var wrap = sel.parentNode;
      if (lista.length < 2) { wrap.style.display = 'none'; sel.value = ''; return; }
      wrap.style.display = '';
      var actual = sel.value;
      sel.innerHTML = '<option value="">' + todos + '</option>' + lista.map(function (v) {
        return '<option value="' + escapeAttr(v) + '">' + escapeHtml(v) + '</option>';
      }).join('');
      if (actual && lista.indexOf(actual) !== -1) sel.value = actual;
    }
    armar('histFiltroOrigen', origenes, 'Cargado desde…');
    armar('histFiltroPor', personas, 'Todas las personas');
  }

  function renderHistorial() {
    poblarFiltrosHistorial();
    var body = document.getElementById('historialBody');
    if (!body) return;
    function val(id) { return ((document.getElementById(id) || {}).value || ''); }
    var filtroMes = val('histFiltroMes');
    var filtroCat = val('histFiltroCat');
    var filtroTipo = val('histFiltroTipo') || 'todo';
    var filtroOrigen = val('histFiltroOrigen');
    var filtroPor = val('histFiltroPor');
    var texto = val('histBuscar').trim().toLowerCase();

    var lista = registrosHistorial().filter(function (r) {
      var mv = r.mv;
      if (filtroTipo !== 'todo' && r.tipo !== filtroTipo) return false;
      if (filtroMes && r.mesKey !== filtroMes) return false;
      if (filtroCat && mv.categoria !== filtroCat) return false;
      if ((filtroOrigen || filtroPor) && r.tipo !== 'compra') return false;
      if (filtroOrigen && origenDe(mv) !== filtroOrigen) return false;
      if (filtroPor && mv.por !== filtroPor) return false;
      if (texto) {
        var hay = [mv.fila, mv.nota, mv.nombre, mv.categoria].concat(mv.items ? mv.items.map(function (i) { return i.nombre; }) : [])
          .join(' ').toLowerCase();
        if (hay.indexOf(texto) === -1) return false;
      }
      return true;
    });

    var orden = val('histOrden') || 'reciente';
    if (orden === 'lejana') lista.reverse();
    else if (orden === 'mayor') lista.sort(function (a, b) { return (Number(b.mv.monto) || 0) - (Number(a.mv.monto) || 0); });
    else if (orden === 'menor') lista.sort(function (a, b) { return (Number(a.mv.monto) || 0) - (Number(b.mv.monto) || 0); });

    var salio = 0, entro = 0;
    lista.forEach(function (r) { if (r.tipo === 'ingreso') entro += Number(r.mv.monto) || 0; else salio += Number(r.mv.monto) || 0; });
    var resumen = [];
    if (salio) resumen.push('salieron ' + fmt(salio));
    if (entro) resumen.push('entraron ' + fmt(entro));
    document.getElementById('historialTotal').textContent = lista.length
      ? (lista.length + (lista.length === 1 ? ' registro' : ' registros') + (resumen.length ? ' · ' + resumen.join(' · ') : ''))
      : '';

    if (!lista.length) {
      body.innerHTML = '<p class="empty-hint">No hay movimientos que coincidan. Cargá una compra desde <b>＋ Agregar gasto</b> o desde el bot de Telegram y aparecen acá 📲</p>';
      return;
    }
    var hayMasPersonas = false;
    (function () { var vistos = {}; lista.forEach(function (r) { if (r.mv.por) vistos[r.mv.por] = 1; }); hayMasPersonas = Object.keys(vistos).length > 1; })();
    function filaMovimientoHTML(r, conFecha) {
      var mv = r.mv;
      var fechaTxt = conFecha ? ((mv.fecha ? fechaCortaApp(mv.fecha) : mesKeyLabel(r.mesKey)) + ' · ') : '';
      if (r.tipo !== 'compra') {
        var ing = r.tipo === 'ingreso';
        var tile = ing
          ? '<span class="tile ct3"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span>'
          : (r.tipo === 'cuota'
            ? '<span class="tile ct8"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/></svg></span>'
            : tileCat(mv.categoria));
        var tipoTxt = ing ? 'Ingreso' : (r.tipo === 'cuota' ? 'Cuota pagada' : 'Cargado en Gastos · ' + escapeHtml(getCatNombre(mv.categoria)));
        return '<div class="hist-row hist-otro">' + tile +
          '<div class="h-desc"><div class="rt">' + escapeHtml(mv.nombre) + '</div><div class="rs">' + fechaTxt + tipoTxt + '</div></div>' +
          '<div class="amt' + (ing ? ' txt-ok' : '') + '">' + (ing ? '+ ' : '- ') + fmt(mv.monto) + '</div></div>';
      }
      var desc = mv.fila || mv.nota || (mv.items && mv.items.length ? mv.items.map(function (i) { return i.nombre; }).join(', ') : 'Compra');
      var sub = [];
      if (mv.nota && mv.nota !== desc) sub.push(escapeHtml(mv.nota));
      if (mv.items && mv.items.length > 1) sub.push(escapeHtml(mv.items.map(function (i) { return i.nombre; }).join(' · ')));
      var detItems = sub.length ? '<span class="h-items">' + sub.join(' — ') + '</span>' : '';
      return '<div class="hist-row" data-mv="' + mv.id + '" data-mes="' + r.mesKey + '" title="Tocá para editar" role="button" tabindex="0">' +
        tileCat(mv.categoria) +
        '<div class="h-desc"><div class="rt">' + escapeHtml(desc) + '</div><div class="rs">' + fechaTxt + escapeHtml(getCatNombre(mv.categoria)) +
        (hayMasPersonas && mv.por ? ' · ' + escapeHtml(mv.por) : '') +
        (mv.origen ? ' <span class="via-tag" title="Registrado desde el celular">' + ico('phone', 12, 2.4) + escapeHtml(mv.dispositivo || (mv.origen === 'detector-android' ? 'Android' : origenDe(mv))) + '</span>' : '') + '</div>' + detItems + '</div>' +
        '<div class="amt">- ' + fmt(mv.monto) + '</div>' +
        '<button class="del" data-delmov="' + mv.id + '" data-delmes="' + r.mesKey + '" title="Eliminar del historial" aria-label="Eliminar movimiento">' + ico('trash', 17) + '</button></div>';
    }
    var visibles = lista.slice(0, histLimite);
    var html = '';
    if (orden === 'reciente' || orden === 'lejana') {
      // Agrupado por día (lo que no tiene día, como un sueldo o el alquiler, va como "del mes")
      var grupos = [], porClave = {};
      visibles.forEach(function (r) {
        var clave = r.mv.fecha || ('mes:' + r.mesKey);
        if (!porClave[clave]) { porClave[clave] = { fecha: r.mv.fecha, mesKey: r.mesKey, filas: [], sale: 0, entra: 0 }; grupos.push(porClave[clave]); }
        var g = porClave[clave];
        g.filas.push(r);
        if (r.tipo === 'ingreso') g.entra += Number(r.mv.monto) || 0; else g.sale += Number(r.mv.monto) || 0;
      });
      grupos.forEach(function (g) {
        var tot = g.sale ? fmt(g.sale) : '+ ' + fmt(g.entra);
        var etiqueta = g.fecha ? etiquetaDia(g.fecha) : (mesKeyLabel(g.mesKey) + ' · del mes');
        html += '<div class="dia-grp"><div class="dia-head sub"><span>' + etiqueta + '</span><span>' + tot + '</span></div>' +
          '<div class="card hist-list">' + g.filas.map(function (r) { return filaMovimientoHTML(r, false); }).join('') + '</div></div>';
      });
    } else {
      html = '<div class="card hist-list">' + visibles.map(function (r) { return filaMovimientoHTML(r, true); }).join('') + '</div>';
    }
    if (lista.length > visibles.length) {
      var faltan = lista.length - visibles.length;
      html += '<button class="btn btn-ghost hist-mas" id="histVerMas" type="button">Ver más (' + faltan + (faltan === 1 ? ' restante' : ' restantes') + ')</button>';
    }
    body.innerHTML = html;
    var mas = document.getElementById('histVerMas');
    if (mas) mas.onclick = function () { histLimite += 80; renderHistorial(); };
    body.querySelectorAll('[data-delmov]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        eliminarMovimiento(b.getAttribute('data-delmov'), b.getAttribute('data-delmes'));
      });
    });
    body.querySelectorAll('.hist-row[data-mv]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        modalEditarMovimiento(tr.getAttribute('data-mv'), tr.getAttribute('data-mes'));
      });
    });
  }

  // Deja cambiar categoría, fila, monto o nota de un movimiento ya cargado —
  // saca el monto viejo de la fila donde estaba y lo suma a la fila nueva
  // (existente o creada en el momento), sin tener que borrar y recargar.
  function modalEditarMovimiento(id, mesKey) {
    var m = estado.meses[mesKey];
    if (!m) return;
    var mv = (m.movimientos || []).find(function (x) { return x.id === id; });
    if (!mv) return;
    var opciones = CATEGORIAS.map(function (c) {
      var sel = (c.id === mv.categoria) ? ' selected' : '';
      return '<option value="' + c.id + '"' + sel + '>' + c.icon + '  ' + escapeHtml(getCatNombre(c.id)) + '</option>';
    }).join('');
    abrirModal('<h3>Editar movimiento</h3><p class="sub">Cambiá la categoría, la fila, el monto o la nota.</p>' +
      '<div class="field"><label>Concepto / nota</label><input id="emNota" value="' + escapeAttr(mv.nota || '') + '"></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>Monto</label><input id="emMonto" inputmode="text" value="' + formatInput(mv.monto) + '"></div>' +
        '<div class="field"><label>Categoría</label><select id="emCat">' + opciones + '</select></div>' +
      '</div>' +
      selectorFilaHTML('em') +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">Guardar cambios</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;

    // Fila: desplegable con las filas de la categoría (deja elegida la actual) + "Nueva fila…"
    poblarSelectorFila('em', m, mv.categoria, mv.filaId);
    document.getElementById('emCat').addEventListener('change', function () { poblarSelectorFila('em', m, document.getElementById('emCat').value); });
    document.getElementById('emFila').addEventListener('change', function () { actualizarFilaNueva('em'); });

    document.getElementById('mOk').onclick = function () {
      var nuevaCat = document.getElementById('emCat').value;
      var nuevoMonto = evalMonto(document.getElementById('emMonto').value);
      var nuevaNota = document.getElementById('emNota').value.trim();
      if (!nuevoMonto) { document.getElementById('emMonto').focus(); return; }
      aplicarEdicionMovimiento(mesKey, mv, nuevaCat, leerSelectorFila('em', nuevaCat), nuevoMonto, nuevaNota);
      guardar();
      if (mesKey === mesActivo) actualizarCalculos();
      cerrarModal();
      renderHistorial();
      toast('Movimiento actualizado');
    };
  }

  // Cambia categoría/fila/monto/nota de un movimiento: saca el monto viejo de su fila y lo suma a la nueva
  // (la usan el modal de edición y el asistente). No guarda ni redibuja: eso lo hace quien la llama.
  function aplicarEdicionMovimiento(mesKey, mv, nuevaCat, filaSel, nuevoMonto, nuevaNota) {
    var m = estado.meses[mesKey];
    var filaVieja = (m.gastos || []).find(function (g) { return g.id === mv.filaId; })
      || (m.gastos || []).filter(function (g) { return g.categoria === mv.categoria; })
        .find(function (g) { return g.bot || g.nombre === nombreAcumulador(mv.categoria); });
    if (filaVieja) filaVieja.monto = Math.max(0, (Number(filaVieja.monto) || 0) - (Number(mv.monto) || 0));
    var filaNueva = resolverFila(m, nuevaCat, filaSel);
    filaNueva.monto = (Number(filaNueva.monto) || 0) + nuevoMonto;
    mv.categoria = nuevaCat;
    mv.filaId = filaNueva.id;
    mv.fila = filaNueva.nombre;
    mv.monto = nuevoMonto;
    mv.nota = nuevaNota || null;
  }

  function eliminarMovimiento(id, mesKey) {
    var m = estado.meses[mesKey];
    if (!m) return;
    var mv = (m.movimientos || []).find(function (x) { return x.id === id; });
    if (!mv) return;
    // restamos el monto de la fila donde se había sumado (si sigue existiendo)
    var fila = (m.gastos || []).find(function (g) { return g.id === mv.filaId; })
      || (m.gastos || []).filter(function (g) { return g.categoria === mv.categoria; })
        .find(function (g) { return g.bot || g.nombre === nombreAcumulador(mv.categoria); });
    var restado = 0;
    if (fila) {
      var antes = Number(fila.monto) || 0;
      fila.monto = Math.max(0, antes - (Number(mv.monto) || 0));
      restado = antes - fila.monto;
    }
    var idx = m.movimientos.indexOf(mv);
    var filaId = fila ? fila.id : null;
    m.movimientos = m.movimientos.filter(function (x) { return x.id !== id; });
    guardar();
    if (mesKey === mesActivo) actualizarCalculos();
    renderHistorial();
    toastAccion('Movimiento eliminado', 'Deshacer', function () {
      var mm = estado.meses[mesKey];
      if (!mm) return;
      if (!mm.movimientos) mm.movimientos = [];
      if (mm.movimientos.some(function (x) { return x.id === mv.id; })) return;
      mm.movimientos.splice(Math.max(0, Math.min(idx, mm.movimientos.length)), 0, mv);
      if (restado) {
        var f = (mm.gastos || []).find(function (g) { return g.id === filaId; }) || resolverFila(mm, mv.categoria, { nombre: mv.fila });
        f.monto = (Number(f.monto) || 0) + restado;
        mv.filaId = f.id; mv.fila = f.nombre;
      }
      guardar();
      if (mesKey === mesActivo) actualizarCalculos();
      renderHistorial();
      toast('Listo, lo volví a poner');
    });
  }

  // ============================================================
  //  Página de Analíticas (flujo de caja, presupuestos, simulador)
  // ============================================================
  function renderAnaliticas() {
    renderAnaKpis();
    renderFlujoCaja();
    renderGastoDias();
    renderPresupuestos();
    renderSimulador();
    renderUltimosMovimientos();
    renderRecurrentes();
    renderEficiencia();
    renderPendientes();
    renderComparacionMeses();
    renderInflacion();
  }

  // Los dos números clave de arriba de Análisis: lo que te queda y el gasto promedio por día
  function renderAnaKpis() {
    var ing = totalIngresos(mesActivo), bal = balanceReal(mesActivo);
    var diasMes = diasDelMes(mesActivo);
    var esActual = mesActivo === mesActualKey();
    var dias = esActual ? Math.max(1, new Date().getDate()) : diasMes;
    var elBal = document.getElementById('anaBal'); if (!elBal) return;
    elBal.textContent = (bal < 0 ? '-' : '') + fmt(Math.abs(bal));
    elBal.style.color = bal >= 0 ? 'var(--okt)' : 'var(--badt)';
    var faltan = cuotasPendientesMes(mesActivo);
    document.getElementById('anaBalSub').textContent = ing > 0
      ? Math.round((bal / ing) * 100) + '% del ingreso' + (faltan.total > 0 ? ', ya descontadas las cuotas' : '')
      : 'Sin ingresos cargados';
    // Promedio por día: solo el día a día (compras), sin alquiler, servicios ni otros fijos, ni ahorro
    var variable = movsConsumo(mesActivo).reduce(function (s, mv) { return s + (Number(mv.monto) || 0); }, 0);
    document.getElementById('anaProm').textContent = fmt(variable / dias);
    var pr = pronosticoMes(mesActivo);
    document.getElementById('anaPromSub').textContent = 'en compras, sin fijos · ' + dias + (dias === 1 ? ' día' : ' días') +
      (pr && pr.restantes > 0 && pr.variable > 0 ? ' · a fin de mes te quedarían ' + (pr.finMes < 0 ? '-' : '') + fmt(Math.abs(pr.finMes)) : '');
  }

  // Qué categoría subió o bajó contra el mes anterior (mismo período si el mes está en curso no se compara: se avisa)
  function renderComparacionMeses() {
    var body = document.getElementById('compMesesBody'); if (!body) return;
    var ant = mesAnteriorKey(mesActivo);
    if (!estado.meses[ant]) { body.innerHTML = '<p class="empty-hint">Hace falta el mes anterior cargado para comparar.</p>'; return; }
    var a = gastosPorCategoria(mesActivo), b = gastosPorCategoria(ant);
    var enCurso = mesActivo === mesActualKey(), hoyD = new Date().getDate();
    if (enCurso) {
      // mes en curso: el mes pasado se mide hasta el mismo día, para comparar parejo
      (estado.meses[ant].movimientos || []).forEach(function (mv) {
        var d = parseInt(String(mv.fecha || '').split('-')[2], 10);
        if (d > hoyD && b[mv.categoria] != null) b[mv.categoria] = Math.max(0, b[mv.categoria] - (Number(mv.monto) || 0));
      });
    }
    var filas = CATEGORIAS.map(function (c) { return { c: c, ahora: a[c.id] || 0, antes: b[c.id] || 0 }; })
      .filter(function (f) { return f.ahora || f.antes; })
      .map(function (f) { f.dif = f.ahora - f.antes; return f; })
      .sort(function (x, y) { return Math.abs(y.dif) - Math.abs(x.dif); });
    if (!filas.length) { body.innerHTML = '<p class="empty-hint">No hay gastos para comparar.</p>'; return; }
    var html = '<div class="rs" style="padding-bottom:6px">' + mesKeyLabel(mesActivo) + ' contra ' + mesKeyLabel(ant) +
      (enCurso ? ', los dos hasta el día ' + hoyD : '') + '</div>';
    html += filas.slice(0, 6).map(function (f, i) {
      var sube = f.dif > 0, pct = f.antes > 0 ? Math.round(Math.abs(f.dif) / f.antes * 100) : null;
      var color = f.dif === 0 ? 'var(--muted)' : (sube ? 'var(--badt)' : 'var(--okt)');
      var txt = f.dif === 0 ? 'igual' : (sube ? '+' : '-') + fmt(Math.abs(f.dif)) + (pct !== null ? ' (' + (sube ? '+' : '-') + pct + '%)' : ' (nuevo)');
      return (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:9px 0">' + tileCat(f.c.id) +
        '<div class="grow"><div class="rt">' + escapeHtml(getCatNombre(f.c.id)) + '</div><div class="rs">' + fmt(f.ahora) + ' ahora · ' + fmt(f.antes) + ' antes</div></div>' +
        '<div class="amt" style="color:' + color + ';font-size:13px">' + txt + '</div></div>';
    }).join('');
    body.innerHTML = html;
  }

  // Gastos que se repiten mes a mes (mismo nombre + monto parecido, sin IA).
  // Compara el mes activo contra el anterior — cubre el caso típico de alquiler,
  // servicios fijos, suscripciones, etc. que se copian de un mes al siguiente.
  function detectarRecurrentes() {
    var keys = mesesOrdenados();
    var idx = keys.indexOf(mesActivo);
    if (idx < 1) return [];
    var actual = (estado.meses[mesActivo].gastos || []);
    var anterior = (estado.meses[keys[idx - 1]].gastos || []);
    var out = [];
    actual.forEach(function (g) {
      if (!g.nombre || !g.monto || g.categoria === 'ahorro') return;   // el ahorro no es un gasto que se repite
      var match = anterior.find(function (p) {
        return p.nombre === g.nombre && Math.abs(p.monto - g.monto) <= Math.max(g.monto * 0.15, 1);
      });
      if (match) out.push(g);
    });
    return out.sort(function (a, b) { return b.monto - a.monto; }).slice(0, 6);
  }
  // Suscripciones y pagos que se repiten dentro de los movimientos (mismo comercio o nota, monto parecido,
  // en al menos 2 de los últimos 3 meses). Ej.: Netflix, Spotify, el gimnasio pagado con Mercado Pago.
  function detectarSuscripciones() {
    var keys = mesesOrdenados(), idx = keys.indexOf(mesActivo);
    if (idx < 1) return [];
    var ventana = keys.slice(Math.max(0, idx - 2), idx + 1);
    var grupos = {};
    ventana.forEach(function (k) {
      (estado.meses[k].movimientos || []).forEach(function (mv) {
        if (mv.categoria === 'ahorro') return;
        // el concepto: la fila si es propia (ej. "Netflix"), o la nota si la fila es el acumulador genérico ("Compras")
        var fila = String(mv.fila || '').trim();
        var nombre = (fila && fila !== nombreAcumulador(mv.categoria) ? fila : String(mv.nota || '').trim());
        if (!nombre || nombre.length < 3) return;
        var clave = normalizarTexto(nombre).replace(/[0-9]+/g, '').trim();
        if (!clave) return;
        var g = grupos[clave] || (grupos[clave] = { nombre: nombre, categoria: mv.categoria, porMes: {} });
        g.porMes[k] = (g.porMes[k] || []).concat([Number(mv.monto) || 0]);
      });
    });
    var out = [];
    Object.keys(grupos).forEach(function (c) {
      var g = grupos[c], meses = Object.keys(g.porMes);
      if (meses.length < 2) return;
      // una vez por mes y monto parecido
      var montos = meses.map(function (k) { return g.porMes[k]; });
      if (montos.some(function (l) { return l.length > 2; })) return;
      var planos = [].concat.apply([], montos), min = Math.min.apply(null, planos), max = Math.max.apply(null, planos);
      if (min <= 0 || (max - min) / max > 0.2) return;
      out.push({ nombre: g.nombre, categoria: g.categoria, monto: planos[planos.length - 1], meses: meses.length });
    });
    return out.sort(function (a, b) { return b.monto - a.monto; }).slice(0, 6);
  }

  function renderRecurrentes() {
    var body = document.getElementById('recurrentesBody');
    var lista = detectarRecurrentes();
    var nombresFijos = lista.map(function (g) { return normalizarTexto(g.nombre); });
    var subs = detectarSuscripciones().filter(function (x) { return nombresFijos.indexOf(normalizarTexto(x.nombre)) < 0; });
    if (!lista.length && !subs.length) {
      body.innerHTML = '<p class="empty-hint">Todavía no hay suficiente historial para detectar recurrentes (hace falta al menos 2 meses seguidos).</p>';
      return;
    }
    var totalRec = lista.concat(subs).reduce(function (s, g) { return s + (Number(g.monto) || 0); }, 0);
    var html = '<div class="sub" style="padding-bottom:6px">' + fmt(totalRec) + ' por mes</div>';
    html += lista.map(function (g, i) {
      return (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:10px 0">' + tileCat(g.categoria) +
        '<div class="grow"><div class="rt">' + escapeHtml(g.nombre) + '</div><div class="rs">Gasto fijo, se repite cada mes</div></div>' +
        '<div class="amt">' + fmt(g.monto) + '</div></div>';
    }).join('');
    if (subs.length) {
      html += '<div class="h2" style="font-size:14px;margin-top:14px">Suscripciones y pagos que se repiten</div>';
      html += subs.map(function (g, i) {
        return (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:10px 0">' + tileCat(g.categoria) +
          '<div class="grow"><div class="rt">' + escapeHtml(g.nombre) + '</div><div class="rs">Apareció en ' + g.meses + ' de los últimos 3 meses</div></div>' +
          '<div class="amt">' + fmt(g.monto) + '</div></div>';
      }).join('');
    }
    body.innerHTML = html;
  }

  // Puntaje 0-10: mezcla tasa de ahorro del mes, presupuestos respetados y cuotas al día.
  // Si el usuario no usa presupuestos o no tiene deudas, esos componentes no penalizan
  // (quedan en su valor neutro) para no castigar por no usar una función opcional.
  function calcularPuntajeEficiencia() {
    var ing = totalIngresos(mesActivo);
    // Lo que sobra más lo que apartaste en ahorro: ahorrar suma, no resta
    var ahorroRate = ing > 0 ? (balanceReal(mesActivo) + totalAhorro(mesActivo)) / ing : 0;
    var pAhorro = Math.max(0, Math.min(1, ahorroRate / 0.3)) * 5;

    var porCat = gastosPorCategoria(mesActivo);
    var presupuestos = estado.presupuestos || {};
    var definidas = 0, enRango = 0;
    CATEGORIAS.forEach(function (c) {
      var b = Number(presupuestos[c.id]) || 0;
      if (b > 0) { definidas++; if ((porCat[c.id] || 0) <= b) enRango++; }
    });
    var pPresupuesto = definidas ? (enRango / definidas) * 3 : 1.5;

    var activas = estado.deudas.filter(function (d) { return d.activa !== false; });
    var pagos = pagosDelMes(mesActivo);
    var pDeudas = activas.length ? (activas.filter(function (d) { return pagos[d.id]; }).length / activas.length) * 2 : 2;

    return Math.round((pAhorro + pPresupuesto + pDeudas) * 10) / 10;
  }

  function renderEficiencia() {
    var score = calcularPuntajeEficiencia();
    var color = score >= 7 ? 'var(--okt)' : (score >= 4.5 ? 'var(--warnt)' : 'var(--badt)');
    var cn = score >= 7 ? 1 : (score >= 4.5 ? 6 : 7);
    document.getElementById('eficienciaBody').innerHTML =
      '<span class="tile ct' + cn + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg></span>' +
      '<div class="eficiencia-txt"><p>Puntaje de eficiencia</p>' +
      '<div class="eficiencia-val" style="color:' + color + '">' + score.toFixed(1) + '<span>/10</span></div>' +
      '<div class="rs" style="margin-top:4px">Hasta 5 puntos por lo que ahorrás y te sobra (con 30% del ingreso llegás al máximo), 3 por respetar los presupuestos y 2 por tener las cuotas al día.</div></div>';
  }

  // Cuotas de deuda que todavía no se registraron como pagadas este mes (dato real,
  // no una fecha de vencimiento inventada — no la tenemos cargada en el modelo).
  function cuotasPendientesEsteMes() {
    var pagos = pagosDelMes(mesActivo);
    return estado.deudas.filter(function (d) { return d.activa !== false && !pagos[d.id]; });
  }

  function renderPendientes() {
    var pendientes = cuotasPendientesEsteMes();
    var body = document.getElementById('pendientesBody');
    if (!pendientes.length) {
      body.innerHTML = '<div class="pend-resumen"><span class="pend-num ok">✓</span>' +
        '<span class="pend-lbl">Todas las cuotas de este mes están al día</span></div>';
      return;
    }
    var total = pendientes.reduce(function (s, d) { return s + (Number(d.cuotaMensual) || 0); }, 0);
    var html = '<div class="pend-resumen"><span class="pend-num pend">' + pendientes.length + '</span>' +
      '<span class="pend-lbl">' + (pendientes.length === 1 ? 'cuota sin registrar' : 'cuotas sin registrar') +
      ' · ' + fmt(total) + '</span></div>' +
      '<span class="pend-link" id="irADeudasLink">Ir a Deudas →</span>';
    body.innerHTML = html;
    var link = document.getElementById('irADeudasLink');
    if (link) link.addEventListener('click', function () {
      mostrarPagina('deudas');
      marcarNavActivo('deudas');
    });
  }

  // Ingresos vs. gastos por mes, una al lado de la otra — reemplaza los dos
  // gráficos que había antes (neto por un lado, solo gastos por el otro):
  // con las dos barras juntas se ve la comparación directa de un vistazo.
  var flujoChartInstance = null;
  function renderFlujoCaja() {
    var canvas = document.getElementById('flujoChart');
    if (!canvas || typeof Chart === 'undefined') return;
    var keys = mesesOrdenados().slice(-8);
    if (flujoChartInstance) { flujoChartInstance.destroy(); flujoChartInstance = null; }
    var T = chartTema();
    if (!keys.length) { document.getElementById('flujoBadge').textContent = ''; return; }

    var ingresos = keys.map(function (k) { return totalIngresos(k); });
    var gastos = keys.map(function (k) { return totalGastos(k); });
    var totalNeto = keys.reduce(function (s, k) { return s + balanceMes(k); }, 0);
    document.getElementById('flujoBadge').textContent = (totalNeto >= 0 ? '+' : '') + fmt(totalNeto) + ' neto';

    flujoChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: keys.map(function (k) { return mesCortoConAnio(k); }),
        datasets: [
          { label: 'Ingresos', data: ingresos, backgroundColor: T.ing, borderRadius: 6, maxBarThickness: 22 },
          { label: 'Gastos', data: gastos, backgroundColor: T.gas, borderRadius: 6, maxBarThickness: 22 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', align: 'start', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { family: "'Manrope',sans-serif", size: 12, weight: 600 } } },
          tooltip: { callbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + fmt(ctx.parsed.y); } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: "'Manrope',sans-serif", size: 10, weight: 600 } } },
          y: { display: false },
        },
        onClick: function (evt, elements) {
          if (!elements.length) return;
          mesActivo = keys[elements[0].index]; render(true);
        },
      },
    });
  }

  // ---- Gastos por día del mes activo: para encontrar el día "pico" y qué
  // gasto puntual lo causó (no promedios ni estimaciones, movimientos reales) ----
  var gastoDiasChartInstance = null;
  function renderGastoDias() {
    var canvas = document.getElementById('gastoDiasChart');
    if (!canvas || typeof Chart === 'undefined') return;
    document.getElementById('gastoDiasMes').textContent = mesKeyLabel(mesActivo);
    if (gastoDiasChartInstance) { gastoDiasChartInstance.destroy(); gastoDiasChartInstance = null; }
    var T = chartTema();

    var resumenEl = document.getElementById('gastoDiasResumen');
    var s = serieDiariaDelMes();
    if (!s.movs.length) {
      resumenEl.textContent = 'Todavía no cargaste gastos este mes.';
      return;
    }

    var labels = [], data = [], colores = [];
    for (var i = 1; i <= s.diasEnMes; i++) {
      labels.push(String(i));
      data.push(s.totalesPorDia[i]);
      colores.push(i === s.diaPico && s.totalesPorDia[i] > 0 ? T.pico : T.accSuave);
    }

    gastoDiasChartInstance = new Chart(canvas, {
      type: 'bar',
      data: { labels: labels, datasets: [{ label: 'Gastado', data: data, backgroundColor: colores, borderRadius: 3, maxBarThickness: 16 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: function (ctx) { return fmt(ctx.parsed.y); } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: "'Manrope',sans-serif", size: 10, weight: 600 }, maxRotation: 0, autoSkipPadding: 6 } },
          y: { display: false },
        },
      },
    });

    if (s.totalesPorDia[s.diaPico] > 0) {
      var movsDelPico = s.movs.filter(function (mv) { return parseInt(mv.fecha.split('-')[2], 10) === s.diaPico; });
      var mayor = movsDelPico.reduce(function (a, b) { return (Number(b.monto) || 0) > (Number(a.monto) || 0) ? b : a; });
      var cat = CAT_MAP[mayor.categoria] || { icon: '•' };
      resumenEl.innerHTML = '📍 Tu día de mayor gasto: <b>' + s.diaPico + ' de ' + MESES_NOMBRE[s.mes - 1].toLowerCase() + '</b> — ' +
        fmt(s.totalesPorDia[s.diaPico]) + ' en total. El más grande fue ' + cat.icon + ' <b>' + escapeHtml(mayor.fila || mayor.nota || 'un gasto') + '</b> por ' + fmt(mayor.monto) + '.';
    } else {
      resumenEl.textContent = 'Todavía no cargaste gastos este mes.';
    }
  }

  function renderPresupuestos() {
    var body = document.getElementById('presupuestosBody');
    var porCat = gastosPorCategoria(mesActivo);
    var presupuestos = estado.presupuestos || {};
    var filas = [], sinPres = 0, totalTope = 0, totalGastado = 0;
    CATEGORIAS.forEach(function (c) {
      var gastado = porCat[c.id] || 0;
      var tope = Number(presupuestos[c.id]) || 0;
      if (tope > 0) {
        totalTope += tope; totalGastado += gastado;
        filas.push({ c: c, gastado: gastado, tope: tope, est: estadoPresupuesto(gastado, tope) });
      } else sinPres++;
    });
    // Las filas más cerca (o más allá) del tope van primero
    filas.sort(function (a, b) { return b.est.ratio - a.est.ratio; });

    var html = '';
    if (filas.length) {
      var estTotal = estadoPresupuesto(totalGastado, totalTope);
      var pctTotal = Math.round((totalGastado / totalTope) * 100);
      var CIRC = 2 * Math.PI * 48;
      var dash = Math.min(1, totalGastado / totalTope) * CIRC;
      var excedidas = filas.filter(function (f) { return f.est.clave === 'bad'; }).length;
      var limite = filas.filter(function (f) { return f.est.clave === 'warn'; }).length;
      var partes = mesActivo.split('-');
      var diasMes = new Date(+partes[0], +partes[1], 0).getDate();
      var queda = totalTope - totalGastado;
      var restoTxt = queda >= 0 ? 'Quedan ' + fmt(queda) : 'Te pasaste ' + fmt(-queda);
      if (mesActivo === mesActualKey()) {
        var diasRest = diasMes - new Date().getDate();
        restoTxt += ' y ' + diasRest + (diasRest === 1 ? ' día' : ' días') + ' de mes';
      }
      html += '<div class="ring-row"><div class="ring-box"><svg viewBox="0 0 120 120" width="96" height="96" role="img" aria-label="' + pctTotal + '% del presupuesto usado">' +
        '<circle cx="60" cy="60" r="48" fill="none" style="stroke:var(--track)" stroke-width="14"/>' +
        '<circle cx="60" cy="60" r="48" fill="none" style="stroke:' + estTotal.color + '" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + CIRC.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>' +
        '<div class="ring-center">' + pctTotal + '%</div></div>' +
        '<div class="ring-info"><div><span style="font-size:20px;font-weight:800">' + fmt(totalGastado) + '</span><span class="sub"> de ' + fmt(totalTope) + '</span></div>' +
        '<div class="rs">' + restoTxt + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          (excedidas ? '<span class="badge b-bad">' + excedidas + (excedidas === 1 ? ' excedida' : ' excedidas') + '</span>' : '') +
          (limite ? '<span class="badge b-warn">' + limite + ' al límite</span>' : '') +
          (!excedidas && !limite ? '<span class="badge b-ok">Todo en rango</span>' : '') +
        '</div></div></div><hr class="sep">';
      filas.forEach(function (f) {
        var quedan = f.tope - f.gastado;
        var etiqueta = f.est.clave === 'bad' ? 'Excedida +' + fmt(-quedan) : (f.est.clave === 'warn' && quedan <= 0 ? 'Al límite' : 'Quedan ' + fmt(quedan));
        var ritmoTxt = '';
        if (mesActivo === mesActualKey() && f.gastado > 0 && f.gastado < f.tope) {
          var hoyD = Math.max(1, new Date().getDate()), proyecta = f.gastado / hoyD * diasMes;
          if (proyecta > f.tope) ritmoTxt = '<div class="rs" style="color:var(--warnt)">A este ritmo terminás en ' + fmt(proyecta) + '</div>';
        }
        html += '<div class="budget-row" data-editpres="' + f.c.id + '" role="button" tabindex="0" title="Tocá para editar el presupuesto">' +
          '<div class="budget-top">' + tileCat(f.c.id) +
          '<div class="grow"><div class="rt">' + escapeHtml(getCatNombre(f.c.id)) + '</div><div class="rs">' + fmt(f.gastado) + ' de ' + fmt(f.tope) + '</div>' + ritmoTxt + '</div>' +
          '<span class="badge ' + f.est.badge + '">' + etiqueta + '</span></div>' +
          '<div class="bar"><i style="width:' + Math.min(100, Math.round(f.est.ratio * 100)) + '%;background:' + f.est.color + '"></i></div></div>';
      });
    } else {
      html += '<p class="empty-hint">Todavía no definiste presupuestos. Elegí un tope mensual para cada categoría y acá ves cómo vas.</p>';
    }
    if (sinPres) {
      html += '<button class="budget-more" id="presMasBtn" type="button"><span class="tile s ct4"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>' +
        '<span class="grow rt" style="font-size:14px">Definir presupuesto en ' + (filas.length ? 'otra categoría' : 'una categoría') + '</span><span class="rs">' + sinPres + ' sin tope</span></button>';
    }
    html += '<button class="asis-hint" id="presAsisBtn" type="button"><span class="mini"></span>' +
      '<span class="t">Pedíselo al asistente: <b>“poné 200000 en comida”</b></span></button>';
    body.innerHTML = html;
    body.querySelectorAll('[data-editpres]').forEach(function (el) {
      el.addEventListener('click', function () { modalPresupuesto(el.getAttribute('data-editpres')); });
    });
    var mas = document.getElementById('presMasBtn'); if (mas) mas.onclick = modalElegirPresupuesto;
    var asis = document.getElementById('presAsisBtn'); if (asis) asis.onclick = function () { abrirChat('chat'); };
  }

  // Lista de todas las categorías con su tope, para elegir cuál editar
  function modalElegirPresupuesto() {
    var presupuestos = estado.presupuestos || {};
    var filas = CATEGORIAS.map(function (c) {
      var tope = Number(presupuestos[c.id]) || 0;
      return '<button class="arow" type="button" data-pres="' + c.id + '" style="padding:10px 4px;min-height:60px">' + tileCat(c.id) +
        '<span class="grow"><div class="rt">' + escapeHtml(getCatNombre(c.id)) + '</div><div class="rs">' + (tope ? 'Tope ' + fmt(tope) + ' por mes' : 'Sin tope definido') + '</div></span>' +
        ico('pencil', 17) + '</button>';
    }).join('<hr class="sep">');
    abrirModal('<h3>Presupuestos</h3><p class="sub">Elegí una categoría para definir o cambiar su tope mensual.</p>' + filas +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cerrar</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    document.querySelectorAll('#modal [data-pres]').forEach(function (b) {
      b.onclick = function () { modalPresupuesto(b.getAttribute('data-pres')); };
    });
  }

  function modalPresupuesto(catId) {
    var cat = CAT_MAP[catId];
    var actual = Number(estado.presupuestos[catId]) || 0;
    abrirModal('<h3>Presupuesto — ' + cat.icon + ' ' + escapeHtml(getCatNombre(catId)) + '</h3>' +
      '<p class="sub">Definí cuánto querés gastar como máximo por mes en esta categoría.</p>' +
      '<div class="field"><label>Monto mensual</label><input id="presMonto" inputmode="text" placeholder="0" value="' + (actual ? formatInput(actual) : '') + '"></div>' +
      '<div class="modal-actions">' +
      (actual ? '<button class="btn" id="presQuitar" style="color:var(--danger);margin-right:auto">Quitar</button>' : '') +
      '<button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">Guardar</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    var quitar = document.getElementById('presQuitar');
    if (quitar) quitar.onclick = function () {
      delete estado.presupuestos[catId];
      guardar(); cerrarModal(); renderPresupuestos(); toast('Presupuesto quitado');
    };
    var montoEl = document.getElementById('presMonto');
    montoEl.focus();
    montoEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('mOk').click(); });
    document.getElementById('mOk').onclick = function () {
      var val = evalMonto(montoEl.value);
      if (val > 0) estado.presupuestos[catId] = val; else delete estado.presupuestos[catId];
      guardar(); cerrarModal(); renderPresupuestos();
      toast(val > 0 ? 'Presupuesto guardado' : 'Presupuesto quitado');
    };
  }

  // Simulador de inversión: calculadora en vivo, no persiste datos (solo el monto
  // mensual arranca sugerido con lo que ya venís destinando a "Ahorro e Inversión").
  function renderSimulador() {
    var body = document.getElementById('simuladorBody');
    if (!body.dataset.built) {
      var ahorroActual = gastosPorCategoria(mesActivo)['ahorro'] || 0;
      body.innerHTML =
        '<div class="sim-field"><label>Monto inicial ya ahorrado</label><input id="simInicial" inputmode="text" placeholder="0" value="0"></div>' +
        '<div class="sim-row">' +
        '<div class="sim-field"><label>Aporte mensual</label><input id="simMensual" inputmode="text" placeholder="0" value="' + Math.round(ahorroActual) + '"></div>' +
        '<div class="sim-field"><label>Meses</label><input id="simMeses" inputmode="numeric" value="12"></div>' +
        '</div>' +
        '<div class="sim-row">' +
        '<div class="sim-field"><label>Rendimiento anual (%)</label><input id="simRoi" inputmode="text" value="' + escapeAttr(String(localStorage.getItem('misFinanzas_simRoi') || '30')) + '"></div>' +
        '<div class="sim-field"><label>Inflación anual (%)</label><input id="simInfl" inputmode="text" value="' + escapeAttr(String(localStorage.getItem('misFinanzas_simInfl') || '25')) + '"></div>' +
        '</div>' +
        '<div class="sim-result" id="simResultado"></div>';
      body.dataset.built = '1';
      ['simInicial', 'simMensual', 'simMeses', 'simRoi', 'simInfl'].forEach(function (id) {
        document.getElementById(id).addEventListener('input', actualizarSimulador);
      });
    }
    actualizarSimulador();
  }

  function actualizarSimulador() {
    var inicial = evalMonto(document.getElementById('simInicial').value);
    var mensual = evalMonto(document.getElementById('simMensual').value);
    var meses = Math.max(1, parseInt(document.getElementById('simMeses').value, 10) || 12);
    var roiAnual = parseFloat((document.getElementById('simRoi').value || '0').replace(',', '.')) || 0;
    var inflAnual = parseFloat(((document.getElementById('simInfl') || {}).value || '0').replace(',', '.')) || 0;
    try { localStorage.setItem('misFinanzas_simRoi', String(roiAnual)); localStorage.setItem('misFinanzas_simInfl', String(inflAnual)); } catch (e) {}

    var rMensual = Math.pow(1 + roiAnual / 100, 1 / 12) - 1;
    var valorAportes = rMensual !== 0
      ? mensual * ((Math.pow(1 + rMensual, meses) - 1) / rMensual)
      : mensual * meses;
    var valorInicial = inicial * Math.pow(1 + rMensual, meses);
    var total = valorAportes + valorInicial;
    var aportado = inicial + mensual * meses;
    var ganancia = total - aportado;

    var anios = meses / 12;
    var plazoTxt = meses % 12 === 0 ? (anios + (anios === 1 ? ' año' : ' años')) : (meses + ' meses');

    document.getElementById('simResultado').innerHTML =
      '<div class="sr-label">Proyección en ' + plazoTxt + '</div>' +
      '<div class="sr-val">' + fmt(total) + '</div>' +
      '<div class="sr-sub"><span>Aportaste</span><b>' + fmt(aportado) + '</b></div>' +
      '<div class="sr-sub"><span>Ganancia estimada</span><b style="color:var(--pos)">' + (ganancia >= 0 ? '+' : '') + fmt(ganancia) + '</b></div>' +
      (function () {
        // Lo mismo en pesos de hoy: descontando la inflación que pusiste
        var factor = Math.pow(1 + inflAnual / 100, meses / 12);
        var real = total / factor, gananciaReal = real - aportado;
        var rendReal = ((1 + roiAnual / 100) / (1 + inflAnual / 100) - 1) * 100;
        return '<div class="sr-sub"><span>En pesos de hoy</span><b>' + fmt(real) + '</b></div>' +
          '<div class="sr-sub"><span>Rendimiento real</span><b style="color:' + (rendReal >= 0 ? 'var(--pos)' : 'var(--badt)') + '">' + (rendReal >= 0 ? '+' : '') + rendReal.toFixed(1).replace('.', ',') + '% al año</b></div>' +
          (gananciaReal < 0 ? '<div class="rs" style="color:var(--badt);margin-top:6px">Con esa inflación, la plata pierde valor: rinde menos de lo que suben los precios.</div>' : '');
      })();
  }

  function renderUltimosMovimientos() {
    var body = document.getElementById('ultimosMovsBody');
    var lista = todosLosMovimientos().slice(0, 8);
    if (!lista.length) {
      body.innerHTML = '<p class="empty-hint">Todavía no hay movimientos cargados.</p>';
      return;
    }
    var html = '';
    lista.forEach(function (r, i) {
      var mv = r.mv;
      var desc = mv.fila || mv.nota || 'Compra';
      html += (i ? '<hr class="sep">' : '') + '<div class="row" style="padding:10px 0">' + tileCat(mv.categoria) +
        '<div class="grow"><div class="rt">' + escapeHtml(desc) + '</div><div class="rs">' + etiquetaDia(mv.fecha) +
        (mv.nota && mv.nota !== desc ? ' · ' + escapeHtml(mv.nota) : '') + '</div></div>' +
        '<div class="amt">- ' + fmt(mv.monto) + '</div></div>';
    });
    body.innerHTML = html;
  }

  // Lluvia de confeti (sin librerías)
  function confetti() {
    var colores = ['#0ea5a4', '#22c55e', '#f59e0b', '#6366f1', '#ec4899', '#3b82f6'];
    for (var i = 0; i < 90; i++) {
      (function (i) {
        var s = document.createElement('span');
        s.className = 'confetti';
        s.style.left = (2 + (i * 1.09) % 96) + 'vw';
        s.style.background = colores[i % colores.length];
        var dur = 1.6 + ((i * 7) % 12) / 10;
        var delay = (i % 12) * 0.045;
        s.style.animationDuration = dur + 's';
        s.style.animationDelay = delay + 's';
        s.style.transform = 'rotate(' + ((i * 43) % 360) + 'deg)';
        if (i % 3 === 0) s.style.borderRadius = '50%';
        document.body.appendChild(s);
        setTimeout(function () { s.remove(); }, (dur + delay) * 1000 + 300);
      })(i);
    }
  }

  // ============================================================
  //  ACCIONES DE LA BARRA SUPERIOR
  // ============================================================
  function irMes(dir) {
    var keys = mesesOrdenados();
    var i = keys.indexOf(mesActivo);
    if (dir < 0 && i > 0) mesActivo = keys[i - 1];
    else if (dir > 0 && i < keys.length - 1) mesActivo = keys[i + 1];
    else if (dir > 0 && i === keys.length - 1) { nuevoMes(); return; }
    render();
  }

  // "2026-07" -> 24319 (año*12+mes), para poder restar y saber cuántos meses
  // de diferencia hay entre dos claves sin parsear fechas de verdad.
  function mesesEntero(k) {
    var p = k.split('-');
    return parseInt(p[0], 10) * 12 + parseInt(p[1], 10);
  }

  function nuevoMes() {
    var keys = mesesOrdenados();
    var ultimo = keys[keys.length - 1];
    var nuevo = siguienteMes(ultimo);
    // Crear un mes muy adelantado suele ser sin querer (tocaste "›" de más
    // estando ya en el último mes) — confirmamos antes de encadenar meses
    // vacíos hacia el futuro.
    if (mesesEntero(nuevo) - mesesEntero(mesActualKey()) > 1) {
      confirmar('Vas a crear <b>' + mesKeyLabel(nuevo) + '</b>, bastante adelantado respecto a hoy. ¿Seguro que no tocaste "›" de más?', crearMesNuevo, 'Sí, crear igual');
      return;
    }
    crearMesNuevo();

    function crearMesNuevo() {
      // copiar ingresos y gastos del último mes como plantilla
      var base = estado.meses[ultimo];
      estado.meses[nuevo] = {
        ingresos: base.ingresos.map(function (i) { return { id: uid(), nombre: i.nombre, monto: i.monto }; }),
        gastos: clonarGastos(base.gastos)
      };
      mesActivo = nuevo;
      guardar(); render();
      toast('Mes nuevo creado copiando ' + mesKeyLabel(ultimo));
    }
  }

  // ---------- Modales ----------
  function abrirModal(html) {
    document.getElementById('modal').innerHTML = html;
    document.getElementById('modalBack').classList.add('open');
  }
  function cerrarModal() { document.getElementById('modalBack').classList.remove('open'); }

  // iOS Safari no achica el viewport "fixed" cuando aparece el teclado — el
  // modal (pegado abajo con align-items:flex-end) queda tapado por el teclado
  // en vez de moverse. window.visualViewport sí sabe el área realmente
  // visible, así que ajustamos el alto/posición del overlay a mano.
  if (window.visualViewport) {
    function ajustarModalATeclado() {
      var vv = window.visualViewport;
      ['modalBack', 'chatBack'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.style.height = vv.height + 'px';
        el.style.top = vv.offsetTop + 'px';
      });
    }
    window.visualViewport.addEventListener('resize', ajustarModalATeclado);
    window.visualViewport.addEventListener('scroll', ajustarModalATeclado);
  }

  function confirmar(texto, onOk, textoBoton) {
    abrirModal('<h3>Confirmar</h3><p class="sub">' + texto + '</p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">' + (textoBoton || 'Sí, eliminar') + '</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('mOk').onclick = function () { cerrarModal(); onOk(); };
  }

  // Igual que confirmar(), pero como Promise<boolean> — hace falta poder
  // "esperar" la decisión del usuario en medio de bootstrapProyecto (async)
  // antes de decidir si se borran sus datos propios o no.
  function confirmarUnionForzada(duenoEmail) {
    return new Promise(function (resolve) {
      var quien = duenoEmail ? '<b>' + escapeHtml(duenoEmail) + '</b>' : 'esa persona';
      abrirModal('<h3>¿Unirte a este proyecto?</h3>' +
        '<p class="sub">Ya tenés datos propios cargados en esta cuenta. Si entrás al proyecto compartido de ' + quien +
        ', <b>vas a perder tus datos actuales</b> — no se pueden combinar los dos. Esta acción no se puede deshacer.</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar, seguir con lo mío</button>' +
        '<button class="btn btn-primary" id="mOk" style="background:var(--error)">Sí, borrar mis datos y unirme</button></div>');
      document.getElementById('mCancel').onclick = function () { cerrarModal(); resolve(false); };
      document.getElementById('mOk').onclick = function () { cerrarModal(); resolve(true); };
    });
  }

  // El comprobante AFIP en el pie del ticket trae un QR con fecha e importe
  // EXACTOS (no es una lectura/estimación de una IA, es el dato fiscal real).
  // Decodifica la URL del QR (formato "https://www.afip.gob.ar/fe/qr/?p=<base64>")
  // y devuelve { fecha: 'YYYY-MM-DD', monto } o null si no es ese formato.
  function leerQRTicket(texto) {
    try {
      var p = new URL(texto).searchParams.get('p');
      if (!p) return null;
      var b64 = p.replace(/-/g, '+').replace(/_/g, '/');
      var datos = JSON.parse(atob(b64));
      var fecha = (typeof datos.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) ? datos.fecha : null;
      var monto = Number(datos.importe) > 0 ? Math.round(Number(datos.importe)) : null;
      return (fecha || monto) ? { fecha: fecha, monto: monto } : null;
    } catch (e) { return null; }
  }

  // ---------- Escáner de QR en vivo (ticket, desde el ícono de la barra) ----------
  // A diferencia de "Escanear ticket" (que manda UNA foto a la IA de visión), esto
  // lee el QR directo de la imagen de la cámara en tiempo real, sin sacar foto —
  // apenas encuentra un código lo procesa. Solo sirve para el QR fiscal (fecha +
  // importe exactos); para ver los artículos comprados sigue haciendo falta la
  // foto completa del ticket, porque ese dato no está codificado en el QR.
  var qrScanStream = null;
  var qrScanRAF = null;

  function abrirEscanerQR() {
    if (!(modoCuenta && miProyectoId)) { toast('Iniciá sesión primero.'); return; }
    if (!window.jsQR) { toast('No se pudo cargar el lector de QR.'); return; }
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
      toast('Tu navegador no permite usar la cámara acá.'); return;
    }
    var back = document.getElementById('qrScanBack');
    var video = document.getElementById('qrScanVideo');
    back.classList.add('open');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (stream) {
      qrScanStream = stream;
      video.srcObject = stream;
      video.play();
      var canvas = document.createElement('canvas');
      var ctx = canvas.getContext('2d');
      function tick() {
        if (!qrScanStream) return; // el usuario ya cerró el escáner
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          var w = video.videoWidth, h = video.videoHeight;
          if (w && h) {
            var escala = Math.min(1, 720 / Math.max(w, h));
            canvas.width = Math.round(w * escala);
            canvas.height = Math.round(h * escala);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            try {
              var datos = ctx.getImageData(0, 0, canvas.width, canvas.height);
              var code = window.jsQR(datos.data, canvas.width, canvas.height);
              if (code && code.data) { manejarQRDetectado(code.data); return; }
            } catch (err) { /* frame no legible, seguimos intentando con el siguiente */ }
          }
        }
        qrScanRAF = requestAnimationFrame(tick);
      }
      tick();
    }).catch(function () {
      toast('No pude acceder a la cámara.');
      cerrarEscanerQR();
    });
  }

  function cerrarEscanerQR() {
    document.getElementById('qrScanBack').classList.remove('open');
    if (qrScanRAF) { cancelAnimationFrame(qrScanRAF); qrScanRAF = null; }
    if (qrScanStream) { qrScanStream.getTracks().forEach(function (t) { t.stop(); }); qrScanStream = null; }
    var video = document.getElementById('qrScanVideo');
    if (video) video.srcObject = null;
  }

  function manejarQRDetectado(texto) {
    cerrarEscanerQR();
    var qr = leerQRTicket(texto);
    if (qr && (qr.fecha || qr.monto)) {
      modalGasto();
      if (qr.fecha) document.getElementById('gFecha').value = qr.fecha;
      if (qr.monto) document.getElementById('gMonto').value = formatInput(qr.monto);
      toast('QR leído — completá el resto. Para ver los artículos, usá "Escanear ticket" con una foto.');
      return;
    }
    // No es el QR fiscal de AFIP — algunos comercios (Coto confirmado, quizás
    // otros) tienen su PROPIO QR que lleva a una página con el detalle completo
    // de la compra (con artículos incluidos). Si parece una URL, se la mandamos
    // al servidor para que la abra e interprete.
    var esUrl = /^https?:\/\//i.test(texto);
    if (!esUrl) {
      console.log('QR leído (formato no reconocido):', texto);
      toast('No reconozco el formato de ese QR.');
      return;
    }
    toast('Buscando el detalle del ticket…');
    sbClient.functions.invoke('leer-ticket', { body: { ticketUrl: texto } }).then(function (res) {
      if (res.error || !res.data || res.data.error) {
        toast((res.data && res.data.error) || 'No pude leer el detalle de ese ticket, completá a mano.');
        console.log('QR leído (no se pudo interpretar la página):', texto);
        return;
      }
      var d = res.data;
      modalGasto();
      if (d.nota) document.getElementById('gNombre').value = d.nota;
      if (d.monto) document.getElementById('gMonto').value = formatInput(d.monto);
      if (d.categoria) document.getElementById('gCat').value = d.categoria; document.getElementById('gCat').dispatchEvent(new Event('change'));
      if (d.fecha) document.getElementById('gFecha').value = d.fecha;
      toast('Ticket leído — revisá los datos antes de confirmar.');
    }).catch(function () {
      toast('No pude leer el detalle de ese ticket, completá a mano.');
    });
  }

  // Prepara una foto de ticket para el escaneo: busca el QR de AFIP a una
  // resolución más alta (para que se llegue a decodificar bien) y por separado
  // arma una versión más chica/comprimida para mandarle a la IA de visión (no
  // necesita tanta resolución para leer el comercio y los artículos, y así el
  // envío pesa mucho menos). callback({ dataUrl, qr }) — dataUrl o qr pueden
  // venir null si no se pudieron obtener.
  function procesarFotoTicket(file, callback) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var escalar = function (max) {
          var w = img.width, h = img.height;
          if (w > max || h > max) {
            if (w > h) { h = Math.round(h * max / w); w = max; }
            else { w = Math.round(w * max / h); h = max; }
          }
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          return canvas;
        };

        var qr = null;
        if (window.jsQR) {
          try {
            var qrCanvas = escalar(1600);
            var datos = qrCanvas.getContext('2d').getImageData(0, 0, qrCanvas.width, qrCanvas.height);
            var code = window.jsQR(datos.data, qrCanvas.width, qrCanvas.height);
            if (code && code.data) qr = leerQRTicket(code.data);
          } catch (err) { /* sin QR legible, seguimos solo con la IA */ }
        }

        var dataUrl = null;
        try { dataUrl = escalar(1280).toDataURL('image/jpeg', 0.7); } catch (err) { /* dataUrl queda null */ }

        callback({ dataUrl: dataUrl, qr: qr });
      };
      img.onerror = function () { callback({ dataUrl: null, qr: null }); };
      img.src = e.target.result;
    };
    reader.onerror = function () { callback({ dataUrl: null, qr: null }); };
    reader.readAsDataURL(file);
  }

  // ---- Selector de "Fila": desplegable con las filas existentes de la categoría + "Nueva fila…" ----
  var FILA_NUEVA = '__nueva__';
  function selectorFilaHTML(p) {
    return '<div class="field"><label>Fila</label><select id="' + p + 'Fila"></select></div>' +
      '<div class="field" id="' + p + 'FilaNuevaWrap" style="display:none"><label>Nombre de la fila nueva</label>' +
      '<input id="' + p + 'FilaNueva" placeholder="Ej: Verdulería"></div>';
  }
  function actualizarFilaNueva(p) {
    var sel = document.getElementById(p + 'Fila'), wrap = document.getElementById(p + 'FilaNuevaWrap');
    if (!sel || !wrap) return;
    var nueva = sel.value === FILA_NUEVA;
    wrap.style.display = nueva ? '' : 'none';
    if (nueva) { var inp = document.getElementById(p + 'FilaNueva'); if (inp) inp.focus(); }
  }
  // preferidaId (opcional): fila a dejar elegida; si no, la acumuladora de la categoría; si no hay, "Nueva fila…"
  function poblarSelectorFila(p, mes, categoria, preferidaId) {
    var sel = document.getElementById(p + 'Fila');
    if (!sel) return;
    var filas = (mes.gastos || []).filter(function (g) { return g.categoria === categoria; });
    var accName = nombreAcumulador(categoria);
    var pref = null;
    if (preferidaId && filas.some(function (f) { return f.id === preferidaId; })) pref = preferidaId;
    else { var acc = filas.find(function (f) { return f.bot || f.nombre === accName; }); if (acc) pref = acc.id; }
    sel.innerHTML = filas.map(function (f) {
      return '<option value="' + escapeAttr(f.id) + '">' + escapeHtml(f.nombre || '(sin nombre)') + '</option>';
    }).join('') + '<option value="' + FILA_NUEVA + '">＋ Nueva fila…</option>';
    sel.value = pref || FILA_NUEVA;
    var inp = document.getElementById(p + 'FilaNueva');
    if (inp) inp.placeholder = 'Ej: Verdulería (vacío = “' + accName + '”)';
    var wrap = document.getElementById(p + 'FilaNuevaWrap');
    if (wrap) wrap.style.display = sel.value === FILA_NUEVA ? '' : 'none';
  }
  // Devuelve { id } (fila existente) o { nombre } (fila nueva; vacío = la acumuladora de la categoría)
  function leerSelectorFila(p, categoria) {
    var sel = document.getElementById(p + 'Fila');
    if (!sel) return null;
    if (sel.value === FILA_NUEVA) {
      var inp = document.getElementById(p + 'FilaNueva');
      return { nombre: ((inp && inp.value) || '').trim() || nombreAcumulador(categoria) };
    }
    return { id: sel.value };
  }

  // Modal para agregar un gasto y mandarlo a la categoría elegida
  // Conceptos que más cargás (últimos 4 meses, al menos 2 veces): botones de un toque en "Agregar gasto"
  // El concepto de una compra: el nombre de su fila (Verdulería, Nafta…) o, si fue a la fila general, la nota
  function conceptoDe(mv) {
    if (mv.fila && mv.fila !== nombreAcumulador(mv.categoria)) return String(mv.fila).trim();
    return String(mv.nota || '').trim();
  }
  function conceptosFavoritos() {
    var desde = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
    var cuenta = {}, ultimo = {};
    todosLosMovimientos().forEach(function (r) {
      if ((r.mv.fecha || '') < desde) return;
      var c = conceptoDe(r.mv);
      if (!c || c.length > 30) return;
      var k = normalizarTexto(c);
      cuenta[k] = (cuenta[k] || 0) + 1;
      if (!ultimo[k]) ultimo[k] = r.mv; // vienen del más nuevo al más viejo
    });
    return Object.keys(cuenta).filter(function (k) { return cuenta[k] >= 2; })
      .sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 4)
      .map(function (k) { return ultimo[k]; });
  }
  // La última compra con ese mismo concepto (nota o nombre de fila), para sugerir categoría y fila
  function ultimaCompraConConcepto(texto) {
    var k = normalizarTexto(texto || '');
    if (k.length < 3) return null;
    var r = todosLosMovimientos().find(function (x) {
      return normalizarTexto(conceptoDe(x.mv)) === k || normalizarTexto(x.mv.nota || '') === k;
    });
    return r ? r.mv : null;
  }

  function modalGasto(catInicial) {
    if (!catInicial) {
      var recordada = localStorage.getItem('misFinanzas_ultimaCat');
      if (recordada && CAT_MAP[recordada]) catInicial = recordada;
    }
    var favs = conceptosFavoritos();
    var opciones = CATEGORIAS.map(function (c) {
      var sel = (c.id === catInicial) ? ' selected' : '';
      return '<option value="' + c.id + '"' + sel + '>' + c.icon + '  ' + escapeHtml(getCatNombre(c.id)) + '</option>';
    }).join('');
    // Escanear ticket necesita una sesión real (llama a un Edge Function con
    // IA de visión) — en modo invitado/local no hay nada a lo que autenticarse,
    // así que el botón solo aparece si hay cuenta vinculada.
    var puedeEscanear = modoCuenta && miProyectoId;
    abrirModal('<h3>Agregar gasto</h3><p class="sub">Se suma solo al total de la categoría que elijas.</p>' +
      (puedeEscanear
        ? '<button type="button" class="btn btn-ghost" id="gEscanearBtn" style="width:100%">' +
          ico('camera', 18) + ' Escanear ticket</button>' +
          '<p class="sub" style="margin:4px 0 12px">Que se vea el ticket completo, incluido el QR del pie.</p>' +
          '<input type="file" accept="image/*" capture="environment" id="gTicketInput" style="display:none">'
        : '') +
      (favs.length ? '<div class="fav-chips">' + favs.map(function (mv, i) {
        return '<button type="button" class="fav-chip" data-fav="' + i + '">' + tileCat(mv.categoria, true) + escapeHtml(conceptoDe(mv)) + '</button>';
      }).join('') + '</div>' : '') +
      '<div class="field"><label>Concepto</label><input id="gNombre" placeholder="Ej: Compra en el super" autocomplete="off"></div>' +
      '<p class="sub g-sug" id="gSug" style="display:none"></p>' +
      '<div class="field-row">' +
        '<div class="field"><label>Monto</label><input id="gMonto" inputmode="text" placeholder="0 (podés escribir 200+120)"></div>' +
        '<div class="field"><label>Categoría</label><select id="gCat">' + opciones + '</select></div>' +
      '</div>' +
      selectorFilaHTML('g') +
      '<div class="field"><label>Fecha</label><input type="date" id="gFecha" value="' + isoHoyApp() + '" max="' + isoHoyApp() + '"></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">Agregar gasto</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    var nombreEl = document.getElementById('gNombre');
    var montoEl = document.getElementById('gMonto');
    nombreEl.focus();
    montoEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('mOk').click(); });
    // Fila: desplegable con las filas que ya existen en la categoría elegida + opción de crear una nueva
    var mesDelModal = mesData();
    function refrescarFilasGasto() { poblarSelectorFila('g', mesDelModal, document.getElementById('gCat').value); }
    var catTocada = false, aplicando = false;
    document.getElementById('gCat').addEventListener('change', function () { if (!aplicando) catTocada = true; refrescarFilasGasto(); });
    document.getElementById('gFila').addEventListener('change', function () { actualizarFilaNueva('g'); });
    refrescarFilasGasto();
    // Sugerencia: si ya cargaste ese concepto antes, deja la misma categoría y fila (salvo que la hayas cambiado a mano)
    var sugEl = document.getElementById('gSug');
    function aplicarSugerencia(mv, forzar) {
      if (!mv) { sugEl.style.display = 'none'; return; }
      if (catTocada && !forzar) return;
      aplicando = true;
      document.getElementById('gCat').value = mv.categoria;
      refrescarFilasGasto();
      aplicando = false;
      var sel = document.getElementById('gFila');
      var opt = Array.prototype.find.call(sel.options, function (o) { return normalizarTexto(o.textContent) === normalizarTexto(mv.fila || ''); });
      if (opt) { sel.value = opt.value; actualizarFilaNueva('g'); }
      sugEl.textContent = 'Lo dejé en ' + getCatNombre(mv.categoria) + (opt ? ' · ' + opt.textContent : '') + ', como la última vez (' + fmt(mv.monto) + ').';
      sugEl.style.display = '';
      if (!montoEl.value) montoEl.placeholder = formatInput(mv.monto);
    }
    var sugTimer;
    nombreEl.addEventListener('input', function () {
      clearTimeout(sugTimer);
      sugTimer = setTimeout(function () { aplicarSugerencia(ultimaCompraConConcepto(nombreEl.value), false); }, 350);
    });
    document.querySelectorAll('.fav-chip').forEach(function (b) {
      b.onclick = function () {
        var mv = favs[Number(b.getAttribute('data-fav'))];
        nombreEl.value = conceptoDe(mv);
        aplicarSugerencia(mv, true);
        montoEl.focus();
      };
    });
    if (puedeEscanear) {
      var escanearBtn = document.getElementById('gEscanearBtn');
      var ticketInput = document.getElementById('gTicketInput');
      escanearBtn.onclick = function () { ticketInput.click(); };
      ticketInput.onchange = function () {
        var file = ticketInput.files && ticketInput.files[0];
        ticketInput.value = '';
        if (!file) return;
        escanearBtn.disabled = true;
        escanearBtn.innerHTML = ico('hourglass', 18) + ' Leyendo ticket…';
        var restaurarBtn = function () {
          escanearBtn.disabled = false;
          escanearBtn.innerHTML = ico('camera', 18) + ' Escanear ticket';
        };
        procesarFotoTicket(file, function (foto) {
          if (!foto.dataUrl) { toast('No pude leer esa imagen.'); restaurarBtn(); return; }
          sbClient.functions.invoke('leer-ticket', { body: { imagenBase64: foto.dataUrl } }).then(function (res) {
            restaurarBtn();
            if (res.error || !res.data || res.data.error) {
              toast((res.data && res.data.error) || 'No pude leer el ticket, completá a mano.');
              return;
            }
            var d = res.data;
            if (d.nota) nombreEl.value = d.nota;
            if (d.monto) montoEl.value = formatInput(d.monto);
            if (d.categoria) document.getElementById('gCat').value = d.categoria; document.getElementById('gCat').dispatchEvent(new Event('change'));
            if (d.fecha) document.getElementById('gFecha').value = d.fecha;
            // El QR de AFIP trae fecha e importe EXACTOS (dato fiscal real, no una
            // lectura de la IA) — si lo pudimos decodificar, pisan lo que haya
            // puesto la IA para esos dos campos.
            if (foto.qr) {
              if (foto.qr.fecha) document.getElementById('gFecha').value = foto.qr.fecha;
              if (foto.qr.monto) montoEl.value = formatInput(foto.qr.monto);
            }
            toast(foto.qr ? 'Ticket leído (con QR) — revisá los datos.' : 'Ticket leído — revisá los datos antes de confirmar.');
          }).catch(function () {
            restaurarBtn();
            toast('No pude leer el ticket, completá a mano.');
          });
        });
      };
    }
    document.getElementById('mOk').onclick = function () {
      var nombre = nombreEl.value.trim();
      var monto = evalMonto(montoEl.value);
      var cat = document.getElementById('gCat').value;
      var fecha = document.getElementById('gFecha').value || isoHoyApp();
      if (!monto) { montoEl.focus(); return; }
      var acc = registrarCompra(cat, monto, nombre || null, nombre ? [{ nombre: nombre, monto: monto }] : null, fecha, leerSelectorFila('g', cat));
      try { localStorage.setItem('misFinanzas_ultimaCat', cat); } catch (e) {}
      colapsadas[cat] = false;
      guardar(); cerrarModal(); render(false);
      toast('Sumado ' + fmt(monto) + ' en ' + getCatNombre(cat));
      var row = document.querySelector('.cat-group[data-cat="' + cat + '"] .item-row[data-id="' + acc.id + '"]');
      if (row) { row.classList.add('nueva'); row.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    };
  }

  function modalDeuda(id) {
    var edit = !!id;
    var d = edit ? estado.deudas.find(function (x) { return x.id === id; }) : null;
    if (edit && !d) return;
    var v = function (n) { return d && d[n] != null ? d[n] : ''; };
    var vNum = function (n) { return d && d[n] ? formatInput(d[n]) : ''; };
    // Color: el actual de la tarjeta; una deuda nueva arranca con el que le tocaría en la rotación
    var colorElegido = d ? tonoDeuda(d) : WALLET_TONOS[estado.deudas.length % WALLET_TONOS.length];
    abrirModal('<h3>' + (edit ? 'Editar deuda' : 'Agregar deuda') + '</h3><p class="sub">Tarjeta, préstamo o cuotas.</p>' +
      '<div class="field"><label>Nombre</label><input id="dNombre" placeholder="Ej: Tarjeta Visa Galicia" value="' + escapeAttr(v('nombre')) + '"></div>' +
      '<div class="field"><label>Saldo total que debés</label><input id="dSaldo" inputmode="numeric" placeholder="0" value="' + vNum('saldo') + '"></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>Cuota actual</label><input id="dCuotaAct" inputmode="numeric" placeholder="opcional" value="' + (d && d.cuotaActual ? d.cuotaActual : '') + '"></div>' +
        '<div class="field"><label>De cuántas</label><input id="dCuotaTot" inputmode="numeric" placeholder="opcional" value="' + (d && d.cuotaTotal ? d.cuotaTotal : '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>Cuánto pagás por mes</label><input id="dCuotaMes" inputmode="numeric" placeholder="0" value="' + vNum('cuotaMensual') + '"></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>Interés anual (%)</label><input id="dTasa" inputmode="decimal" placeholder="opcional" value="' + (d && d.tasa ? String(d.tasa).replace('.', ',') : '') + '"></div>' +
        '<div class="field"><label>Día de vencimiento</label><input id="dVence" inputmode="numeric" placeholder="opcional" value="' + (d && d.vence ? d.vence : '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>Color de la tarjeta</label><div class="color-pick" role="radiogroup" aria-label="Color de la tarjeta">' +
        WALLET_TONOS.map(function (t) {
          var sel = t === colorElegido;
          return '<button type="button" class="cp-sw t-' + t + (sel ? ' sel' : '') + '" data-tono="' + t + '" role="radio" aria-checked="' + sel + '" aria-label="' + WALLET_NOMBRES_TONO[t] + '" title="' + WALLET_NOMBRES_TONO[t] + '"></button>';
        }).join('') + '</div></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">' + (edit ? 'Guardar cambios' : 'Agregar') + '</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('dNombre').focus();
    document.querySelectorAll('.color-pick .cp-sw').forEach(function (b) {
      b.addEventListener('click', function () {
        colorElegido = b.getAttribute('data-tono');
        document.querySelectorAll('.color-pick .cp-sw').forEach(function (x) {
          var s = x === b; x.classList.toggle('sel', s); x.setAttribute('aria-checked', s ? 'true' : 'false');
        });
      });
    });
    document.getElementById('mOk').onclick = function () {
      var nombre = document.getElementById('dNombre').value.trim();
      if (!nombre) { document.getElementById('dNombre').focus(); return; }
      var ca = parseNum(document.getElementById('dCuotaAct').value);
      var ct = parseNum(document.getElementById('dCuotaTot').value);
      var datos = {
        nombre: nombre,
        saldo: parseNum(document.getElementById('dSaldo').value),
        cuotaActual: ca > 0 ? ca : null,
        cuotaTotal: ct > 0 ? ct : null,
        cuotaMensual: parseNum(document.getElementById('dCuotaMes').value),
        color: colorElegido
      };
      // Opcionales: la tasa (TNA %) ordena qué deuda conviene adelantar; el día arma el calendario de vencimientos
      var tasa = parseFloat(String(document.getElementById('dTasa').value || '').replace(/[^0-9,.]/g, '').replace(',', '.'));
      var vence = parseInt(document.getElementById('dVence').value, 10);
      tasa = tasa > 0 && tasa < 1000 ? Math.round(tasa * 100) / 100 : null;
      vence = vence >= 1 && vence <= 31 ? vence : null;
      if (edit) {
        d.nombre = datos.nombre; d.saldo = datos.saldo;
        d.cuotaActual = datos.cuotaActual; d.cuotaTotal = datos.cuotaTotal;
        d.cuotaMensual = datos.cuotaMensual;
        d.color = datos.color;
        if (tasa) d.tasa = tasa; else delete d.tasa;
        if (vence) d.vence = vence; else delete d.vence;
        if (!(d.cuotaActual && d.cuotaTotal && d.cuotaActual >= d.cuotaTotal)) d.activa = true;
      } else {
        datos.id = uid(); datos.activa = true;
        if (tasa) datos.tasa = tasa;
        if (vence) datos.vence = vence;
        estado.deudas.push(datos);
      }
      guardar(); cerrarModal(); render(false); toast(edit ? 'Deuda actualizada' : 'Deuda agregada');
      if (edit) {
        var row = document.querySelector('.wcard[data-id="' + id + '"]');
        if (row) row.classList.add('flash');
      }
    };
  }

  // Abre Telegram con el link de vinculación (lo usan Ajustes y el menú de datos)
  function vincularTelegram() {
    // Hay que abrir la pestaña YA, en el mismo click — si se abre recién
    // después de esperar la respuesta del servidor, el navegador la bloquea.
    var ventana = window.open('', '_blank');
    toast('Generando link de Telegram…');
    generarLinkTelegram().then(function (link) {
      if (ventana) ventana.location.href = link; else location.href = link;
      cerrarModal();
    }).catch(function (e) {
      if (ventana) ventana.close();
      toast('No se pudo generar el link (' + (e && e.message ? e.message : 'error') + ')');
    });
  }

  function modalMenu() {
    var tgSub = modoCuenta ? 'Cargá gastos escribiéndole al bot' : (nubeActiva() ? 'Conectado a la nube' : 'Sin conectar');
    function fila(id, t, sub, peligro) {
      return '<button class="arow' + (peligro ? ' peligro' : '') + '" id="' + id + '" type="button"><span class="grow"><div class="t">' + t + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</span>' + ico('chevR', 18) + '</button>';
    }
    abrirModal('<h3>Respaldar y restaurar</h3><p class="sub">Guardá una copia de tus datos o volvé a una anterior.</p>' +
      '<div class="card group menu-lista">' +
        fila('mExport', 'Descargar una copia', 'Un archivo con todos tus meses, deudas y presupuestos') +
        fila('mImport', 'Restaurar desde un archivo', 'Reemplaza los datos actuales por los de una copia descargada') +
        fila('mAuto', 'Copias automáticas', 'La app guarda una copia por mes en este dispositivo (las últimas 3)') +
      '</div>' +
      '<div class="card group menu-lista">' +
        fila('mNube', 'Bot de Telegram', tgSub) +
        fila('mLimpiarMeses', 'Borrar meses futuros vacíos', 'Para limpiar meses que se crearon de más') +
        fila('mReset', 'Empezar de cero', 'Borra todo y vuelve a los datos originales del Excel', true) +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cerrar</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('mNube').onclick = modoCuenta ? vincularTelegram : modalNube;
    document.getElementById('mExport').onclick = exportar;
    document.getElementById('mImport').onclick = function () { document.getElementById('importFile').click(); };
    document.getElementById('mAuto').onclick = modalRespaldosAuto;
    document.getElementById('mReset').onclick = function () {
      confirmar('Esto borra todo y vuelve a los datos originales del Excel. ¿Seguro?', function () {
        estado = construirDesdeSemilla(); mesActivo = asegurarMesActual();
        permitirVaciar = true;   // acá sí se quiere dejar el proyecto vacío
        guardar(); render(); toast('Datos reiniciados');
      });
    };
    document.getElementById('mLimpiarMeses').onclick = function () { cerrarModal(); modalLimpiarMesesFuturos(); };
  }

  // ---- Copias automáticas: una por mes, en IndexedDB de este dispositivo (no en localStorage, que tiene poco lugar) ----
  var RESPALDOS_DB = 'misFinanzasRespaldos';
  function respaldosDb() {
    return new Promise(function (ok, mal) {
      if (!window.indexedDB) { mal(new Error('sin indexedDB')); return; }
      var req = indexedDB.open(RESPALDOS_DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('copias', { keyPath: 'mes' }); };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { mal(req.error); };
    });
  }
  function respaldosListar() {
    return respaldosDb().then(function (db) {
      return new Promise(function (ok, mal) {
        var r = db.transaction('copias', 'readonly').objectStore('copias').getAll();
        r.onsuccess = function () { ok((r.result || []).sort(function (a, b) { return b.mes.localeCompare(a.mes); })); };
        r.onerror = function () { mal(r.error); };
      });
    });
  }
  // La primera vez que se abre la app en el mes, guarda una copia y deja solo las últimas 3
  function respaldoAutoMensual() {
    if (!estado || !estado.meses || !Object.keys(estado.meses).length) return;
    var mes = mesActualKey();
    respaldosListar().then(function (lista) {
      if (lista.some(function (c) { return c.mes === mes; })) return;
      return respaldosDb().then(function (db) {
        var st = db.transaction('copias', 'readwrite').objectStore('copias');
        st.put({ mes: mes, fecha: new Date().toISOString(), datos: JSON.stringify(estado) });
        lista.slice(2).forEach(function (c) { st.delete(c.mes); });
      });
    }).catch(function (e) { console.warn('respaldo automático', e); });
  }
  function modalRespaldosAuto() {
    respaldosListar().then(function (lista) {
      var html = '<h3>Copias automáticas</h3><p class="sub">Se guardan en este dispositivo, una por mes. Restaurar reemplaza los datos actuales' + (modoCuenta ? ' también para quien comparte la cuenta' : '') + '.</p>';
      if (!lista.length) html += '<p class="empty-hint">Todavía no hay copias. La primera se guarda sola en unos segundos.</p>';
      lista.forEach(function (c, i) {
        var d = new Date(c.fecha);
        html += '<div class="card pad-sm row respaldo-row"><div class="grow"><div class="rt">' + escapeHtml(mesKeyLabel(c.mes)) + '</div><div class="rs">Guardada el ' + d.getDate() + '/' + (d.getMonth() + 1) + ' a las ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '</div></div>' +
          '<button class="chip" data-resdesc="' + i + '">Descargar</button><button class="chip" data-resrest="' + i + '">Restaurar</button></div>';
      });
      html += '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cerrar</button></div>';
      abrirModal(html);
      document.getElementById('mCancel').onclick = cerrarModal;
      document.querySelectorAll('[data-resdesc]').forEach(function (b) {
        b.onclick = function () {
          var c = lista[+b.getAttribute('data-resdesc')];
          var url = URL.createObjectURL(new Blob([c.datos], { type: 'application/json' }));
          var a = document.createElement('a'); a.href = url; a.download = 'mis-finanzas-copia-' + c.mes + '.json'; a.click();
          URL.revokeObjectURL(url); toast('Copia descargada');
        };
      });
      document.querySelectorAll('[data-resrest]').forEach(function (b) {
        b.onclick = function () {
          var c = lista[+b.getAttribute('data-resrest')];
          confirmar('¿Volver a la copia de ' + escapeHtml(mesKeyLabel(c.mes)) + '? Lo que cargaste después de esa fecha se pierde. Antes te descargo una copia de lo actual, por las dudas.', function () {
            try {
              var data = JSON.parse(c.datos);
              if (!data.meses) throw new Error('formato');
              exportar();
              estado = data; normalizarEstadoRemoto(); mesActivo = asegurarMesActual();
              guardar(); render(); toast('Copia restaurada');
            } catch (e) { toast('No se pudo leer esa copia'); }
          }, 'Sí, restaurar');
        };
      });
    }).catch(function () { toast('Este navegador no deja guardar copias automáticas'); });
  }

  // Ajustes > Tu plata > Nombres de categorías
  function modalNombresCategorias() {
    var html = '<h3>Nombres de categorías</h3><p class="sub">Dejá un campo vacío para volver al nombre original.</p><div class="cat-nombres">';
    CATEGORIAS.forEach(function (c) {
      html += '<label class="cat-nombre-row">' + tileCat(c.id) + '<input type="text" maxlength="30" data-catnom="' + c.id + '" placeholder="' + escapeAttr(CAT_MAP[c.id].nombre) + '" value="' + escapeAttr(estado.catNombres && estado.catNombres[c.id] ? estado.catNombres[c.id] : '') + '"></label>';
    });
    html += '</div><div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button><button class="btn btn-primary" id="mOk">Guardar</button></div>';
    abrirModal(html);
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('mOk').onclick = function () {
      if (!estado.catNombres) estado.catNombres = {};
      document.querySelectorAll('[data-catnom]').forEach(function (inp) {
        var cid = inp.getAttribute('data-catnom'), v = inp.value.trim();
        if (!v || v === CAT_MAP[cid].nombre) delete estado.catNombres[cid]; else estado.catNombres[cid] = v;
      });
      guardar(); cerrarModal(); render(false); toast('Nombres guardados');
    };
  }

  // Herramienta de limpieza: si se tocó "›" de más (o antes de que existiera
  // la confirmación al crear un mes muy adelantado) pueden quedar meses
  // futuros vacíos encadenados. Deja elegir hasta qué mes conservar y borra
  // el resto de un toque, sin tener que ir mes por mes.
  function modalLimpiarMesesFuturos() {
    var hoy = mesActualKey();
    var futuros = mesesOrdenados().filter(function (k) { return k > hoy; });
    if (!futuros.length) { toast('No hay meses futuros para borrar.'); return; }
    var sugerido = siguienteMes(siguienteMes(siguienteMes(siguienteMes(siguienteMes(hoy))))); // hoy + 5 meses
    abrirModal('<h3>Borrar meses futuros</h3>' +
      '<p class="sub">Tenés meses cargados hasta <b>' + mesKeyLabel(futuros[futuros.length - 1]) + '</b>. ' +
      'Elegí hasta qué mes conservar — el resto se borra (si tenés datos reales cargados en alguno, no lo toca).</p>' +
      '<div class="field"><label>Conservar hasta</label><input id="lmHasta" placeholder="2026-12" value="' + sugerido + '"></div>' +
      '<p class="sub" id="lmMsg" style="min-height:16px;margin:0 0 4px"></p>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">Ver qué se borra</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    document.getElementById('mOk').onclick = function () {
      var hasta = document.getElementById('lmHasta').value.trim();
      var msg = document.getElementById('lmMsg');
      if (!/^\d{4}-\d{2}$/.test(hasta)) { msg.style.color = 'var(--danger)'; msg.textContent = 'Formato: AAAA-MM, ej. 2026-12.'; return; }
      var aBorrar = futuros.filter(function (k) { return k > hasta; });
      if (!aBorrar.length) { msg.style.color = 'var(--text-mute)'; msg.textContent = 'No hay nada después de ese mes para borrar.'; return; }
      // Los ingresos se copian siempre como plantilla al crear un mes nuevo
      // (aunque nunca se haya usado), así que no sirven para saber si el mes
      // "se usó" de verdad — solo los gastos con monto (los acumuladores del
      // bot arrancan en 0 en un mes nuevo) y los movimientos son señal real.
      var conDatos = aBorrar.filter(function (k) {
        var m = estado.meses[k];
        return (m.gastos || []).some(function (g) { return Number(g.monto) > 0; }) ||
          (m.movimientos || []).length > 0;
      });
      var vacios = aBorrar.filter(function (k) { return conDatos.indexOf(k) === -1; });
      cerrarModal();
      var texto = 'Se van a borrar <b>' + vacios.length + '</b> mes(es) vacío(s): ' + vacios.map(mesKeyLabel).join(', ') + '.' +
        (conDatos.length ? '<br><br>⚠️ Estos tienen datos cargados y <b>no se van a tocar</b>: ' + conDatos.map(mesKeyLabel).join(', ') + '.' : '');
      confirmar(texto, function () {
        vacios.forEach(function (k) { delete estado.meses[k]; });
        if (vacios.indexOf(mesActivo) !== -1) mesActivo = hoy;
        guardar(); render();
        toast(vacios.length + ' mes(es) borrado(s)');
      }, 'Sí, borrar');
    };
  }

  function modalNube() {
    var cfg = nubeCfg || {};
    abrirModal('<h3>Conectar a la nube ☁️</h3><p class="sub">Pegá los datos de tu proyecto de Supabase para sincronizar con el bot de Telegram. (Están en el instructivo <b>CONECTAR-BOT-TELEGRAM</b>.)</p>' +
      '<div class="field"><label>URL del proyecto</label><input id="nbUrl" placeholder="https://xxxxx.supabase.co" value="' + escapeAttr(cfg.url || '') + '"></div>' +
      '<div class="field"><label>Clave pública (anon key)</label><input id="nbKey" placeholder="eyJhbGciOi..." value="' + escapeAttr(cfg.key || '') + '"></div>' +
      '<p class="sub" id="nbMsg" style="min-height:16px;margin:0 0 4px"></p>' +
      '<div class="modal-actions">' +
      (nubeActiva() ? '<button class="btn" id="nbOff" style="color:var(--danger);margin-right:auto">Desconectar</button>' : '') +
      '<button class="btn btn-ghost" id="mCancel">Cancelar</button>' +
      '<button class="btn btn-primary" id="mOk">Guardar y probar</button></div>');
    document.getElementById('mCancel').onclick = cerrarModal;
    var off = document.getElementById('nbOff');
    if (off) off.onclick = function () {
      localStorage.removeItem(NUBE_KEY); nubeCfg = null; nubeRev = -1;
      if (nubePollTimer) clearInterval(nubePollTimer);
      actualizarIndicadorNube(false); cerrarModal(); toast('Nube desconectada');
    };
    document.getElementById('mOk').onclick = function () {
      var url = document.getElementById('nbUrl').value.trim();
      var key = document.getElementById('nbKey').value.trim();
      var msg = document.getElementById('nbMsg');
      if (!url || !key) { msg.textContent = 'Completá los dos campos.'; return; }
      msg.style.color = 'var(--text-mute)'; msg.textContent = 'Probando conexión…';
      nubeCfg = { url: url, key: key };
      nubeTraer().then(function () {
        localStorage.setItem(NUBE_KEY, JSON.stringify(nubeCfg));
        msg.style.color = 'var(--cyan)'; msg.textContent = '¡Conectado! Sincronizando…';
        return nubeConectar();
      }).then(function () {
        setTimeout(function () { cerrarModal(); toast('Nube conectada ☁️'); }, 500);
      }).catch(function (e) {
        nubeCfg = null;
        msg.style.color = 'var(--danger)';
        msg.textContent = 'No se pudo conectar. Revisá la URL y la clave. (' + (e && e.message ? e.message : 'error') + ')';
      });
    };
  }

  function exportar() {
    var blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var hoy = new Date();
    a.href = url;
    a.download = 'mis-finanzas-' + hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0') + '.json';
    a.click();
    URL.revokeObjectURL(url);
    cerrarModal(); toast('Copia descargada');
  }

  function importarArchivo(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data.meses) throw new Error('formato');
        estado = data; mesActivo = asegurarMesActual();
        guardar(); cerrarModal(); render(); toast('Copia restaurada');
      } catch (e) { toast('El archivo no es válido'); }
    };
    reader.readAsText(file);
  }

  // ---------- Helpers ----------
  function parseNum(s) {
    if (typeof s === 'number') return s;
    if (!s) return 0;
    s = String(s).replace(/\./g, '').replace(/\s/g, '').replace(',', '.').replace(/[^0-9.\-]/g, '');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }

  // Evalúa el monto. Si el usuario escribe una cuenta (ej: "200+120", "1500-300")
  // la resuelve automáticamente. Si es un número normal, usa parseNum.
  function evalMonto(s) {
    if (typeof s === 'number') return s;
    if (!s) return 0;
    var txt = String(s).trim();
    // ¿Hay una operación? (un dígito o ")" seguido de + - * /)
    if (/[0-9)]\s*[+\-*/]/.test(txt)) {
      // formato argentino: quitamos puntos de miles y pasamos coma a punto decimal
      var expr = txt.replace(/\./g, '').replace(/,/g, '.');
      if (/^[0-9+\-*/().\s]+$/.test(expr)) {
        try {
          var val = Function('"use strict";return (' + expr + ')')();
          if (typeof val === 'number' && isFinite(val)) return Math.max(0, val);
        } catch (e) { /* si falla, cae al parseNum de abajo */ }
      }
    }
    return parseNum(txt);
  }
  // Hasta 2 decimales: si se redondeaba, editar y guardar un monto con centavos lo cambiaba sin avisar
  function formatInput(n) { return (Number(n) || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 }); }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function escapeAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.classList.remove('con-accion');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  // Toast con un botón (por ejemplo "Deshacer"); queda unos segundos más para que dé tiempo a tocarlo
  function toastAccion(msg, etiqueta, fn) {
    var t = document.getElementById('toast');
    t.innerHTML = '';
    var span = document.createElement('span'); span.textContent = msg;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'toast-btn'; b.textContent = etiqueta;
    b.onclick = function () { clearTimeout(toastTimer); t.classList.remove('show', 'con-accion'); fn(); };
    t.appendChild(span); t.appendChild(b);
    t.classList.add('show', 'con-accion');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show', 'con-accion'); }, 9000);
  }

  // ============================================================
  //  INICIO
  // ============================================================
  function init() {
    cargar();
    cargarNubeCfg();
    // La nube manual (para el bot de Telegram) es cosa de la app de escritorio
    // (file://) — en la versión hosteada todo pasa por la cuenta de Google, así
    // que ignoramos cualquier config de nube vieja para no mezclar datos de un
    // registro compartido con los de cada cuenta.
    if (nubeActiva() && !esHosteado()) {
      // con nube: mostramos el mes actual provisorio y dejamos que nubeConectar
      // baje los datos reales antes de crear/guardar nada (para no pisar la nube)
      mesActivo = mesActualKey();
      render();
      actualizarIndicadorNube(true);
      nubeConectar();
    } else {
      mesActivo = asegurarMesActual(); // siempre arranca en el mes actual
      render();
    }

    document.getElementById('prevMonth').onclick = function () { irMes(-1); };
    document.getElementById('nextMonth').onclick = function () { irMes(1); };
    document.getElementById('hoyBtn').onclick = function () {
      var hoy = mesActualKey();
      if (!estado.meses[hoy]) asegurarMesActual();
      mesActivo = hoy; render();
    };
    // FAB de acciones rápidas (ahora vive en el medio de la barra de abajo,
    // no flotando aparte): un toque despliega 4 opciones (escanear QR, nuevo
    // mes, nuevo ingreso, nuevo gasto) con una animación.
    var fabWrap = document.getElementById('fabWrap');
    var fabBackdrop = document.getElementById('fabBackdrop');
    function fabAbierto(v) {
      fabWrap.classList.toggle('open', v);
      if (fabBackdrop) fabBackdrop.classList.toggle('show', v);
      document.getElementById('fabToggle').setAttribute('aria-expanded', v ? 'true' : 'false');
    }
    document.getElementById('fabToggle').onclick = function () { fabAbierto(!fabWrap.classList.contains('open')); };
    if (fabBackdrop) fabBackdrop.onclick = function () { fabAbierto(false); };
    document.getElementById('fabGasto').onclick = function () { fabAbierto(false); modalGasto(); };
    document.getElementById('fabQR').onclick = function () { fabAbierto(false); abrirEscanerQR(); };
    document.getElementById('fabIngreso').onclick = function () {
      fabAbierto(false);
      mostrarPagina('gastos');
      marcarNavActivo('gastos');
      agregarIngresoRapido();
      var sec = document.getElementById('ingresos');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    document.getElementById('fabCuota').onclick = function () {
      fabAbierto(false);
      mostrarPagina('deudas');
      marcarNavActivo('deudas');
      var pend = document.getElementById('deudasPendBody');
      if (pend) setTimeout(function () { pend.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
    };
    document.getElementById('fabPase').onclick = function () {
      fabAbierto(false);
      modalCompartido('pase');
    };
    document.getElementById('menuBtn').onclick = modalMenu;
    document.getElementById('ajPresBtn').onclick = function () {
      mostrarPagina('analiticas');
      var pb = document.getElementById('presupuestosBody');
      if (pb) setTimeout(function () { pb.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    };
    document.getElementById('ajCatBtn').onclick = modalNombresCategorias;
    document.getElementById('ajPendBtn').onclick = function () { modalPendientes(); };
    setTimeout(respaldoAutoMensual, 20000); // espera a que lleguen los datos de la nube antes de copiar
    document.getElementById('heroBackup').onclick = modalMenu;
    document.getElementById('heroScanQR').onclick = abrirEscanerQR;
    document.getElementById('heroAddGasto').onclick = function () { modalGasto(); };
    document.querySelectorAll('#heroSimToggle [data-sim]').forEach(function (b) {
      b.onclick = function () {
        heroSimular = b.getAttribute('data-sim') === '1';
        updateKPIs(true);
      };
    });
    document.getElementById('heroEyeBtn').onclick = function () {
      saldoOculto = !saldoOculto;
      localStorage.setItem('misFinanzas_saldoOculto', saldoOculto ? '1' : '0');
      updateKPIs(false);
    };
    document.getElementById('addDeudaBtn').onclick = function () { modalDeuda(); };
    document.getElementById('exportarAnaliticasBtn').onclick = exportar;
    document.getElementById('verHistorialBtn').onclick = function () {
      mostrarPagina('historial');
      marcarNavActivo('historial');
    };
    document.getElementById('analiticasNavBtn').onclick = function () {
      mostrarPagina('analiticas');
      marcarNavActivo('analiticas');
    };
    document.getElementById('gastosAddBtn').onclick = function () { modalGasto(); };

    // ---- Tema (botón del encabezado + selector de Ajustes) ----
    aplicarTema(temaPreferidoInicial(), false);
    document.getElementById('temaBtn').onclick = function () { aplicarTema(temaActual() === 'claro' ? 'oscuro' : 'claro', true); };
    document.getElementById('temaClaroBtn').onclick = function () { aplicarTema('claro', true); };
    document.getElementById('temaOscuroBtn').onclick = function () { aplicarTema('oscuro', true); };

    // ---- Ajustes (la rueda del encabezado alterna entre Ajustes y la página anterior) ----
    document.getElementById('ajustesBtn').onclick = function () {
      mostrarPagina(vistaActual === 'ajustes' ? paginaAntesDeAjustes : 'ajustes');
    };
    document.getElementById('ajVoz1').onclick = function () { setVozAsistente('1'); };
    document.getElementById('ajVoz2').onclick = function () { setVozAsistente('2'); };
    document.getElementById('ajLeerSw').onclick = function () { chatSetVoz(!chatVozActivada); };
    // Cuenta y compartir: lo que antes estaba en el encabezado y en los modales, ahora en Ajustes
    document.getElementById('cuentaInvitarBtn').onclick = function () {
      if (!modoCuenta || !miUsuario) { toast('Iniciá sesión con Google para compartir tu proyecto.'); return; }
      modalCuenta();
    };
    document.getElementById('notifBtn').onclick = activarNotificaciones;
    document.getElementById('telegramBtn').onclick = function () { if (modoCuenta) vincularTelegram(); else modalNube(); };

    // ---- Análisis: chips que llevan a cada bloque + editar presupuestos ----
    document.querySelectorAll('#anaChips [data-ir]').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('#anaChips [data-ir]').forEach(function (x) { x.classList.toggle('on', x === b); });
        var dest = document.getElementById(b.getAttribute('data-ir'));
        if (dest) dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    document.getElementById('presEditarBtn').onclick = modalElegirPresupuesto;

    // toggle del gráfico: semanal / mensual / anual
    document.querySelectorAll('#evoToggle button, #evoToggleDesk button').forEach(function (b) {
      b.onclick = function () {
        evoModo = b.getAttribute('data-modo');
        document.querySelectorAll('#evoToggle button, #evoToggleDesk button').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-modo') === evoModo); });
        renderEvolucion(true);
        renderInicioPC();
      };
    });

    // ---- Inicio en PC: accesos y barra del asistente ----
    var irA = function (pag) { mostrarPagina(pag); marcarNavActivo(pag); };
    document.getElementById('ultMovVerTodo').onclick = function () { irA('historial'); };
    document.getElementById('deudasDeskVerTodo').onclick = function () { irA('deudas'); };
    document.getElementById('presDeskEditar').onclick = modalElegirPresupuesto;
    document.getElementById('kpiPendRevisar').onclick = modalPendientes;
    document.getElementById('miniCal').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.id === 'calPrev' || b.id === 'calNext') {
        if (!calLunes) calLunes = lunesDe(new Date());
        calLunes = new Date(calLunes.getFullYear(), calLunes.getMonth(), calLunes.getDate() + (b.id === 'calNext' ? 7 : -7));
      } else if (b.id === 'calHoy') { calLunes = lunesDe(new Date()); calSel = null; }
      else if (b.getAttribute('data-iso')) { var iso = b.getAttribute('data-iso'); calSel = (calSel === iso) ? null : iso; }
      renderInicioPC();
    });
    function preguntarAlAsistente(texto) {
      if (!modoCuenta || !miProyectoId) { toast('Iniciá sesión primero.'); return; }
      abrirChat('chat');
      if (texto) setTimeout(function () { enviarMensajeChat(texto); }, 350);
    }
    document.querySelectorAll('#askBar [data-ask]').forEach(function (b) {
      b.onclick = function () { preguntarAlAsistente(b.getAttribute('data-ask')); };
    });
    document.getElementById('askForm').onsubmit = function (e) {
      e.preventDefault();
      var inp = document.getElementById('askInput'), t = inp.value.trim();
      if (!t) { preguntarAlAsistente(''); return; }
      inp.value = '';
      preguntarAlAsistente(t);
    };
    document.getElementById('askMic').onclick = function () { abrirChat('voz'); };
    document.getElementById('modalBack').addEventListener('click', function (e) {
      if (e.target === this) cerrarModal();
    });
    document.getElementById('qrScanClose').onclick = cerrarEscanerQR;
    document.getElementById('bcClose').onclick = cerrarEscanerBarras;
    document.getElementById('atajoNuevoBtn').onclick = modalNuevoAtajo;
    document.getElementById('apkDetectorBtn').onclick = function () {
      try { window.MisFinanzasApk.abrirDetector(); } catch (e) { toast('No se pudo abrir el detector.'); }
    };
    document.getElementById('atajosLista').addEventListener('click', function (e) {
      var b = e.target.closest('[data-revocar]');
      if (b) revocarAtajo(b.getAttribute('data-revocar'), b.getAttribute('data-nombre'));
    });
    document.getElementById('pendBtn').onclick = modalPendientes;
    document.getElementById('modal').addEventListener('click', pendienteClick);
    document.getElementById('modal').addEventListener('change', pendienteCambio);
    var lcBox = document.getElementById('listaCompra');
    lcBox.addEventListener('click', listaCompraClick);
    lcBox.addEventListener('change', function (e) {
      if (e.target.getAttribute('data-lc') !== 'super') return;
      if (miRol === 'lector') { toast('Tu cuenta es de solo lectura.'); renderListaCompra(); return; }
      listaCompra().super = e.target.value; guardar(); document.getElementById('bcSuper').textContent = superNombre(e.target.value);
    });
    document.getElementById('chatFab').onclick = function () { abrirChat(); };
    // La interfaz del chat (escritura, adjuntos, historial, voz) la conectan asistente-chat.js y asistente.js
    chatVozActualizarUI();
    renderAjustes();
    document.getElementById('importFile').addEventListener('change', function (e) {
      if (e.target.files[0]) importarArchivo(e.target.files[0]);
      e.target.value = '';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarModal(); });

    // Barra de navegación inferior: cada sección es su propia página completa
    // (ya no hay cajón lateral ni scroll-anchors — todo pasa por mostrarPagina).
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    navLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var pagina = a.getAttribute('data-page');
        marcarNavActivo(pagina);
        mostrarPagina(pagina);
      });
    });

    // filtros de la página de Historial
    ['histFiltroMes', 'histFiltroCat', 'histOrden', 'histFiltroTipo', 'histFiltroOrigen', 'histFiltroPor'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', function () { histLimite = 80; renderHistorial(); });
    });
    var histBuscar = document.getElementById('histBuscar');
    if (histBuscar) histBuscar.addEventListener('input', function () { histLimite = 80; renderHistorial(); });

    // Si se abrió con una acción (widget, aviso, atajo) manda la acción; si no, vuelve a donde estaba
    if (!location.search) restaurarLugar();
    escucharLugar();
    manejarAccesoDirecto();
    iniciarAuth(); // no hace nada si es el archivo local (file://)
  }

  // Atajos del manifest (mantener apretado el ícono de la app): ?accion=gasto
  // abre el modal de agregar gasto, ?accion=ingreso agrega una fila de ingreso
  // rápido, ?accion=chat abre el asistente.
  function escucharAvisosSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.tipo !== 'abrir' || !d.url) return;
      var q = new URLSearchParams(String(d.url).split('?')[1] || '');
      if (q.get('pendiente')) abrirPendienteDesdeAviso(q.get('pendiente'), q.get('nota') === '1');
      else if (q.get('pendientes')) modalPendientes();
    });
  }
  function manejarAccesoDirecto() {
    escucharAvisosSW();
    var params = new URLSearchParams(location.search);
    var pend = params.get('pendiente');
    if (pend) {
      var pn = params.get('nota') === '1';
      history.replaceState(null, '', location.pathname);
      setTimeout(function () { abrirPendienteDesdeAviso(pend, pn); }, 1200);   // respiro para que termine el login
      return;
    }
    if (params.get('pendientes')) {      // aviso de la revisión diaria de Mercado Pago
      history.replaceState(null, '', location.pathname);
      setTimeout(function () { modalPendientes(); }, 1200);
      return;
    }
    var accion = params.get('accion');
    if (!accion) return;
    history.replaceState(null, '', location.pathname); // que un refresh no repita la acción
    if (accion === 'gasto') {
      modalGasto();
    } else if (accion === 'ingreso') {
      mostrarPagina('gastos');
      marcarNavActivo('gastos');
      agregarIngresoRapido();
      var sec = document.getElementById('ingresos');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (accion === 'chat') {
      // pequeño respiro para que termine de resolverse el login antes de abrir el chat
      setTimeout(abrirChat, 700);
    } else if (accion === 'qr') {
      // (widget del APK) abre el lector de QR de tickets; mismo respiro que el chat por el login
      setTimeout(abrirEscanerQR, 700);
    }
  }

  // Botón "atrás" del APK de Android: cierra lo que esté abierto (lectores, ventanas, asistente)
  // antes de salir de la app. Devuelve true si cerró algo.
  window.mfAtras = function () {
    function abierto(id) { var el = document.getElementById(id); return !!(el && el.classList.contains('open')); }
    if (abierto('qrScanBack')) { cerrarEscanerQR(); return true; }
    if (abierto('bcScanBack')) { cerrarEscanerBarras(); return true; }
    if (abierto('modalBack')) { cerrarModal(); return true; }
    if (abierto('chatBack')) { cerrarChat(); return true; }
    return false;
  };

  // Puente mínimo hacia asistente.js (pantalla de voz y reproductor): le da acceso
  // al chat existente sin duplicar su lógica ni exponer el estado de la app.
  window.MisFinanzas = {
    enviarMensaje: enviarMensajeChat,
    puedeUsarChat: function () { return !!(modoCuenta && miProyectoId); },
    estaEnviando: function () { return chatEnviando; },
    registrarVoz: function (v) { chatVozExterna = v; },
    vozActivada: function () { return chatVozActivada; },
    setVozActivada: chatSetVoz,
    getVoz: function () { return vozAsistente; },
    setVoz: setVozAsistente,
    micDisponible: chatMicDisponible,
    // Pide el audio de una frase a la Edge Function `tts` (ElevenLabs). Usa la sesión
    // de Google del usuario; devuelve la Response (el llamador lee el blob).
    ttsFetch: function (cuerpo, senal) {
      if (!sbClient) return Promise.reject(new Error('sin sesión'));
      return sbClient.auth.getSession().then(function (r) {
        var s = r.data && r.data.session;
        if (!s) throw new Error('sin sesión');
        return fetch(CUENTA_URL + '/functions/v1/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.access_token, 'apikey': CUENTA_ANON_KEY },
          body: JSON.stringify(cuerpo),
          signal: senal
        });
      });
    },
    abrir: abrirChat,
    cerrar: cerrarChat,
    toast: toast,
    ico: ico,
    // ---- Conversación (la interfaz la lee y la maneja desde acá) ----
    mensajes: function () { return chatHistorial; },
    titulo: chatTituloActual,
    sesionId: function () { return chatSesionId; },
    suscribir: suscribirChat,
    detener: chatDetener,
    regenerar: chatRegenerar,
    deshacer: function (m) { return deshacerCambiosChat(m); },
    hablar: function (texto, alTerminar) { chatHablar(texto, alTerminar); },   // solo por un toque del usuario (botón "Escuchar")
    nombreUsuario: chatNombreUsuario,
    sugerencias: sugerenciasChat,
    htmlTarjetaGasto: chatTarjetaHTML,
    escanearBarras: function () { abrirEscanerBarras(); },
    // ---- Historial ----
    asegurarNube: chatAsegurarNube,
    nube: chatNubeActiva,
    listarConversaciones: chatListarSesiones,
    nuevaConversacion: chatIniciarNueva,
    cargarConversacion: chatCargarSesion,
    renombrarConversacion: chatRenombrarSesion,
    eliminarConversacion: chatEliminarSesion,
    eliminarTodasConversaciones: chatEliminarTodo,
    exportarConversaciones: chatExportar,
    // ---- Preferencias ----
    prefs: function () { return asisPrefs; },
    setPrefs: setAsisPrefs,
    fmt: fmt
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
