/* ===========================================================
   Mis Finanzas AI — Markdown seguro (subconjunto)
   Convierte el texto del asistente en HTML. Primero escapa TODO el HTML del texto y recién
   después aplica el formato, así nada de lo que escriba el modelo (o un archivo adjunto)
   puede inyectar etiquetas o scripts.
   Soporta: **negrita**, *cursiva*, `código`, bloques ``` ```, listas (- / 1.), tablas,
   títulos (#) como texto fuerte, enlaces http(s) y URLs sueltas.
   API: window.MFMarkdown.render(texto) -> string HTML
   =========================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // Solo http(s): nada de javascript:, data:, etc.
  function urlSegura(u) { return /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : null; }

  // Formato en línea sobre texto YA escapado
  function inline(t) {
    var guardados = [];
    function guardar(html) { guardados.push(html); return '\u0001' + (guardados.length - 1) + '\u0002'; }
    // `código`
    t = t.replace(/`([^`\n]+)`/g, function (m, c) { return guardar('<code class="md-ic">' + c + '</code>'); });
    // [texto](url)
    t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, function (m, txt, url) {
      var u = urlSegura(url.replace(/&amp;/g, '&'));
      return u ? guardar('<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + txt + '</a>') : m;
    });
    // URLs sueltas (sin comerse la puntuación final)
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, function (m, pre, url) {
      var fin = (url.match(/[.,;:!?)\]]+$/) || [''])[0];
      var limpia = url.slice(0, url.length - fin.length);
      var u = urlSegura(limpia.replace(/&amp;/g, '&'));
      return u ? pre + guardar('<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + limpia + '</a>') + fin : m;
    });
    t = t.replace(/\*\*([^*\n][^*\n]*?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*(?!\w)/g, '$1<em>$2</em>');
    return t.replace(/\u0001(\d+)\u0002/g, function (m, i) { return guardados[+i]; });
  }

  function celdas(linea) {
    var l = linea.trim();
    if (l.charAt(0) === '|') l = l.slice(1);
    if (l.charAt(l.length - 1) === '|') l = l.slice(0, -1);
    return l.split('|').map(function (c) { return c.trim(); });
  }
  function esSeparadorTabla(l) { return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l); }
  function esFilaTabla(l) { return l.indexOf('|') !== -1 && /\|/.test(l.trim()) && l.trim().length > 2; }
  // Celdas con números / montos / porcentajes van alineadas a la derecha
  function esNumerica(c) { return /^[\s+\-−↑↓$%0-9.,·()]+$/.test(c) && /\d/.test(c); }

  function tabla(lineas) {
    var cab = celdas(lineas[0]);
    var cuerpo = lineas.slice(2).map(celdas);
    var html = '<div class="md-tabla"><table><thead><tr>' + cab.map(function (c, i) {
      var num = cuerpo.length && cuerpo.every(function (f) { return esNumerica(f[i] || '') || !(f[i] || ''); }) && cuerpo.some(function (f) { return esNumerica(f[i] || ''); });
      return '<th' + (num ? ' class="n"' : '') + '>' + inline(esc(c)) + '</th>';
    }).join('') + '</tr></thead><tbody>';
    cuerpo.forEach(function (f) {
      html += '<tr>' + cab.map(function (_, i) {
        var c = f[i] || '';
        return '<td' + (esNumerica(c) ? ' class="n"' : '') + '>' + inline(esc(c)) + '</td>';
      }).join('') + '</tr>';
    });
    return html + '</tbody></table></div>';
  }

  function render(texto) {
    var lineas = String(texto == null ? '' : texto).replace(/\r\n?/g, '\n').split('\n');
    var out = [], i = 0;
    while (i < lineas.length) {
      var l = lineas[i];
      // bloque de código (si no cierra, se toma hasta el final: sirve mientras llega por stream)
      var f = /^\s*```\s*([\w-]*)\s*$/.exec(l);
      if (f) {
        var cod = []; i++;
        while (i < lineas.length && !/^\s*```\s*$/.test(lineas[i])) { cod.push(lineas[i]); i++; }
        i++;
        out.push('<div class="md-code"><div class="md-code-h"><span>' + esc(f[1] || 'cálculo') + '</span><button type="button" data-md-copiar>Copiar</button></div><pre><code>' + esc(cod.join('\n')) + '</code></pre></div>');
        continue;
      }
      // tabla: encabezado + separador + filas
      if (esFilaTabla(l) && i + 1 < lineas.length && esSeparadorTabla(lineas[i + 1])) {
        var bloque = [l, lineas[i + 1]]; i += 2;
        while (i < lineas.length && esFilaTabla(lineas[i])) { bloque.push(lineas[i]); i++; }
        out.push(tabla(bloque));
        continue;
      }
      // lista con viñetas
      if (/^\s*[-*•]\s+/.test(l)) {
        var li = [];
        while (i < lineas.length && /^\s*[-*•]\s+/.test(lineas[i])) { li.push('<li>' + inline(esc(lineas[i].replace(/^\s*[-*•]\s+/, ''))) + '</li>'); i++; }
        out.push('<ul class="md-ul">' + li.join('') + '</ul>');
        continue;
      }
      // lista numerada
      if (/^\s*\d+[.)]\s+/.test(l)) {
        var ol = [];
        while (i < lineas.length && /^\s*\d+[.)]\s+/.test(lineas[i])) { ol.push('<li>' + inline(esc(lineas[i].replace(/^\s*\d+[.)]\s+/, ''))) + '</li>'); i++; }
        out.push('<ol class="md-ol">' + ol.join('') + '</ol>');
        continue;
      }
      // título: se muestra como texto fuerte (no hay h1/h2 dentro de un chat)
      var h = /^\s*#{1,6}\s+(.*)$/.exec(l);
      if (h) { out.push('<p class="md-p md-h">' + inline(esc(h[1])) + '</p>'); i++; continue; }
      if (!l.trim()) { i++; continue; }
      // párrafo: líneas seguidas hasta un corte
      var par = [];
      while (i < lineas.length && lineas[i].trim() && !/^\s*```/.test(lineas[i]) && !/^\s*[-*•]\s+/.test(lineas[i]) && !/^\s*\d+[.)]\s+/.test(lineas[i]) && !/^\s*#{1,6}\s+/.test(lineas[i]) &&
        !(esFilaTabla(lineas[i]) && i + 1 < lineas.length && esSeparadorTabla(lineas[i + 1]))) { par.push(inline(esc(lineas[i]))); i++; }
      out.push('<p class="md-p">' + par.join('<br>') + '</p>');
    }
    return out.join('');
  }

  window.MFMarkdown = { render: render, escapar: esc };
})();
