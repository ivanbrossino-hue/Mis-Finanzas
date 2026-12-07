/* ===========================================================
   Mis Finanzas AI — Audio (medidores de nivel)
   Dos medidores reales, usados por el avatar y por la detección de "hablar encima":
    - Micrófono: getUserMedia (con cancelación de eco) + AnalyserNode.
    - Salida: AnalyserNode sobre el <audio> que reproduce la voz del asistente.
   No graba ni envía nada: solo mide el volumen. El reconocimiento de voz (Web Speech) sigue
   viviendo en asistente.js / asistente-chat.js.
   API: window.MFAudio
   =========================================================== */
(function () {
  'use strict';

  var ctx = null;
  function contexto() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }
  function reanudar() { var c = contexto(); if (c && c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) {} } }

  // RMS 0..1 de un analizador, con curva suave (la voz normal queda cerca de 0.3–0.6)
  function leerNivel(analizador, buf) {
    analizador.getByteTimeDomainData(buf);
    var suma = 0;
    for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; suma += v * v; }
    var rms = Math.sqrt(suma / buf.length);
    return Math.min(1, Math.pow(rms * 4.2, 0.8));
  }

  // ---- Micrófono ----
  // Devuelve una promesa de { nivel(), cerrar() }. Rechaza con { codigo: 'permiso' | 'sin-mic' | 'no-soportado' }.
  function abrirMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ codigo: 'no-soportado' });
    var c = contexto();
    if (!c) return Promise.reject({ codigo: 'no-soportado' });
    reanudar();
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (stream) {
      var fuente = c.createMediaStreamSource(stream);
      var an = c.createAnalyser();
      an.fftSize = 512; an.smoothingTimeConstant = 0.5;
      fuente.connect(an); // NO se conecta a la salida: no se oye a sí mismo
      var buf = new Uint8Array(an.fftSize), suave = 0, cerrado = false;
      return {
        nivel: function () {
          if (cerrado) return 0;
          var n = leerNivel(an, buf);
          suave = n > suave ? n : suave * 0.82 + n * 0.18; // sube rápido, baja despacio
          return suave;
        },
        cerrar: function () {
          if (cerrado) return; cerrado = true;
          try { fuente.disconnect(); } catch (e) {}
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
        }
      };
    }, function (err) {
      var n = err && err.name;
      throw { codigo: (n === 'NotAllowedError' || n === 'SecurityError') ? 'permiso' : 'sin-mic' };
    });
  }

  // ---- Salida (voz del asistente) ----
  var salida = null; // { an, buf, suave }
  function conectarSalida(audioEl) {
    if (salida || !audioEl) return !!salida;
    var c = contexto();
    if (!c) return false;
    try {
      var fuente = c.createMediaElementSource(audioEl);
      var an = c.createAnalyser();
      an.fftSize = 512; an.smoothingTimeConstant = 0.4;
      fuente.connect(an); an.connect(c.destination); // sigue sonando por el parlante
      salida = { an: an, buf: new Uint8Array(an.fftSize), suave: 0 };
      return true;
    } catch (e) { salida = null; return false; }
  }
  function nivelSalida() {
    if (!salida) return 0;
    var n = leerNivel(salida.an, salida.buf);
    salida.suave = n > salida.suave ? n : salida.suave * 0.8 + n * 0.2;
    return salida.suave;
  }

  // Android + Chrome: el reconocimiento de voz y getUserMedia compiten por el micrófono
  function micCompartidoConReconocimiento() { return !/Android/i.test(navigator.userAgent || ''); }

  window.MFAudio = { abrirMic: abrirMic, conectarSalida: conectarSalida, nivelSalida: nivelSalida, reanudar: reanudar, contexto: contexto, puedeCompartirMic: micCompartidoConReconocimiento };
})();
