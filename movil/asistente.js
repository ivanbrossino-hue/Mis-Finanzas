/* ===========================================================
   Mis Finanzas AI — Conversación por voz (pantalla inmersiva, reproductor y elección de voz)
   Capa de voz sobre el chat que ya vive en app.js: no guarda datos ni toca la sincronización.
   Habla con app.js a través de window.MisFinanzas y le ofrece window.MFAsis.
   El audio SOLO suena acá (o con el botón "Escuchar" de una respuesta): el chat de texto es silencioso.

   Estados del avatar (cada uno sale de un evento real, nada es un temporizador falso):
     listening  el reconocimiento de voz está escuchando          thinking  se mandó el mensaje y falta la respuesta
     speaking   está sonando el audio de la respuesta             muted     el micrófono está silenciado
     idle       nada de lo anterior
   La transcripción comparte la conversación del chat (mismo historial y misma sesión): abrirla o cerrarla
   no corta el audio ni la escucha.
   =========================================================== */
(function () {
  'use strict';
  var MF = window.MisFinanzas;
  if (!MF) return;

  function $(id) { return document.getElementById(id); }
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var MD = window.MFMarkdown;
  var reducirMov = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VOCES = {
    '1': { titulo: 'Voz 1 · Mujer', desc: 'Cálida y clara, con acento porteño', nombre: 'Voz 1' },
    '2': { titulo: 'Voz 2 · Hombre', desc: 'Tranquila y amigable, con acento porteño', nombre: 'Voz 2' }
  };
  var FRASE_MUESTRA = 'Hola, soy tu asistente. Contame qué gastaste y lo anoto.';

  // ---------- Estado real ----------
  var vistaActual = null;       // 'voz' | 'elegir' | 'chat' | null (cerrado)
  var vistaAntesDeElegir = 'voz';
  var sesionVoz = false;        // la conversación por voz está activa (escucha sola después de cada respuesta)
  var silenciado = false;       // el usuario cortó el micrófono
  var micActivo = false;        // reconocimiento de voz escuchando de verdad
  var esperandoIA = false;      // se mandó el mensaje y todavía no llegó la respuesta
  var hablando = false;         // está sonando audio (respuesta)
  var hablandoMuestra = false;  // está sonando la muestra en "Elegí una voz"
  var vozElegidaPreview = MF.getVoz();
  var reconocimiento = null;
  var textoFinal = '', textoParcial = '';
  var sinHabla = 0;             // veces seguidas que escuchó y nadie habló
  var acumulado = '';           // lo ya dictado en reinicios del reconocimiento dentro de la misma frase
  var temporizadorPausa = null; // espera de silencio antes de mandar lo dictado
  var topeDictado = null;       // corte de seguridad de un dictado larguísimo
  var cerrandoDictado = false;  // se pidió terminar (silencio, toque o tope): no reiniciar el reconocimiento
  var aviso = null;             // mensaje puntual (error, aviso) hasta el próximo cambio real
  var textoIAVivo = '';         // lo que la IA va escribiendo (para la leyenda y la transcripción)
  var medidorMic = null;        // { nivel(), cerrar() } mientras se escucha o se vigila una interrupción
  var avatar = null, avatarPick = null;

  function estadoAvatar() {
    if (hablando) return 'speaking';
    if (esperandoIA) return 'thinking';
    if (micActivo) return 'listening';
    if (silenciado) return 'muted';
    return 'idle';
  }

  function refrescarOrbe() {
    var est = estadoAvatar();
    if (avatar) { avatar.estado(est); avatar.voz(MF.getVoz()); }
    if (avatarPick) { avatarPick.estado(hablandoMuestra ? 'speaking' : 'idle'); avatarPick.voz(vozElegidaPreview); }
    var conv = $('vConv');
    if (conv) { conv.classList.toggle('es-mute', silenciado); conv.setAttribute('data-estado', est); }
    var pasos = $('vSteps');
    if (pasos) Array.prototype.forEach.call(pasos.children, function (s) { s.classList.toggle('on', s.getAttribute('data-s') === est); });
    var mic = $('vMicBtn');
    if (mic) {
      mic.classList.toggle('off', silenciado);
      mic.setAttribute('aria-pressed', silenciado ? 'true' : 'false');
      mic.setAttribute('aria-label', silenciado ? 'Activar el micrófono' : 'Silenciar el micrófono');
      mic.innerHTML = silenciado ? ICO.micOff : ICO.mic;
    }
    var st = $('orbStatus');
    if (st) {
      var t;
      if (aviso) t = aviso;
      else if (est === 'speaking') t = 'Hablando…';
      else if (est === 'thinking') t = 'Pensando…';
      else if (est === 'listening') t = 'Te escucho…';
      else if (silenciado) t = 'Micrófono silenciado';
      else t = SR ? 'Tocá el círculo para hablar' : 'Este navegador no permite dictado: escribile al asistente';
      if (st.textContent !== t) st.textContent = t;
    }
    var leyenda = $('orbText');
    if (leyenda) {
      var l = est === 'listening' ? textoDictado() : (est === 'speaking' || est === 'thinking') ? (est === 'speaking' ? textoIAVivo : leyendaUsuario) : '';
      if (est === 'idle' && !aviso && leyendaUsuario) l = leyendaUsuario;
      leyenda.textContent = l || '';
      leyenda.classList.toggle('vacio', !l);
    }
    var det = $('vTecladoBtn'); if (det) det.style.display = '';
  }
  var leyendaUsuario = '';
  function fijarAviso(texto) { aviso = texto || null; refrescarOrbe(); }

  var ICO = {
    mic: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/></svg>',
    micOff: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3M3 3l18 18"/></svg>'
  };

  // ---------- Vistas ----------
  function mostrarVista(v) {
    var anterior = vistaActual;
    vistaActual = v;
    var back = $('chatBack');
    $('vConv').classList.toggle('on', v === 'voz');
    $('vElegir').classList.toggle('on', v === 'elegir');
    $('chatPanel').classList.toggle('on', v === 'chat');
    back.classList.toggle('modo-chat', v === 'chat');
    if (v !== 'voz') { cerrarTranscripcion(true); if (micActivo) detenerMic(true); cerrarMedidor(); }
    if (v === 'voz') {
      aviso = null; leyendaUsuario = '';
      refrescarOrbe();
      setTimeout(function () { var o = $('orbBtn'); if (o) o.focus({ preventScroll: true }); }, 60);
    }
    if (v === 'elegir') { vozElegidaPreview = MF.getVoz(); pintarSelector(); }
    if (v === 'chat' && window.MFChatUI) MFChatUI.alMostrar();
    if (anterior === 'chat' && v !== 'chat' && window.MFChatUI) MFChatUI.alOcultar();
  }

  // ---------- Medidor del micrófono (volumen real, cuando el navegador deja usar el micrófono dos veces) ----------
  function abrirMedidor() {
    if (medidorMic || !window.MFAudio || !MFAudio.puedeCompartirMic()) return Promise.resolve(null);
    return MFAudio.abrirMic().then(function (m) {
      if (medidorMic || (!micActivo && !hablando) || vistaActual !== 'voz') { m.cerrar(); return null; }
      medidorMic = m; return m;
    }, function () { return null; });
  }
  function cerrarMedidor() { if (medidorMic) { medidorMic.cerrar(); medidorMic = null; } }

  // ---------- Reconocimiento de voz ----------
  // Cuánto silencio hay que dejar para que el asistente entienda que terminaste (preferencia "pausa")
  var PAUSAS = { corta: 1800, normal: 3000, larga: 4800 };
  function esperaSilencio(texto) {
    var base = PAUSAS[MF.prefs().pausa] || PAUSAS.normal;
    // Si la frase quedó colgada ("...y", "...porque", coma, puntos suspensivos) se espera más: seguramente sigas hablando
    var t = (texto || '').trim().toLowerCase();
    var colgada = /(,|\.\.\.|…)$/.test(t) || /(^|\s)(y|o|e|u|pero|porque|que|como|con|sin|para|por|de|del|la|el|los|las|un|una|en|a|al|mi|me|se|si|cuando|donde|entonces|y también|más|menos|es|son|fue|tengo|quiero|gasté|gaste)$/.test(t);
    return base + (colgada ? 1800 : 0);
  }
  function limpiarTemporizadores() {
    if (temporizadorPausa) { clearTimeout(temporizadorPausa); temporizadorPausa = null; }
    if (topeDictado) { clearTimeout(topeDictado); topeDictado = null; }
  }
  // Une el texto ya dictado con lo nuevo sin repetir (algunos Android devuelven cada resultado acumulado)
  function unir(a, b) {
    a = (a || '').trim(); b = (b || '').trim();
    if (!a) return b; if (!b) return a;
    if (b.toLowerCase().indexOf(a.toLowerCase()) === 0) return b;
    return a + ' ' + b;
  }
  function textoDictado() { return unir(acumulado, unir(textoFinal, textoParcial)); }
  function terminarDictado() {   // llegó el silencio: se corta el reconocimiento y onend manda lo dicho
    cerrandoDictado = true; limpiarTemporizadores();
    if (reconocimiento) { try { reconocimiento.stop(); } catch (e) {} }
  }

  // continuacion = true: el navegador cortó el reconocimiento solo, pero todavía se está dentro de la misma frase
  function iniciarMic(continuacion) {
    if (!SR) { MF.toast('Tu navegador no permite dictado por voz.'); mostrarVista('chat'); return; }
    if (micActivo || (!continuacion && (esperandoIA || MF.estaEnviando() || silenciado))) return;
    if (!continuacion) { cancelarAudio(); desbloquearAudio(); acumulado = ''; cerrandoDictado = false; limpiarTemporizadores(); leyendaUsuario = ''; aviso = null; }
    textoFinal = ''; textoParcial = '';
    var rec = new SR();
    rec.lang = 'es-AR';
    rec.interimResults = true;
    rec.continuous = true;   // no corta al primer respiro: la pausa la decidimos nosotros (esperaSilencio)
    rec.onstart = function () { micActivo = true; refrescarOrbe(); abrirMedidor(); };
    rec.onresult = function (e) {
      var fin = '', parc = '';
      for (var i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) fin = unir(fin, e.results[i][0].transcript);
        else parc = unir(parc, e.results[i][0].transcript);
      }
      textoFinal = fin; textoParcial = parc;
      if (avatar) avatar.pulso(0.65);   // actividad real de voz: el avatar reacciona aunque no haya medidor de volumen
      sinHabla = 0;
      refrescarOrbe(); pintarTranscripcion();
      // Cada vez que se oye algo se reinicia la espera: solo se manda tras un silencio de verdad
      var todo = textoDictado();
      if (todo) {
        if (temporizadorPausa) clearTimeout(temporizadorPausa);
        temporizadorPausa = setTimeout(terminarDictado, esperaSilencio(todo));
        if (!topeDictado) topeDictado = setTimeout(terminarDictado, 90000);
      }
    };
    rec.onerror = function (e) {
      var err = e && e.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') { sesionVoz = false; fijarAviso('Permitime usar el micrófono para poder escucharte.'); }
      else if (err === 'no-speech') { sinHabla++; }
      else if (err === 'audio-capture') { sesionVoz = false; fijarAviso('No encuentro un micrófono.'); }
      else if (err && err !== 'aborted') fijarAviso('No pude escucharte (' + err + ').');
    };
    rec.onend = function () {
      micActivo = false;
      reconocimiento = null;
      cerrarMedidor();
      acumulado = unir(acumulado, unir(textoFinal, textoParcial));
      textoFinal = ''; textoParcial = '';
      var dicho = acumulado.trim();
      // El navegador cortó solo (suele pasar tras unos segundos callado) pero todavía no pasó la pausa: se sigue escuchando, no se manda a medias
      if (dicho && !cerrandoDictado && !aviso && sesionVoz && !silenciado && vistaActual === 'voz' && temporizadorPausa) {
        try { iniciarMic(true); return; } catch (e) { /* si no se puede seguir, se manda lo que hay */ }
      }
      limpiarTemporizadores(); cerrandoDictado = false; acumulado = '';
      if (dicho && vistaActual === 'voz') enviarDictado(dicho);
      else {
        refrescarOrbe();
        // Nadie habló: se vuelve a escuchar un par de veces y después se espera un toque (no queda escuchando para siempre)
        if (sesionVoz && vistaActual === 'voz' && !silenciado && !aviso) {
          if (sinHabla >= 2) { sinHabla = 0; fijarAviso('No te escuché. Tocá el círculo para seguir.'); }
          else setTimeout(function () { if (sesionVoz && vistaActual === 'voz' && !micActivo && !hablando && !MF.estaEnviando()) iniciarMic(); }, 350);
        }
      }
    };
    reconocimiento = rec;
    try { rec.start(); } catch (e) { reconocimiento = null; micActivo = false; refrescarOrbe(); if (continuacion) throw e; }
  }

  // descartar = true cuando se cierra la vista: no se manda lo que se alcanzó a decir
  function detenerMic(descartar) {
    limpiarTemporizadores();
    if (!reconocimiento) { if (descartar) { acumulado = ''; textoFinal = ''; textoParcial = ''; cerrandoDictado = false; } return; }
    if (descartar) { acumulado = ''; textoFinal = ''; textoParcial = ''; cerrandoDictado = false; try { reconocimiento.onend = null; reconocimiento.abort(); } catch (e) {} reconocimiento = null; micActivo = false; cerrarMedidor(); refrescarOrbe(); }
    else { cerrandoDictado = true; try { reconocimiento.stop(); } catch (e) {} }   // toque del usuario: manda ya, sin esperar el silencio
  }

  function enviarDictado(texto) {
    esperandoIA = true; leyendaUsuario = texto; textoIAVivo = '';
    refrescarOrbe();
    MF.enviarMensaje(texto, function (textoIA) {
      esperandoIA = false;
      if (textoIA === null) { if (!cortadoPorUsuario && vistaActual === 'voz' && sesionVoz) fijarAviso('No pude responder. Tocá el círculo para probar de nuevo.'); cortadoPorUsuario = false; }
      refrescarOrbe();
      // Conversación continua: al terminar de hablar, vuelve a escuchar sola (salvo que esté silenciada o se haya cortado)
      if (textoIA !== null && sesionVoz && vistaActual === 'voz' && !silenciado) setTimeout(function () { if (sesionVoz && vistaActual === 'voz' && !micActivo && !hablando && !MF.estaEnviando()) iniciarMic(); }, 400);
    }, { modo: 'voz' });
  }


  // ---------- Reproductor: frases en cola, ElevenLabs con respaldo del navegador ----------
  var ticket = 0;           // sube cada vez que se corta el audio: lo que quedó en cola se descarta
  var audioDesbloqueado = false;
  var audioEl = null;       // un solo <audio> reutilizado: iOS y Chrome lo desbloquean una vez
  var SILENCIO_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=';

  // iOS y Chrome solo dejan sonar audio después de un toque del usuario: se desbloquea al primero
  function desbloquearAudio() {
    if (audioDesbloqueado) return;
    audioDesbloqueado = true;
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
    try {
      audioEl = audioEl || new Audio();
      audioEl.src = SILENCIO_WAV;
      var p = audioEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    if (window.MFAudio) { MFAudio.contexto(); MFAudio.reanudar(); }
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function once() { desbloquearAudio(); document.removeEventListener(ev, once, true); }, true);
  });

  // ---------- Números en español (la voz los pronuncia bien solo si van en palabras) ----------
  var NUM_U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
    'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco',
    'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  var NUM_D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  var NUM_C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function menorMil(n) { // 1..999
    if (n === 100) return 'cien';
    var c = Math.floor(n / 100), r = n % 100, s = [];
    if (c) s.push(NUM_C[c]);
    if (r) {
      if (r < 30) s.push(NUM_U[r]);
      else { var d = Math.floor(r / 10), u = r % 10; s.push(NUM_D[d] + (u ? ' y ' + NUM_U[u] : '')); }
    }
    return s.join(' ');
  }
  function apocopar(t) { return t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un'); } // "veintiún mil", "treinta y un millones"
  function enteroALetras(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'cero';
    if (n >= 1e12) return String(n).split('').join(' ');   // fuera de rango: dígito por dígito
    var millones = Math.floor(n / 1e6), resto = n % 1e6, miles = Math.floor(resto / 1000), unidades = resto % 1000, partes = [];
    if (millones) partes.push(millones === 1 ? 'un millón' : apocopar(enteroALetras(millones)) + ' millones');
    if (miles) partes.push(miles === 1 ? 'mil' : apocopar(menorMil(miles)) + ' mil');
    if (unidades) partes.push(menorMil(unidades));
    return partes.join(' ');
  }
  // "177.700" -> 177700 · "1.234,50" -> 1234.5 (formato argentino: punto de miles, coma decimal)
  function leerNumeroAR(s) { return parseFloat(String(s).replace(/\./g, '').replace(',', '.')); }
  function numeroALetras(s) {
    s = String(s);
    var coma = s.indexOf(',');
    var ent = leerNumeroAR(coma >= 0 ? s.slice(0, coma) : s);
    if (!isFinite(ent)) return s;
    var txt = enteroALetras(ent);
    if (coma >= 0) {
      var dig = s.slice(coma + 1).replace(/\D/g, '');
      if (dig) {
        var v = parseInt(dig, 10);
        txt += ' coma ' + (dig.charAt(0) === '0' ? 'cero' + (v ? ' ' + enteroALetras(v) : '') : enteroALetras(v));
      }
    }
    return txt;
  }  function montoALetras(s) {
    var v = leerNumeroAR(s);
    if (!isFinite(v)) return s;
    var entero = Math.floor(v), cent = Math.round((v - entero) * 100);
    var txt = (entero === 1 ? 'un peso' : enteroALetras(entero) + (entero >= 1e6 && entero % 1e6 === 0 ? ' de pesos' : ' pesos'));
    if (cent > 0) txt += ' con ' + enteroALetras(cent) + ' centavos';
    return txt;
  }

  // Texto pensado para leerse: sin links, markdown ni "Fuentes", y con TODOS los números en palabras
  // (se hace antes de partir en frases, así nunca se corta un número por el punto de los miles)
  function textoParaVoz(t) {
    t = String(t || '').split(/\n\s*Fuentes:/i)[0];
    t = t.replace(/https?:\/\/\S+/g, '');
    t = t.replace(/[*_`#>~|]+/g, ' ').replace(/^\s*[-•·]\s+/gm, '').replace(/[✅🎯📍💳↩️ℹ️⚠️]/g, '');
    t = t.replace(/\$\s*(-?\d+(?:\.\d{3})*(?:,\d+)?)/g, function (m, n) { return ' ' + montoALetras(n) + ' '; });
    t = t.replace(/(\d+(?:\.\d{3})*(?:,\d+)?)\s*%/g, function (m, n) { return ' ' + numeroALetras(n) + ' por ciento '; });
    t = t.replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, function (m) { return m.replace(/\//g, ' '); }); // fechas 9/10 -> "9 10"
    // "uno" cambia según la palabra que sigue: "veintiún días", "veintiuna cuotas", "uno" si va solo
    t = t.replace(/\b\d{1,3}(?:\.\d{3})+(?:,\d+)?\b|\b\d+,\d+\b|\b\d+\b/g, function (n, off, todo) {
      var w = numeroALetras(n);
      if (/uno$/.test(w) && n.indexOf(',') === -1) {
        var sig = todo.slice(off + n.length).match(/^\s+([a-záéíóúñ]+)/i);
        if (sig) w = /^(cuotas?|semanas?|veces|vez|deudas?|tarjetas?|categor[ií]as?|filas?|compras?|personas?|horas?|unidades|unidad)$/i.test(sig[1]) ? w.replace(/uno$/, 'una') : apocopar(w);
      }
      return w;
    });
    t = t.replace(/\/(mes|día|dia|semana|año|ano)\b/gi, ' por $1');
    t = t.replace(/\$/g, ' pesos ').replace(/&/g, ' y ');
    t = t.replace(/\s+/g, ' ').replace(/\s+([,.;:!?)])/g, '$1').replace(/\(\s+/g, '(');
    return t.trim();
  }

  // Frases cortas: suenan más naturales, se piden de a una y evitan el corte de las lecturas largas
  function partirFrases(t) {
    var crudas = t.match(/[^.!?…\n]+[.!?…]*\s*/g) || [t];
    var frases = [], acum = '';
    crudas.forEach(function (f) {
      acum += f;
      if (acum.trim().length >= 25) { frases.push(acum.trim()); acum = ''; }
    });
    if (acum.trim()) { if (frases.length) frases[frases.length - 1] += ' ' + acum.trim(); else frases.push(acum.trim()); }
    var out = [];
    frases.forEach(function (f) {
      while (f.length > 220) {
        var corte = f.lastIndexOf(',', 220); if (corte < 60) corte = f.lastIndexOf(' ', 220); if (corte < 60) corte = 220;
        out.push(f.slice(0, corte + 1).trim()); f = f.slice(corte + 1).trim();
      }
      if (f) out.push(f);
    });
    return out;
  }

  // --- Motor de respaldo: voz del navegador (speechSynthesis es-AR) ---
  var vocesNavegador = [];
  function cargarVoces() { if (window.speechSynthesis) vocesNavegador = window.speechSynthesis.getVoices() || []; }
  if (window.speechSynthesis) { cargarVoces(); window.speechSynthesis.addEventListener('voiceschanged', cargarVoces); }
  var MUJER = /helena|sabina|laura|m[oó]nica|paulina|elena|luc[ií]a|sof[ií]a|marisol|zira|female|mujer|google espa/i;
  var HOMBRE = /jorge|diego|pablo|ra[uú]l|juan|carlos|miguel|male|hombre|[aá]lvaro|enrique|david|andr[eé]s/i;
  function elegirVozNavegador(n) {
    var es = vocesNavegador.filter(function (v) { return /^es/i.test(v.lang); });
    if (!es.length) return { voz: null, pitch: n === '2' ? 0.8 : 1.05 };
    var pref = es.slice().sort(function (a, b) {
      function peso(v) { return /es[-_]AR/i.test(v.lang) ? 0 : (/es[-_](419|US|MX)/i.test(v.lang) ? 1 : 2); }
      return peso(a) - peso(b);
    });
    if (n === '2') {
      var h = pref.filter(function (v) { return HOMBRE.test(v.name); })[0];
      if (h) return { voz: h, pitch: 1 };
      return { voz: pref.filter(function (v) { return !MUJER.test(v.name); })[0] || pref[0], pitch: 0.8 };
    }
    var m = pref.filter(function (v) { return MUJER.test(v.name); })[0];
    return { voz: m || pref[0], pitch: m ? 1 : 1.05 };
  }
  function decirConNavegador(frase, vozId, alEmpezar) {
    return new Promise(function (resolve) {
      if (!window.speechSynthesis) { resolve(); return; }
      var sel = elegirVozNavegador(vozId);
      var u = new SpeechSynthesisUtterance(frase);
      u.lang = 'es-AR';
      if (sel.voz) { u.voice = sel.voz; u.lang = sel.voz.lang; }
      u.pitch = sel.pitch; u.rate = (vozId === '2' ? 0.97 : 1) * (MF.prefs().velocidad || 1);
      u.onstart = alEmpezar;
      // sin audio medible (voz del navegador): cada palabra dicha es un evento real que mueve al avatar
      u.onboundary = function () { if (avatar && vistaActual === 'voz') avatar.pulso(0.8); if (avatarPick && hablandoMuestra) avatarPick.pulso(0.8); };
      u.onend = resolve; u.onerror = resolve;
      window.speechSynthesis.speak(u);
    });
  }

  // --- Motor principal: ElevenLabs a través de la Edge Function `tts` ---
  var LIMITE_CREDITOS = 10000;                 // plan gratis de ElevenLabs
  var AVISO_CREDITOS = 8000;                   // 80 %: se avisa que te estás acercando
  var USO_KEY = 'misFinanzas_ttsUso';
  var cacheAudio = {};                         // "voz|frase" -> Blob, solo mientras la pestaña está abierta
  var elevenCaido = false;                     // falló o no está desplegada: respaldo hasta recargar
  var avisosDados = {};
  var abortActual = null;

  function mesClave() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function leerUso() {
    try { var u = JSON.parse(localStorage.getItem(USO_KEY) || 'null'); if (u && u.mes === mesClave()) return u; } catch (e) {}
    return { mes: mesClave(), n: 0 };
  }
  function sumarUso(n) {
    var u = leerUso(); u.n += n;
    try { localStorage.setItem(USO_KEY, JSON.stringify(u)); } catch (e) {}
    pintarUso();
    if (u.n >= LIMITE_CREDITOS) avisarUnaVez('limite', 'Se acabaron los ' + LIMITE_CREDITOS.toLocaleString('es-AR') + ' caracteres de voz premium de este mes. Uso la voz del navegador.');
    else if (u.n >= AVISO_CREDITOS) avisarUnaVez('cerca', 'Ya usaste ' + u.n.toLocaleString('es-AR') + ' de ' + LIMITE_CREDITOS.toLocaleString('es-AR') + ' caracteres de voz premium este mes.');
    return u;
  }
  function pintarUso() {
    var el = $('ajVozUso');
    if (!el) return;
    var u = leerUso();
    el.textContent = 'Voz premium: ' + u.n.toLocaleString('es-AR') + ' de ' + LIMITE_CREDITOS.toLocaleString('es-AR') + ' caracteres usados este mes (en este dispositivo).';
  }
  function avisarUnaVez(clave, texto) {
    var k = clave + mesClave();
    if (avisosDados[k]) return;
    avisosDados[k] = true;
    MF.toast(texto);
  }
  function elevenDisponible() {
    return MF.puedeUsarChat() && !elevenCaido && leerUso().n < LIMITE_CREDITOS;
  }

  // Pide (o recupera de la caché) el audio de UNA frase; rechaza con {codigo} si falla
  function pedirAudio(frase, vozId, senal, anterior, siguiente) {
    var clave = vozId + '|' + frase;
    if (cacheAudio[clave]) return Promise.resolve(cacheAudio[clave]);
    if (leerUso().n + frase.length > LIMITE_CREDITOS) return Promise.reject({ codigo: 'cuota' });
    return MF.ttsFetch({ texto: frase, voz: vozId, anterior: anterior || undefined, siguiente: siguiente || undefined }, senal).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          throw { codigo: (res.status === 429 || (j && j.code === 'quota')) ? 'cuota' : (res.status === 404 ? 'nodisponible' : 'error'), estado: res.status };
        });
      }
      return res.blob().then(function (blob) {
        if (!blob || !blob.size) throw { codigo: 'error' };
        cacheAudio[clave] = blob;   // la misma frase (por ejemplo la muestra) no gasta créditos de nuevo
        sumarUso(frase.length);
        return blob;
      });
    });
  }

  function tocarBlob(blob, alEmpezar) {
    return new Promise(function (resolve, reject) {
      audioEl = audioEl || new Audio();
      var url = URL.createObjectURL(blob);
      function limpiar() { audioEl.onplaying = audioEl.onended = audioEl.onerror = null; URL.revokeObjectURL(url); }
      audioEl.playbackRate = MF.prefs().velocidad || 1;
      if (window.MFAudio) {
        MFAudio.reanudar();
        var c = MFAudio.contexto();
        if (c && c.state === 'running') MFAudio.conectarSalida(audioEl);   // mide el volumen de la voz para animar al avatar
      }
      audioEl.onplaying = function () { audioEl.onplaying = null; alEmpezar(); };
      audioEl.onended = function () { limpiar(); resolve(); };
      audioEl.onerror = function () { limpiar(); reject({ codigo: 'audio' }); };
      audioEl.src = url;
      var p = audioEl.play();
      if (p && p.catch) p.catch(function (e) { limpiar(); reject({ codigo: 'reproduccion', detalle: e }); });
    });
  }

  // Cola de frases que puede SEGUIR CRECIENDO mientras suena (la respuesta de la IA llega de a frases):
  // se empieza a hablar con la primera frase y se va pidiendo el audio de las siguientes por adelantado.
  function crearCola(vozId, alEmpezarCada) {
    cancelarAudio();
    var mio = ++ticket;
    var frases = [], idx = 0, cerrada = false, tocando = false, alTerminarCb = null;
    var eleven = elevenDisponible();
    var ctrl = (eleven && typeof AbortController !== 'undefined') ? new AbortController() : null;
    abortActual = ctrl;
    var pedidos = [];
    function pedir(i) {
      if (!eleven || i >= frases.length) return pedidos[i];
      if (!pedidos[i]) {
        // se le pasa la frase de antes y la de después: así la entonación sigue de una a otra
        pedidos[i] = pedirAudio(frases[i], vozId, ctrl ? ctrl.signal : undefined, frases[i - 1] || '', frases[i + 1] || '');
        pedidos[i].catch(function () {}); // el error se maneja cuando le toca reproducirse
      }
      return pedidos[i];
    }
    function terminar() {
      tocando = false;
      if (alTerminarCb) { var cb = alTerminarCb; alTerminarCb = null; cb(); }
    }
    function seguir() {
      if (mio !== ticket) return;
      if (idx >= frases.length) { if (cerrada) terminar(); else tocando = false; return; }
      tocando = true;
      var i = idx++;
      if (eleven) {
        pedir(i); pedir(i + 1);
        pedidos[i].then(function (blob) {
          if (mio !== ticket) return null;
          return tocarBlob(blob, function () { if (mio === ticket) alEmpezarCada(); }).then(function () { return 'ok'; });
        }).then(function (r) { if (r === 'ok') seguir(); }, function (err) {
          if (mio !== ticket) return;
          if (err && err.name === 'AbortError') return;
          // Falló ElevenLabs: lo que falta se lee con la voz del navegador y se avisa (una vez)
          var cuota = err && err.codigo === 'cuota';
          eleven = false;
          elevenCaido = true; // no se vuelve a intentar hasta recargar (si era cuota, seguiría fallando)
          // Si la función `tts` todavía no está desplegada (404) se cae a la voz del navegador sin molestar con avisos
          if (!(err && err.codigo === 'nodisponible')) {
            avisarUnaVez(cuota ? 'cuota' : 'caida', cuota
              ? 'Se acabó la cuota de voz premium: uso la voz del navegador.'
              : 'La voz premium no está disponible ahora: uso la del navegador.');
          }
          idx = i; // esta frase se vuelve a decir con la voz del navegador
          seguir();
        });
      } else {
        decirConNavegador(frases[i], vozId, function () { if (mio === ticket) alEmpezarCada(); }).then(seguir);
      }
    }
    return {
      agregar: function (texto) {
        var nuevas = partirFrases(textoParaVoz(texto));
        if (!nuevas.length) return;
        for (var k = 0; k < nuevas.length; k++) frases.push(nuevas[k]);
        if (!tocando) seguir(); else pedir(idx);
      },
      cerrar: function (cb) {
        cerrada = true;
        alTerminarCb = cb || null;
        if (!tocando) seguir();
      }
    };
  }

  // Reproduce un texto entero (frase por frase); si algo corta (ticket distinto) se abandona
  function reproducir(texto, vozId, alEmpezarCada, alTerminar) {
    var cola = crearCola(vozId, alEmpezarCada);
    cola.agregar(texto);
    cola.cerrar(alTerminar);
  }

  // Corta todo: audio que suena, pedidos pendientes y frases en cola
  function cancelarAudio() {
    ticket++;
    if (abortActual) { try { abortActual.abort(); } catch (e) {} abortActual = null; }
    if (audioEl) { try { audioEl.onplaying = audioEl.onended = audioEl.onerror = null; audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); } catch (e) {} }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    var estabaHablando = hablando || hablandoMuestra;
    hablando = false; hablandoMuestra = false;
    if (estabaHablando) refrescarOrbe();
  }

  // Lo que app.js usa cada vez que el asistente responde (o que se toca "Escuchar"):
  //  hablar(texto, cb)  -> dice un texto completo
  //  iniciar()          -> abre una sesión para ir sumando frases a medida que llegan (conversación fluida)
  MF.registrarVoz({
    hablar: function (texto, alTerminar) {
      reproducir(texto, MF.getVoz(), function () { esperandoIA = false; hablando = true; refrescarOrbe(); vigilarInterrupcion(); }, function () {
        esperandoIA = false; hablando = false; refrescarOrbe();
        if (alTerminar) alTerminar();
      });
      refrescarOrbe();
    },
    iniciar: function () {
      var cola = crearCola(MF.getVoz(), function () { esperandoIA = false; hablando = true; refrescarOrbe(); vigilarInterrupcion(); });
      return {
        agregar: cola.agregar,
        terminar: function (alTerminar) {
          cola.cerrar(function () {
            esperandoIA = false; hablando = false; refrescarOrbe();
            if (alTerminar) alTerminar();
          });
        }
      };
    },
    cancelar: cancelarAudio
  });

  function aplicarVelocidad() { if (audioEl) { try { audioEl.playbackRate = MF.prefs().velocidad || 1; } catch (e) {} } }

  // ---------- Interrumpir hablando ----------
  // Mientras suena la respuesta se vigila el micrófono (con cancelación de eco). Si alguien habla encima de forma
  // sostenida —por sobre lo que se "cuela" del parlante— se corta el audio y se pasa a escuchar. Sin auriculares puede
  // haber falsos cortes: por eso se puede apagar en Configuración. Siempre se puede tocar el círculo para interrumpir.
  var vigilando = false, cortadoPorUsuario = false;
  function interrumpir() {
    cortadoPorUsuario = true;
    cancelarAudio();
    if (MF.estaEnviando()) MF.detener();
    esperandoIA = false; textoIAVivo = '';
    refrescarOrbe();
    setTimeout(function () { if (sesionVoz && vistaActual === 'voz') iniciarMic(); }, 120);
  }
  function vigilarInterrupcion() {
    if (vigilando || !sesionVoz || silenciado || vistaActual !== 'voz' || !MF.prefs().interrumpir || !window.MFAudio || !MFAudio.puedeCompartirMic()) return;
    vigilando = true;
    MFAudio.abrirMic().then(function (m) {
      var t0 = Date.now(), base = 0, sobre = 0;
      function fin() { m.cerrar(); vigilando = false; }
      (function tick() {
        if (!hablando || vistaActual !== 'voz' || !sesionVoz || silenciado) { fin(); return; }
        var nv = m.nivel(), t = Date.now() - t0;
        if (t < 700) base = Math.max(base, nv);                       // calibra con lo que vuelve del parlante
        else {
          sobre = nv > Math.max(0.34, base * 1.8) ? sobre + 40 : Math.max(0, sobre - 60);
          if (sobre >= 320) { fin(); interrumpir(); return; }
        }
        setTimeout(tick, 40);
      })();
    }, function () { vigilando = false; });
  }

  // ---------- Toques ----------
  function tocarOrbe() {
    desbloquearAudio();
    if (hablando) { interrumpir(); return; }                               // cortar al asistente y escuchar
    if (esperandoIA) { cortadoPorUsuario = true; MF.detener(); return; }   // cancelar lo que se está generando
    if (micActivo) { detenerMic(false); return; }                          // terminó de hablar: se manda
    sesionVoz = true; sinHabla = 0;
    if (silenciado) silenciado = false;
    iniciarMic();
  }
  function alternarSilencio() {
    desbloquearAudio();
    silenciado = !silenciado;
    if (silenciado) { detenerMic(true); cerrarMedidor(); }
    else { aviso = null; sinHabla = 0; if (!hablando && !esperandoIA) iniciarMic(); }
    refrescarOrbe();
  }
  // Termina la conversación por voz y vuelve al chat: la conversación (y todo lo hablado) queda ahí
  function terminarVoz(cortarRespuesta) {
    sesionVoz = false; silenciado = false;
    detenerMic(true); cerrarMedidor(); cancelarAudio();
    if (cortarRespuesta && MF.estaEnviando()) { cortadoPorUsuario = true; MF.detener(); }
    var v = $('vConv');
    if (v && !reducirMov) {
      v.classList.add('saliendo');
      setTimeout(function () { v.classList.remove('saliendo'); mostrarVista('chat'); }, 180);
    } else mostrarVista('chat');
  }

  // ---------- Transcripción (sigue la conversación en vivo; abrirla o cerrarla no corta nada) ----------
  var transAbierta = false, rafTrans = 0;
  function textoLimpio(m) { return (m.cards && m.cards.length) ? m.texto.replace(/\n\n✅ [^\n]*/, '') : m.texto; }
  function pintarTranscripcion() {
    if (!transAbierta || rafTrans) return;
    rafTrans = requestAnimationFrame(function () {
      rafTrans = 0;
      var lista = $('vTransList'); if (!lista) return;
      var cerca = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
      var html = MF.mensajes().map(function (m) {
        return m.rol === 'user'
          ? '<div class="avt-msg user"><div>' + MD.escapar(m.texto).replace(/\n/g, '<br>') + '</div></div>'
          : '<div class="avt-msg ia">' + MD.render(textoLimpio(m)) + '</div>';
      }).join('');
      var dicho = textoDictado();
      if (micActivo && dicho) html += '<div class="avt-msg user parcial"><div>' + MD.escapar(dicho) + '</div></div>';
      if (MF.estaEnviando()) html += '<div class="avt-msg ia live">' + (textoIAVivo ? MD.render(textoIAVivo) : '<span class="avt-puntos"><i></i><i></i><i></i></span>') + '</div>';
      if (!html) html = '<p class="avt-vacio">Lo que hablen va a aparecer acá.</p>';
      lista.innerHTML = html;
      if (cerca) lista.scrollTop = lista.scrollHeight;
    });
  }
  function abrirTranscripcion() {
    if (transAbierta) return;
    transAbierta = true;
    $('vConv').classList.add('trans-open');
    $('vTrans').setAttribute('aria-hidden', 'false');
    $('vTransBtn').setAttribute('aria-expanded', 'true');
    pintarTranscripcion();
    var l = $('vTransList'); if (l) setTimeout(function () { l.scrollTop = l.scrollHeight; }, 30);
  }
  function cerrarTranscripcion() {
    if (!transAbierta) return;
    transAbierta = false;
    $('vConv').classList.remove('trans-open');
    $('vTrans').setAttribute('aria-hidden', 'true');
    $('vTransBtn').setAttribute('aria-expanded', 'false');
  }
  // Gestos: deslizar hacia arriba sobre el avatar abre; hacia abajo (en el encabezado, o con la lista arriba de todo) cierra
  function gestos() {
    var stage = $('vStage'), y0 = null, x0 = 0;
    function ini(e) { y0 = e.clientY; x0 = e.clientX; }
    function fin(e) {
      if (y0 == null) return;
      var dy = e.clientY - y0, dx = e.clientX - x0; y0 = null;
      if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 1.3) { if (dy < 0) abrirTranscripcion(); }
    }
    stage.addEventListener('pointerdown', ini);
    stage.addEventListener('pointerup', fin);
    stage.addEventListener('pointercancel', function () { y0 = null; });
    var head = $('vTransHead'), hy = null;
    head.addEventListener('pointerdown', function (e) { hy = e.clientY; });
    head.addEventListener('pointerup', function (e) { if (hy != null && e.clientY - hy > 36) cerrarTranscripcion(); hy = null; });
    var lista = $('vTransList'), ly = null;
    lista.addEventListener('touchstart', function (e) { ly = lista.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    lista.addEventListener('touchend', function (e) { if (ly != null && e.changedTouches[0].clientY - ly > 80) cerrarTranscripcion(); ly = null; }, { passive: true });
    stage.addEventListener('wheel', function (e) { if (e.deltaY > 30) abrirTranscripcion(); }, { passive: true });
    $('vTransBtn').onclick = function () { transAbierta ? cerrarTranscripcion() : abrirTranscripcion(); };
    $('vTransCerrar').onclick = cerrarTranscripcion;
  }

  // ---------- Elegir una voz ----------
  function pintarSelector() {
    var v = VOCES[vozElegidaPreview];
    $('vPickNombre').textContent = v.titulo;
    $('vPickDesc').textContent = v.desc;
    $('dot1Btn').firstElementChild.classList.toggle('on', vozElegidaPreview === '1');
    $('dot2Btn').firstElementChild.classList.toggle('on', vozElegidaPreview === '2');
    refrescarOrbe();
  }
  function elegirPreview(n) {
    if (vozElegidaPreview === n) return;
    cancelarAudio();
    vozElegidaPreview = n;
    pintarSelector();
  }
  function tocarMuestra() {
    desbloquearAudio();
    if (hablandoMuestra) { cancelarAudio(); return; }
    reproducir(FRASE_MUESTRA, vozElegidaPreview, function () { hablandoMuestra = true; refrescarOrbe(); }, function () { hablandoMuestra = false; refrescarOrbe(); });
  }

  // ---------- API para app.js y asistente-chat.js ----------
  function reiniciarBanderas() {
    esperandoIA = false; hablando = false; hablandoMuestra = false; micActivo = false; silenciado = false; sinHabla = 0;
    aviso = null; textoIAVivo = ''; leyendaUsuario = ''; textoFinal = ''; textoParcial = ''; acumulado = ''; cerrandoDictado = false; limpiarTemporizadores(); cortadoPorUsuario = false;
  }
  window.MFAsis = {
    pintarUso: pintarUso,
    alAbrir: function (vista) {
      // Al tocar la burbuja se abre primero el chat de texto; la conversación por voz solo se abre si se pide a propósito
      var v = vista === 'voz' ? 'voz' : 'chat';
      if (v === 'voz' && !SR) v = 'chat';
      detenerMic(true); cancelarAudio(); reiniciarBanderas();
      this.alCambiarVoz(MF.getVoz());
      sesionVoz = v === 'voz';
      mostrarVista(v);
      if (sesionVoz) iniciarMic();
    },
    alCerrar: function () {
      detenerMic(true); cerrarMedidor(); cancelarAudio();
      sesionVoz = false; esperandoIA = false;
      var anterior = vistaActual;
      vistaActual = null;
      cerrarTranscripcion();
      $('vConv').classList.remove('on'); $('vElegir').classList.remove('on'); $('chatPanel').classList.remove('on');
      $('chatBack').classList.remove('modo-chat', 'open');
      if (anterior === 'chat' && window.MFChatUI) MFChatUI.alOcultar();
    },
    alCambiarVoz: function (n) {
      vozElegidaPreview = n;
      if (avatar) avatar.voz(n);
      refrescarOrbe();
      if (vistaActual === 'elegir') pintarSelector();
    },
    // Desde el botón de voz del chat
    abrirVoz: function () {
      if (!SR) { MF.toast('Tu navegador no permite hablar con el asistente. Escribile por texto.'); return; }
      desbloquearAudio();
      reiniciarBanderas();
      sesionVoz = true;
      esperandoIA = MF.estaEnviando();
      mostrarVista('voz');
      if (!esperandoIA) iniciarMic();
    },
    elegirVoz: function () { vistaAntesDeElegir = vistaActual === 'voz' ? 'voz' : 'chat'; mostrarVista('elegir'); },
    hayVoz: !!SR
  };

  // ---------- Conexión de botones ----------
  function iniciar() {
    if (window.MFAvatar) {
      avatar = MFAvatar.crear($('mfAvatar'), { voz: MF.getVoz() });
      avatar.fuenteNivel(function () {
        var e = avatar.actual();
        if (e === 'listening') return medidorMic ? medidorMic.nivel() : 0;
        if (e === 'speaking') return window.MFAudio ? MFAudio.nivelSalida() : 0;
        return 0;
      });
      avatarPick = MFAvatar.crear($('mfAvatarPick'), { voz: MF.getVoz() });
      avatarPick.fuenteNivel(function () { return window.MFAudio ? MFAudio.nivelSalida() : 0; });
    }
    // En pantallas anchas el asistente es una ventana flotante: tocar afuera la cierra
    $('chatBack').addEventListener('click', function (e) { if (e.target === this) MF.cerrar(); });
    $('orbBtn').onclick = tocarOrbe;
    $('vMicBtn').onclick = alternarSilencio;
    $('vTecladoBtn').onclick = function () { terminarVoz(false); };
    $('vCerrarBtn').onclick = function () { terminarVoz(true); };
    $('vMinBtn').onclick = function () { terminarVoz(false); };
    $('vElegirVolver').onclick = function () { cancelarAudio(); mostrarVista(vistaAntesDeElegir); };
    $('orbPickBtn').onclick = tocarMuestra;
    $('dot1Btn').onclick = function () { elegirPreview('1'); };
    $('dot2Btn').onclick = function () { elegirPreview('2'); };
    $('vUsarBtn').onclick = function () { cancelarAudio(); MF.setVoz(vozElegidaPreview); mostrarVista(vistaAntesDeElegir); };
    gestos();
    if (!SR) { var t = $('vTecladoBtn'); if (t) t.style.display = 'none'; }

    MF.suscribir('mensajes', function () { pintarTranscripcion(); });
    MF.suscribir('parcial', function (t) { textoIAVivo = t || ''; if (vistaActual === 'voz') { refrescarOrbe(); pintarTranscripcion(); } });
    MF.suscribir('enviando', function (v) { if (!v) { textoIAVivo = textoIAVivo; } esperandoIA = !!v; if (vistaActual === 'voz') { refrescarOrbe(); pintarTranscripcion(); } });
    MF.suscribir('prefs', function () { aplicarVelocidad(); });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !vistaActual) return;
      e.stopPropagation();
      if (vistaActual === 'voz' && transAbierta) { cerrarTranscripcion(); return; }
      if (vistaActual === 'voz') { terminarVoz(true); return; }
      if (vistaActual === 'elegir') { cancelarAudio(); mostrarVista(vistaAntesDeElegir); return; }
      MF.cerrar();
    });
    refrescarOrbe();
    pintarUso();
  }

  // app.js inicia en DOMContentLoaded; este archivo se carga después, así que su
  // listener corre una vez que app.js ya conectó sus botones (y puede pisarlos).
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
