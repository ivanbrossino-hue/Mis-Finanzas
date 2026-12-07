/* ===========================================================
   Mis Finanzas AI — Avatar esférico (sistema de estados)
   Cada estado tiene su propia animación (ver asistente.css, selectores [data-estado]):
     idle       flota y "respira"
     listening  anillos que reaccionan al volumen del micrófono (--nivel)
     thinking   las capas de cristal giran en sentidos opuestos
     speaking   se expande y contrae con el volumen del audio de la IA (--nivel)
     muted      apagado y desaturado, con la insignia de micrófono cortado
   El estado lo fija quien conoce los eventos reales (reconocimiento, pedido a la IA, reproducción):
   el avatar no inventa nada. Solo listening/speaking usan requestAnimationFrame, y solo
   mientras la pestaña está visible; el resto es CSS puro (transform/opacity).
   API: var av = MFAvatar.crear(el, { voz: '1' });
        av.estado(nombre) · av.fuenteNivel(fn) · av.pulso(0..1) · av.voz('1'|'2') · av.destruir()
   =========================================================== */
(function () {
  'use strict';

  var ESTADOS = ['idle', 'listening', 'thinking', 'speaking', 'muted'];
  var SVG_MUTE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0011 3M18.5 11.5v.5M12 18v3M3 3l18 18"/></svg>';

  function crear(el, opciones) {
    opciones = opciones || {};
    el.classList.add('mfa');
    el.innerHTML = '<span class="mfa-aura"></span>' +
      '<span class="mfa-ring r1"></span><span class="mfa-ring r2"></span><span class="mfa-ring r3"></span>' +
      '<span class="mfa-orb"><span class="mfa-glass g1"></span><span class="mfa-glass g2"></span><span class="mfa-glass g3"></span><span class="mfa-spec"></span></span>' +
      '<span class="mfa-mute">' + SVG_MUTE + '</span>';
    el.setAttribute('data-estado', 'idle');
    el.setAttribute('data-voz', opciones.voz === '2' ? '2' : '1');

    var actual = 'idle', fuente = null, pulso = 0, nivel = 0, raf = 0, destruido = false;

    function bucle() {
      raf = 0;
      if (destruido || document.hidden || (actual !== 'listening' && actual !== 'speaking')) return;
      var objetivo = 0;
      try { objetivo = fuente ? Number(fuente()) || 0 : 0; } catch (e) { objetivo = 0; }
      objetivo = Math.max(objetivo, pulso);
      pulso *= 0.9;
      nivel += (objetivo - nivel) * (objetivo > nivel ? 0.5 : 0.18);
      el.style.setProperty('--nivel', nivel.toFixed(3));
      raf = requestAnimationFrame(bucle);
    }
    function arrancar() { if (!raf && !destruido) raf = requestAnimationFrame(bucle); }
    function alVisibilidad() { if (!document.hidden) arrancar(); }
    document.addEventListener('visibilitychange', alVisibilidad);

    var api = {
      estado: function (nuevo) {
        if (ESTADOS.indexOf(nuevo) === -1 || nuevo === actual) return actual;
        actual = nuevo;
        el.setAttribute('data-estado', nuevo);
        if (nuevo !== 'listening' && nuevo !== 'speaking') { nivel = 0; pulso = 0; el.style.setProperty('--nivel', '0'); }
        else arrancar();
        return actual;
      },
      actual: function () { return actual; },
      fuenteNivel: function (fn) { fuente = fn; if (actual === 'listening' || actual === 'speaking') arrancar(); },
      // Un golpe de actividad real (por ejemplo, un evento del reconocimiento o una palabra dicha por la voz del navegador)
      pulso: function (x) { pulso = Math.max(pulso, Math.min(1, x == null ? 0.6 : x)); arrancar(); },
      voz: function (v) { el.setAttribute('data-voz', v === '2' ? '2' : '1'); },
      destruir: function () { destruido = true; if (raf) cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', alVisibilidad); }
    };
    return api;
  }

  window.MFAvatar = { crear: crear };
})();
