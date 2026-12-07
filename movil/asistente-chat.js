/* ===========================================================
   Mis Finanzas AI — Interfaz del chat de texto
   Dibuja mensajes (Markdown, tablas, tarjetas con datos reales), la barra de escritura (campo que
   crece, adjuntos, dictado a texto, enviar / detener), el historial (renombrar, eliminar, buscar) y
   la configuración. No guarda datos ni llama a la IA: todo eso lo hace el motor de app.js, al que
   se conecta por window.MisFinanzas. En este modo NUNCA se reproduce audio solo.
   =========================================================== */
(function () {
  'use strict';
  var MF = window.MisFinanzas;
  if (!MF) return;
  var MD = window.MFMarkdown, ADJ = window.MFAdj;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return MD.escapar(s); }
  var fmt = MF.fmt;
  var reducirMov = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  // ---------- Íconos ----------
  var I = {
    copiar: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 012-2h9"/>',
    sonido: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    regenerar: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
    deshacer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    onda: '<path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2"/>',
    enviar: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    detener: null,
    pdf: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    hoja: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M8.5 12h7M8.5 16h7M12 11v6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    pie: '<path d="M12 3v9h9a9 9 0 11-9-9z"/><path d="M15.5 3.6A9 9 0 0120.4 8.5H15.5z"/>',
    tendencia: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    meta: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    billete: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    puntos: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
  };
  function svg(n, t, w) {
    if (n === 'detener') return '<svg width="' + (t || 20) + '" height="' + (t || 20) + '" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';
    return '<svg width="' + (t || 20) + '" height="' + (t || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>';
  }

  // ---------- Estado de la interfaz ----------
  var renderizados = {};        // ids de mensajes ya dibujados (para animar solo los nuevos)
  var enviando = false;
  var parcial = '';
  var cerca = true;             // el usuario está leyendo lo último (se acompaña el scroll)
  var dictando = false, dictBase = '', dictRec = null, dictT0 = 0, dictTimer = 0, dictMic = null, dictRaf = 0, dictPulso = 0;
  var listaConv = [];           // [{ id, titulo, actualizado }]
  var avatarVacio = null;

  // ---------- Mensajes ----------
  function textoSinConfirmacion(m) { return (m.cards && m.cards.length) ? m.texto.replace(/\n\n✅ [^\n]*/, '') : m.texto; }

  function chipsAdjuntos(lista) {
    if (!lista || !lista.length) return '';
    return '<div class="as-msg-adj">' + lista.map(function (a) {
      return '<span class="as-adj-mini ' + esc(a.tipo || '') + '">' + svg(a.tipo === 'excel' || a.tipo === 'csv' ? 'hoja' : 'pdf', 14) + '<span>' + esc(a.nombre) + '</span></span>';
    }).join('') + '</div>';
  }

  // Tarjetas con datos reales (ver datosVisualChat en app.js)
  function barra(pct, cls) { return '<div class="as-bar"><i class="' + (cls || '') + '" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>'; }
  function tarjetaVisual(v) {
    if (!v || !v.tipo) return '';
    if (v.tipo === 'gastos_categorias') {
      var max = Math.max.apply(null, v.serie.map(function (s) { return s.total; }).concat([1]));
      var graf = v.serie.length > 1 ? '<div class="as-spark" aria-hidden="true">' + v.serie.map(function (s) {
        return '<span class="' + (s.actual ? 'on' : '') + '"><i style="height:' + Math.max(8, Math.round(s.total / max * 100)) + '%"></i><em>' + esc(s.mes) + '</em></span>';
      }).join('') + '</div>' : '';
      var badge = v.variacionPct == null ? '' : '<span class="as-badge ' + (v.variacionPct > 0 ? 'up' : 'dn') + '">' + (v.variacionPct > 0 ? '↑' : '↓') + ' ' + Math.abs(v.variacionPct) + ' % vs. ' + esc(String(v.mesAnterior || 'mes anterior').split(' ')[0].toLowerCase()) + '</span>';
      return '<div class="as-card-d"><div class="as-card-top"><div><div class="as-k">Gasto total · ' + esc(v.mes) + '</div><div class="as-big">' + fmt(v.total) + '</div>' + badge + '</div>' + graf + '</div>' +
        '<div class="as-filas">' + v.filas.map(function (f, i) {
          return '<div class="as-fila-d"><div class="as-fila-h"><b>' + esc(f.nombre) + '</b><span>' + fmt(f.monto) + ' · ' + f.pct + ' %</span></div>' + barra(f.pct * (100 / Math.max(v.filas[0].pct, 1)) * 0.98, 't' + Math.min(i, 3)) + '</div>';
        }).join('') + '</div></div>';
    }
    if (v.tipo === 'comparacion_meses') {
      return '<div class="as-card-d"><div class="as-tabla-d"><table><thead><tr><th>Categoría</th><th class="n">' + esc(String(v.anterior).split(' ')[0]) + '</th><th class="n">' + esc(String(v.actual).split(' ')[0]) + '</th><th class="n">Var.</th></tr></thead><tbody>' +
        v.filas.map(function (f) {
          var p = f.pct;
          return '<tr><td><b>' + esc(f.nombre) + '</b></td><td class="n">' + fmt(f.anterior) + '</td><td class="n">' + fmt(f.actual) + '</td><td class="n ' + (p == null ? '' : p > 0 ? 'up' : 'dn') + '">' + (p == null ? '—' : (p > 0 ? '+' : '') + p + ' %') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }
    if (v.tipo === 'presupuestos') {
      return '<div class="as-card-d"><div class="as-k">Presupuestos · ' + esc(v.mes) + '</div><div class="as-filas">' + v.filas.map(function (f) {
        var cls = f.pct > 100 ? 'bad' : f.pct >= 75 ? 'warn' : 'ok';
        return '<div class="as-fila-d"><div class="as-fila-h"><b>' + esc(f.nombre) + '</b><span>' + fmt(f.gastado) + ' de ' + fmt(f.tope) + ' · ' + f.pct + ' %</span></div>' + barra(f.pct, cls) + '</div>';
      }).join('') + '</div></div>';
    }
    if (v.tipo === 'proyeccion') {
      return '<div class="as-card-d"><div class="as-k">Cierre estimado · ' + esc(v.mes) + '</div><div class="as-tiles">' +
        '<div><small>Gastado hasta hoy</small><b>' + fmt(v.gastado) + '</b></div>' +
        '<div><small>Gasto proyectado</small><b>' + fmt(v.proyectado) + '</b></div>' +
        '<div><small>Balance proyectado</small><b class="' + (v.balanceProyectado < 0 ? 'up' : 'dn') + '">' + fmt(v.balanceProyectado) + '</b></div>' +
        (v.porDia != null ? '<div><small>Podés gastar por día</small><b>' + fmt(v.porDia) + '</b></div>' : '') +
        '</div><p class="as-nota-d">Estimación por ritmo: puede sobrestimar si ya cargaste los gastos fijos del mes.</p></div>';
    }
    return '';
  }

  function accionesHTML(m, i, esUltima) {
    var b = '<button type="button" data-act="copiar" data-i="' + i + '" aria-label="Copiar respuesta" title="Copiar">' + svg('copiar') + '</button>' +
      '<button type="button" data-act="escuchar" data-i="' + i + '" aria-label="Escuchar respuesta" title="Escuchar">' + svg('sonido') + '</button>';
    if (esUltima && !enviando) b += '<button type="button" data-act="regenerar" data-i="' + i + '" aria-label="Generar de nuevo la respuesta" title="Generar de nuevo">' + svg('regenerar') + '</button>';
    if (m.snap) b += '<button type="button" data-act="deshacer" data-i="' + i + '" aria-label="Deshacer los cambios" title="Deshacer los cambios">' + svg('deshacer') + '</button>';
    return '<div class="as-acc">' + b + '</div>';
  }

  function mensajeHTML(m, i, esUltima, nuevo) {
    var anim = nuevo ? ' in' : '';
    if (m.rol === 'user') {
      return '<div class="as-msg user' + anim + '">' + chipsAdjuntos(m.adjuntos) + '<div class="as-burbuja">' + esc(m.texto).replace(/\n/g, '<br>') + '</div>' + (m.origen === 'voz' ? '<span class="as-via">' + svg('onda', 12) + ' por voz</span>' : '') + '</div>';
    }
    var tarjetas = (m.cards || []).map(function (c, j) { return MF.htmlTarjetaGasto(c, i, j); }).join('');
    var seg = (esUltima && !enviando && m.seguimientos && m.seguimientos.length)
      ? '<div class="as-seg-chips">' + m.seguimientos.map(function (s) { return '<button type="button" class="as-chip" data-q="' + esc(s.pregunta) + '">' + esc(s.texto) + '</button>'; }).join('') + '</div>' : '';
    return '<div class="as-msg ia' + anim + (m.falla ? ' falla' : '') + '"><div class="as-body">' + MD.render(textoSinConfirmacion(m)) + '</div>' +
      (m.detenido ? '<div class="as-det">Respuesta detenida</div>' : '') +
      (m.visual ? tarjetaVisual(m.visual) : '') + tarjetas + accionesHTML(m, i, esUltima) + seg + '</div>';
  }

  function vacioHTML() {
    var cartas = [
      ['pie', 'Analizar mis gastos', '¿En qué categorías estoy gastando más?', '¿En qué categorías estoy gastando más este mes?'],
      ['tendencia', 'Mi situación financiera', 'Analizá mis ingresos, gastos y ahorros.', '¿Cómo vengo este mes? Analizá mis ingresos, gastos y ahorros.'],
      ['meta', 'Ayudarme a ahorrar', '¿Cuánto podría ahorrar este mes?', '¿Cuánto podría ahorrar este mes y en qué categoría me conviene ajustar para ahorrar más?'],
      ['billete', 'Consultar movimientos', 'Mostrame mis últimos gastos.', 'Mostrame mis últimos gastos.']
    ];
    var dinamicas = (MF.sugerencias ? MF.sugerencias() : []).slice(0, 2);
    return '<div class="as-vacio"><div class="as-vacio-av" id="asVacioAv"></div>' +
      '<h1>¿En qué puedo ayudarte hoy?</h1><p>Analizá tus finanzas, organizá tus gastos y tomá mejores decisiones con inteligencia artificial.</p>' +
      '<div class="as-cartas">' + cartas.map(function (c) {
        return '<button type="button" class="as-carta" data-q="' + esc(c[3]) + '"><span class="as-ico">' + svg(c[0], 22, 1.8) + '</span><span><b>' + esc(c[1]) + '</b><small>' + esc(c[2]) + '</small></span></button>';
      }).join('') + '</div>' +
      (dinamicas.length ? '<div class="as-seg-chips c">' + dinamicas.map(function (s) { return '<button type="button" class="as-chip" data-q="' + esc(s.pregunta) + '">' + esc(s.texto) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }

  function render() {
    var box = $('chatMensajes');
    if (!box) return;
    var msgs = MF.mensajes();
    box.classList.toggle('chat-vacio', !msgs.length && !enviando);
    if (avatarVacio) { avatarVacio.destruir(); avatarVacio = null; }
    if (!msgs.length && !enviando) {
      box.innerHTML = vacioHTML();
      var av = $('asVacioAv');
      if (av && window.MFAvatar) avatarVacio = MFAvatar.crear(av, { voz: MF.getVoz() });
      renderizados = {};
    } else {
      var html = msgs.map(function (m, i) {
        var nuevo = m.id && !renderizados[m.id];
        if (m.id) renderizados[m.id] = true;
        return mensajeHTML(m, i, i === msgs.length - 1, nuevo);
      }).join('');
      if (enviando) html += '<div class="as-msg ia live" id="asVivo">' + (parcial ? '<div class="as-body">' + MD.render(parcial) + '</div>' : '<div class="as-typing"><span class="mfa-logo sm"></span><span class="as-sk"></span></div>') + '</div>';
      box.innerHTML = html;
      if (cerca || enviando) irAbajo(true);
    }
    pintarTitulo();
    pintarComposer();
    actualizarBotonAbajo();
  }

  // Texto de la IA llegando: se actualiza solo la burbuja en vivo (no se redibuja todo), como mucho una vez por cuadro
  var rafParcial = 0;
  function alParcial(t) {
    parcial = t;
    if (rafParcial) return;
    rafParcial = requestAnimationFrame(function () {
      rafParcial = 0;
      var el = $('asVivo');
      if (!el) return;
      el.innerHTML = parcial ? '<div class="as-body">' + MD.render(parcial) + '</div>' : '<div class="as-typing"><span class="mfa-logo sm"></span><span class="as-sk"></span></div>';
      if (cerca) irAbajo(false);
    });
  }

  // ---------- Scroll ----------
  function irAbajo(instantaneo) {
    var sc = document.querySelector('#chatPanel .as-scroll'); if (!sc) return;
    var box = $('chatMensajes');
    box.scrollTo ? box.scrollTo({ top: box.scrollHeight, behavior: (instantaneo || reducirMov) ? 'auto' : 'smooth' }) : (box.scrollTop = box.scrollHeight);
  }
  function actualizarBotonAbajo() {
    var box = $('chatMensajes'), b = $('chatAbajo'); if (!box || !b) return;
    var lejos = box.scrollHeight - box.scrollTop - box.clientHeight;
    cerca = lejos < 90;
    b.classList.toggle('on', !box.classList.contains('chat-vacio') && !cerca && box.scrollHeight > box.clientHeight + 40);
  }

  // ---------- Título y composer ----------
  function pintarTitulo() { var t = $('asTitulo'); if (t) t.textContent = MF.titulo() || 'Mis Finanzas AI'; }

  function pintarComposer() {
    var inp = $('chatInput'), b = $('chatSendBtn'), form = $('chatForm');
    if (!inp || !b) return;
    var hayTexto = !!inp.value.trim();
    var listos = ADJ.hayListos(), procesando = ADJ.procesando(), hayAdj = ADJ.todos().length > 0;
    var vozOk = MF.micDisponible();
    var modo = enviando ? 'detener' : (hayTexto || listos) ? 'enviar' : (vozOk ? 'voz' : 'enviar');
    b.setAttribute('data-modo', modo);
    b.disabled = false;
    b.classList.toggle('off', modo === 'enviar' && (!(hayTexto || listos) || procesando));
    b.setAttribute('aria-disabled', b.classList.contains('off') ? 'true' : 'false');
    b.innerHTML = modo === 'detener' ? svg('detener', 20) : modo === 'enviar' ? svg('enviar', 22, 2.4) : svg('onda', 22, 2.2);
    b.setAttribute('aria-label', modo === 'detener' ? 'Detener la respuesta' : modo === 'enviar' ? 'Enviar mensaje' : 'Conversar por voz');
    var estado = enviando ? 'generando' : dictando ? 'dictando' : hayAdj ? 'adjuntos' : hayTexto ? 'escribiendo' : 'reposo';
    form.setAttribute('data-estado', estado);
    var mic = $('chatMicBtn'); if (mic) mic.style.display = MF.micDisponible() ? '' : 'none';
    inp.placeholder = MF.mensajes().length ? 'Respondé a Mis Finanzas AI' : 'Preguntale a Mis Finanzas AI';
    inp.disabled = false;
  }
  function autoCrecer() {
    var inp = $('chatInput'); if (!inp) return;
    inp.style.height = 'auto';
    inp.style.height = Math.min(inp.scrollHeight, 168) + 'px';
    inp.classList.toggle('scroll', inp.scrollHeight > 168);
  }

  function enviar(texto) {
    var inp = $('chatInput');
    if (enviando) return;
    texto = (texto != null ? texto : inp.value).trim();
    if (ADJ.procesando()) { MF.toast('Esperá un segundo: todavía estoy preparando tus archivos.'); return; }
    var adj = ADJ.paraEnviar();
    if (!texto && !adj.bin.length && !adj.texto.length) return;
    if (texto === (inp.value || '').trim()) { inp.value = ''; autoCrecer(); }
    cerca = true;
    // Archivos que fallaron no se mandan: se avisa
    var errores = ADJ.todos().filter(function (a) { return a.estado === 'error'; });
    if (errores.length) MF.toast('No mandé ' + errores.length + (errores.length === 1 ? ' archivo' : ' archivos') + ' que no pude leer.');
    ADJ.limpiar();
    MF.enviarMensaje(texto, null, { modo: 'texto', adjuntos: adj });
  }

  function accionPrincipal() {
    var modo = $('chatSendBtn').getAttribute('data-modo');
    if (modo === 'detener') { MF.detener(); return; }
    if (modo === 'voz') { if (window.MFAsis) MFAsis.abrirVoz(); return; }
    if ($('chatSendBtn').classList.contains('off')) return;
    enviar();
  }

  // ---------- Adjuntos: vista previa ----------
  function renderAdjuntos(lista) {
    var cont = $('asAdjuntos'); if (!cont) return;
    cont.hidden = !lista.length;
    cont.innerHTML = lista.map(function (a) {
      var ico = a.vista ? '<img src="' + esc(a.vista) + '" alt="">' : svg(a.tipo === 'excel' || a.tipo === 'csv' ? 'hoja' : 'pdf', 22);
      var detalle = a.estado === 'error' ? esc(a.error || 'No se pudo leer') : a.estado === 'procesando' ? 'Preparando…' : (a.tipo === 'imagen' ? 'Imagen' : a.tipo === 'pdf' ? 'PDF' : a.tipo === 'csv' ? 'CSV' : 'Excel') + ' · ' + ADJ.tamano(a.tam);
      return '<div class="as-adj-it ' + esc(a.estado) + ' ' + esc(a.tipo) + '" data-id="' + esc(a.id) + '"><span class="as-adj-ico">' + ico + (a.estado === 'procesando' ? '<i class="as-spin"></i>' : '') + '</span>' +
        '<span class="as-adj-t"><b title="' + esc(a.nombre) + '">' + esc(a.nombre) + '</b><small>' + detalle + '</small></span>' +
        '<button type="button" class="as-adj-x" data-quitar="' + esc(a.id) + '" aria-label="Quitar ' + esc(a.nombre) + '">' + svg('x', 14, 2.4) + '</button></div>';
    }).join('');
    pintarComposer();
  }
  function quitarAdjunto(id) {
    var el = document.querySelector('#asAdjuntos [data-id="' + id + '"]');
    if (el && !reducirMov) { el.classList.add('out'); setTimeout(function () { ADJ.quitar(id); }, 160); } else ADJ.quitar(id);
  }
  function agregarArchivos(archivos) {
    var rech = ADJ.agregar(archivos);
    if (rech.length) MF.toast(rech[0] + (rech.length > 1 ? ' (+' + (rech.length - 1) + ' más)' : ''));
  }

  // ---------- Hojas (adjuntar / configuración) y diálogo ----------
  function abrirHoja(back) { back.hidden = false; requestAnimationFrame(function () { back.classList.add('on'); }); }
  function cerrarHoja(back, cb) {
    back.classList.remove('on');
    setTimeout(function () { back.hidden = true; if (cb) cb(); }, reducirMov ? 0 : 200);
  }
  function dialogo(opc) {
    return new Promise(function (resolver) {
      var back = $('asDlgBack'), inp = $('asDlgInput');
      $('asDlgT').textContent = opc.titulo; $('asDlgP').textContent = opc.texto || ''; $('asDlgP').hidden = !opc.texto;
      inp.hidden = !opc.input; if (opc.input) inp.value = opc.valor || '';
      var si = $('asDlgSi'); si.textContent = opc.aceptar || 'Aceptar'; si.classList.toggle('bad', !!opc.peligro);
      function fin(v) { back.classList.remove('on'); setTimeout(function () { back.hidden = true; }, reducirMov ? 0 : 160); si.onclick = $('asDlgNo').onclick = back.onclick = inp.onkeydown = null; resolver(v); }
      si.onclick = function () { fin(opc.input ? inp.value.trim() : true); };
      $('asDlgNo').onclick = function () { fin(null); };
      back.onclick = function (e) { if (e.target === back) fin(null); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); fin(inp.value.trim()); } else if (e.key === 'Escape') { e.stopPropagation(); fin(null); } };
      back.hidden = false; requestAnimationFrame(function () { back.classList.add('on'); if (opc.input) { inp.focus(); inp.select(); } else si.focus(); });
    });
  }

  // ---------- Configuración ----------
  function pintarAjustes() {
    var p = MF.prefs();
    Array.prototype.forEach.call(document.querySelectorAll('#asLongitud button'), function (b) {
      var on = b.getAttribute('data-v') === p.longitud; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#asPausa button'), function (b) {
      var on = b.getAttribute('data-v') === (p.pausa || 'normal'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    function sw(id, v) { var e = $(id); e.classList.toggle('on', !!v); e.setAttribute('aria-checked', v ? 'true' : 'false'); }
    sw('asSwTarjetas', p.tarjetas); sw('asSwHablar', MF.vozActivada()); sw('asSwInterrumpir', p.interrumpir);
    $('asVel').value = p.velocidad; $('asVelVal').textContent = String(p.velocidad).replace('.', ',') + (String(p.velocidad).indexOf('.') === -1 ? ',0' : '') + '×';
    $('asVozNombre').textContent = MF.getVoz() === '2' ? 'Voz 2 · Hombre' : 'Voz 1 · Mujer';
    $('asNotaNube').textContent = MF.nube() ? 'Tus conversaciones son privadas: solo vos las ves, aunque compartas el proyecto.' : 'Tus conversaciones se guardan en los datos del proyecto (las ven los colaboradores). Para que sean privadas, ejecutá nube/14-asistente-conversaciones.sql en Supabase.';
  }
  function abrirAjustes() { pintarAjustes(); abrirHoja($('asAjBack')); }

  function exportar() {
    MF.exportarConversaciones().then(function (datos) {
      if (!datos.length) { MF.toast('Todavía no hay conversaciones para exportar.'); return; }
      var blob = new Blob([JSON.stringify({ exportado: new Date().toISOString(), conversaciones: datos }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mis-finanzas-ai-conversaciones.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }, function () { MF.toast('No pude exportar las conversaciones.'); });
  }

  // ---------- Historial ----------
  function grupoDe(ts) {
    var h = new Date(); h.setHours(0, 0, 0, 0);
    var d = (h.getTime() - ts) / 86400000;
    return ts >= h.getTime() ? 'Hoy' : d <= 1 ? 'Ayer' : d <= 7 ? 'Últimos 7 días' : 'Anteriores';
  }
  function pintarHistorial() {
    var cont = $('chatHistorialLista'); if (!cont) return;
    var q = ($('asBuscar').value || '').trim().toLowerCase();
    var lista = listaConv.filter(function (c) { return !q || (c.titulo || '').toLowerCase().indexOf(q) !== -1; });
    if (!lista.length) { cont.innerHTML = '<div class="chat-hist-vacio">' + (q ? 'No encontré conversaciones con ese texto.' : 'Todavía no tenés conversaciones guardadas.') + '</div>'; return; }
    var html = '', ult = '', activa = MF.sesionId();
    lista.forEach(function (c) {
      var g = grupoDe(c.actualizado);
      if (g !== ult) { html += '<div class="as-grupo-h">' + g + '</div>'; ult = g; }
      html += '<div class="as-conv' + (c.id === activa ? ' on' : '') + '" role="listitem"><button type="button" class="as-conv-t" data-id="' + esc(c.id) + '"><span>' + esc(c.titulo || 'Conversación') + '</span></button>' +
        '<button type="button" class="as-conv-m" data-menu="' + esc(c.id) + '" aria-label="Opciones de ' + esc(c.titulo || 'la conversación') + '" aria-haspopup="menu">' + svg('puntos', 18) + '</button></div>';
    });
    cont.innerHTML = html;
  }
  function refrescarHistorial() {
    MF.listarConversaciones().then(function (l) { listaConv = l; pintarHistorial(); }, function () { listaConv = []; pintarHistorial(); });
  }
  function abrirDrawer(si) {
    var panel = $('chatPanel');
    panel.classList.toggle('modo-historial', si);
    $('chatHistorialBtn').setAttribute('aria-expanded', si ? 'true' : 'false');
    if (si) refrescarHistorial(); else cerrarMenuConv();
  }
  var menuId = null;
  function cerrarMenuConv() { $('asMenuConv').hidden = true; menuId = null; }
  function abrirMenuConv(id, boton) {
    var m = $('asMenuConv'), r = boton.getBoundingClientRect(), p = $('chatPanel').getBoundingClientRect();
    menuId = id; m.hidden = false;
    m.style.top = Math.min(r.bottom - p.top + 4, p.height - 110) + 'px';
    m.style.left = Math.max(8, Math.min(r.left - p.left - 100, p.width - 168)) + 'px';
    m.querySelector('button').focus();
  }
  function conv(id) { return listaConv.filter(function (c) { return c.id === id; })[0]; }

  // ---------- Dictado (voz a texto, se puede editar antes de enviar) ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function formatoT(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function barrasOnda(n) {
    var bs = $('asRecWave').children, t = Date.now() / 90;
    for (var i = 0; i < bs.length; i++) {
      var f = Math.abs(Math.sin(t + i * 0.9)) * 0.5 + 0.5;
      bs[i].style.transform = 'scaleY(' + (0.18 + Math.min(1, n) * f * 0.82).toFixed(2) + ')';
    }
  }
  function bucleOnda() {
    if (!dictando) return;
    var n = 0;
    try { n = dictMic ? dictMic.nivel() : 0; } catch (e) {}
    n = Math.max(n, dictPulso); dictPulso *= 0.92;
    barrasOnda(n);
    dictRaf = requestAnimationFrame(bucleOnda);
  }
  function iniciarDictado() {
    if (!SR || dictando || enviando) return;
    var inp = $('chatInput');
    dictBase = inp.value ? inp.value.replace(/\s+$/, '') + ' ' : '';
    var rec = new SR(); rec.lang = 'es-AR'; rec.interimResults = true; rec.continuous = true;
    var final = '';
    rec.onresult = function (e) {
      var parc = ''; final = '';
      for (var i = 0; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else parc += e.results[i][0].transcript; }
      inp.value = dictBase + (final + ' ' + parc).trim(); autoCrecer(); pintarComposer(); dictPulso = 0.7;
      inp.scrollTop = inp.scrollHeight;
    };
    rec.onerror = function (e) {
      var err = e && e.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') MF.toast('Permitime usar el micrófono para dictar.');
      else if (err === 'audio-capture') MF.toast('No encuentro un micrófono.');
      else if (err === 'no-speech') MF.toast('No te escuché. Probá de nuevo.');
      if (err !== 'aborted' && err !== 'no-speech') terminarDictado(false);
    };
    rec.onend = function () { if (dictando) terminarDictado(true); };
    dictRec = rec; dictando = true; dictT0 = Date.now();
    $('asRec').hidden = false; $('asCompFila').hidden = true; $('asRecT').textContent = '0:00';
    dictTimer = setInterval(function () { $('asRecT').textContent = formatoT(Math.round((Date.now() - dictT0) / 1000)); }, 500);
    try { rec.start(); } catch (e) { terminarDictado(false); return; }
    if (MFAudio.puedeCompartirMic()) MFAudio.abrirMic().then(function (m) { if (dictando) dictMic = m; else m.cerrar(); }, function () {});
    bucleOnda(); pintarComposer();
  }
  function terminarDictado(conservar) {
    if (!dictando) return;
    dictando = false;
    clearInterval(dictTimer); cancelAnimationFrame(dictRaf);
    if (dictMic) { dictMic.cerrar(); dictMic = null; }
    try { if (dictRec) { dictRec.onend = null; conservar ? dictRec.stop() : dictRec.abort(); } } catch (e) {}
    dictRec = null;
    var inp = $('chatInput');
    if (!conservar) inp.value = dictBase.replace(/\s+$/, '');
    $('asRec').hidden = true; $('asCompFila').hidden = false;
    autoCrecer(); pintarComposer(); inp.focus();
  }

  // ---------- Teclado virtual (iOS no achica el layout: se ajusta a la altura visible) ----------
  function ajustarAlto() {
    var back = $('chatBack'); if (!back) return;
    var vv = window.visualViewport;
    if (vv && tactil) back.style.setProperty('--vvh', Math.round(vv.height) + 'px'); else back.style.removeProperty('--vvh');
  }

  // ---------- Conexión ----------
  function iniciar() {
    MF.suscribir('mensajes', render);
    MF.suscribir('parcial', alParcial);
    MF.suscribir('enviando', function (v) { enviando = !!v; if (!v) parcial = ''; if (v) { cerca = true; } pintarComposer(); });
    MF.suscribir('sesion', function () { pintarTitulo(); abrirDrawer(false); renderizados = {}; MF.mensajes().forEach(function (m) { if (m.id) renderizados[m.id] = true; }); pintarHistorial(); });
    MF.suscribir('historial', refrescarHistorial);
    MF.suscribir('prefs', function () { if (!$('asAjBack').hidden) pintarAjustes(); });
    ADJ.onCambio(renderAdjuntos);

    var inp = $('chatInput');
    inp.addEventListener('input', function () { autoCrecer(); pintarComposer(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !tactil && !e.isComposing) { e.preventDefault(); if (!enviando) enviar(); }
    });
    $('chatSendBtn').onclick = accionPrincipal;
    $('chatMicBtn').onclick = iniciarDictado;
    $('asRecCancelar').onclick = function () { terminarDictado(false); };
    $('asRecListo').onclick = function () { terminarDictado(true); };

    // Mensajes: atajos, acciones, copiar bloques de código, scroll
    var msgs = $('chatMensajes');
    msgs.addEventListener('click', function (e) {
      var q = e.target.closest('[data-q]');
      if (q) { enviar(q.getAttribute('data-q')); return; }
      var c = e.target.closest('[data-md-copiar]');
      if (c) { var code = c.closest('.md-code').querySelector('code').textContent; copiarTexto(code); return; }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var m = MF.mensajes()[parseInt(b.getAttribute('data-i'), 10)]; if (!m) return;
      var act = b.getAttribute('data-act');
      if (act === 'copiar') copiarTexto(textoSinConfirmacion(m));
      else if (act === 'escuchar') MF.hablar(m.textoIA || m.texto);
      else if (act === 'regenerar') MF.regenerar();
      else if (act === 'deshacer') MF.deshacer(m);
    });
    msgs.addEventListener('scroll', actualizarBotonAbajo, { passive: true });
    $('chatAbajo').onclick = function () { cerca = true; irAbajo(false); };

    // Cabecera e historial
    $('chatHistorialBtn').onclick = function () { abrirDrawer(!$('chatPanel').classList.contains('modo-historial')); };
    $('chatHistBackdrop').onclick = function () { abrirDrawer(false); };
    $('chatNuevaBtn').onclick = function () { MF.nuevaConversacion(); $('chatInput').focus(); };
    $('chatHistNuevoBtn').onclick = function () { MF.nuevaConversacion(); abrirDrawer(false); };
    $('chatClose').onclick = function () { MF.cerrar(); };
    $('asBuscar').addEventListener('input', pintarHistorial);
    $('chatHistorialLista').addEventListener('click', function (e) {
      var m = e.target.closest('[data-menu]');
      if (m) { e.stopPropagation(); abrirMenuConv(m.getAttribute('data-menu'), m); return; }
      var t = e.target.closest('[data-id]');
      if (t) { var c = conv(t.getAttribute('data-id')); MF.cargarConversacion(t.getAttribute('data-id'), c && c.titulo).then(function () { abrirDrawer(false); irAbajo(true); }, function () { MF.toast('No pude abrir esa conversación.'); }); }
    });
    document.addEventListener('click', function (e) { if (!$('asMenuConv').hidden && !e.target.closest('#asMenuConv') && !e.target.closest('[data-menu]')) cerrarMenuConv(); });
    $('asMenuConv').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var id = menuId, c = conv(id); cerrarMenuConv(); if (!c) return;
      if (b.getAttribute('data-m') === 'renombrar') {
        dialogo({ titulo: 'Renombrar conversación', input: true, valor: c.titulo, aceptar: 'Guardar' }).then(function (v) { if (v) MF.renombrarConversacion(id, v).catch(function () { MF.toast('No pude renombrar.'); }); });
      } else {
        dialogo({ titulo: '¿Eliminar esta conversación?', texto: '“' + (c.titulo || 'Conversación') + '” se borra para siempre. Tus gastos y datos no se tocan.', aceptar: 'Eliminar', peligro: true }).then(function (ok) { if (ok) MF.eliminarConversacion(id).catch(function () { MF.toast('No pude eliminarla.'); }); });
      }
    });

    // Adjuntar
    $('chatMasBtn').onclick = function () { abrirHoja($('asAdjBack')); };
    $('asAdjCerrar').onclick = function () { cerrarHoja($('asAdjBack')); };
    $('asAdjBack').addEventListener('click', function (e) { if (e.target === this) cerrarHoja(this); });
    function elegir(id) { cerrarHoja($('asAdjBack'), function () { $(id).click(); }); }
    $('asOptArchivo').onclick = function () { elegir('asFileArchivo'); };
    $('asOptFoto').onclick = function () { elegir('asFileFoto'); };
    $('asOptCamara').onclick = function () { elegir('asFileCamara'); };
    $('chatCamBtn').onclick = function () { cerrarHoja($('asAdjBack'), function () { MF.escanearBarras(); }); };
    ['asFileArchivo', 'asFileFoto', 'asFileCamara'].forEach(function (id) {
      $(id).addEventListener('change', function (e) { agregarArchivos(e.target.files); e.target.value = ''; });
    });
    $('asAdjuntos').addEventListener('click', function (e) { var x = e.target.closest('[data-quitar]'); if (x) quitarAdjunto(x.getAttribute('data-quitar')); });
    // Arrastrar archivos encima del chat (PC)
    var zona = $('chatPanel');
    ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) { e.preventDefault(); zona.classList.add('arrastrando'); } }); });
    ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function (e) { if (ev === 'dragleave' && zona.contains(e.relatedTarget)) return; zona.classList.remove('arrastrando'); }); });
    zona.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); agregarArchivos(e.dataTransfer.files); } });

    // Configuración
    $('asAjustesBtn').onclick = abrirAjustes;
    if ($('vAjustesBtn')) $('vAjustesBtn').onclick = abrirAjustes;
    $('asAjCerrar').onclick = function () { cerrarHoja($('asAjBack')); };
    $('asAjBack').addEventListener('click', function (e) { if (e.target === this) cerrarHoja(this); });
    $('asPausa').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) { MF.setPrefs({ pausa: b.getAttribute('data-v') }); pintarAjustes(); } });
    $('asLongitud').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) { MF.setPrefs({ longitud: b.getAttribute('data-v') }); pintarAjustes(); } });
    $('asSwTarjetas').onclick = function () { MF.setPrefs({ tarjetas: !MF.prefs().tarjetas }); pintarAjustes(); };
    $('asSwHablar').onclick = function () { MF.setVozActivada(!MF.vozActivada()); pintarAjustes(); };
    $('asSwInterrumpir').onclick = function () { MF.setPrefs({ interrumpir: !MF.prefs().interrumpir }); pintarAjustes(); };
    $('asVel').addEventListener('input', function () { MF.setPrefs({ velocidad: parseFloat(this.value) }); pintarAjustes(); });
    $('asVozElegir').onclick = function () { cerrarHoja($('asAjBack'), function () { if (window.MFAsis) MFAsis.elegirVoz(); }); };
    $('asExportar').onclick = exportar;
    $('asBorrarTodo').onclick = function () {
      dialogo({ titulo: '¿Borrar todo el historial?', texto: 'Se eliminan todas tus conversaciones con el asistente. Tus gastos, ingresos y deudas no se tocan.', aceptar: 'Borrar todo', peligro: true })
        .then(function (ok) { if (ok) MF.eliminarTodasConversaciones().then(function () { MF.toast('Historial borrado'); cerrarHoja($('asAjBack')); }, function () { MF.toast('No pude borrar el historial.'); }); });
    };

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('asDlgBack').hidden) return;
      if (!$('asAjBack').hidden) { cerrarHoja($('asAjBack')); e.stopPropagation(); return; }
      if (!$('asAdjBack').hidden) { cerrarHoja($('asAdjBack')); e.stopPropagation(); return; }
      if (dictando) { terminarDictado(false); e.stopPropagation(); return; }
      if ($('chatPanel').classList.contains('modo-historial')) { abrirDrawer(false); e.stopPropagation(); }
    }, true);

    if (window.visualViewport) { visualViewport.addEventListener('resize', ajustarAlto); visualViewport.addEventListener('scroll', ajustarAlto); }
    ajustarAlto();
    render(); pintarComposer();
  }

  function copiarTexto(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { MF.toast('Copiado'); }, function () { MF.toast('No pude copiar'); });
    else MF.toast('Tu navegador no deja copiar acá');
  }

  window.MFChatUI = {
    // Lo llama asistente.js al mostrar la vista de chat
    alMostrar: function () { render(); refrescarHistorial(); autoCrecer(); if (!tactil) setTimeout(function () { var i = $('chatInput'); if (i) i.focus(); }, 150); },
    alOcultar: function () { if (dictando) terminarDictado(false); abrirDrawer(false); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
