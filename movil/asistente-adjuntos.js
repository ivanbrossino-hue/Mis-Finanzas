/* ===========================================================
   Mis Finanzas AI — Archivos adjuntos (procesamiento, sin interfaz)
   Qué se puede analizar DE VERDAD (lo verifica nube/chat-ia):
     · Imágenes (JPG/PNG/WEBP/GIF): se reducen en el celular y las lee el modelo (visión).
     · PDF: se mandan tal cual y los lee el modelo (Gemini / Claude).
     · CSV: se leen en el celular y se mandan como texto.
     · Excel (.xlsx/.xls): se convierten a texto en el celular con SheetJS (se descarga solo si adjuntás un Excel).
   Word y otros formatos NO se aceptan: no hay integración, y no se muestra como funcional.
   Estado y límites acá; el dibujo de las vistas previas lo hace asistente-chat.js.
   API: window.MFAdj
   =========================================================== */
(function () {
  'use strict';

  var MAX_ARCHIVOS = 4;
  var MAX_BYTES = 10 * 1024 * 1024;         // por archivo
  var MAX_TEXTO = 60000;                     // caracteres de CSV/Excel que se mandan
  var LADO_MAX_IMAGEN = 1600;
  var SHEETJS = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.mini.min.js';

  var lista = [];      // { id, nombre, tam, tipo, estado: 'procesando'|'listo'|'error', error, vista, bin, texto, truncado }
  var oyentes = [];
  var seq = 0;

  function avisar() { oyentes.forEach(function (f) { try { f(lista.slice()); } catch (e) {} }); }
  function onCambio(f) { oyentes.push(f); }

  function extension(nombre) { var m = /\.([a-z0-9]+)$/i.exec(nombre || ''); return m ? m[1].toLowerCase() : ''; }
  function clasificar(archivo) {
    var ext = extension(archivo.name), mime = (archivo.type || '').toLowerCase();
    if (/^image\/(jpeg|png|webp|gif)$/.test(mime) || /^(jpe?g|png|webp|gif)$/.test(ext)) return 'imagen';
    if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (ext === 'csv' || mime === 'text/csv') return 'csv';
    if (/^(xlsx|xls)$/.test(ext) || /spreadsheetml|ms-excel/.test(mime)) return 'excel';
    return null;
  }

  function leerComoBuffer(archivo) {
    return new Promise(function (ok, mal) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { mal(new Error('No pude leer el archivo.')); };
      r.readAsArrayBuffer(archivo);
    });
  }
  function aBase64(buffer) {
    var bytes = new Uint8Array(buffer), trozo = 0x8000, s = '';
    for (var i = 0; i < bytes.length; i += trozo) s += String.fromCharCode.apply(null, bytes.subarray(i, i + trozo));
    return btoa(s);
  }

  // Imagen: se reduce y se pasa a JPEG (las fotos de celular pesan varios MB y no hace falta tanto detalle)
  function procesarImagen(archivo, item) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(archivo), img = new Image();
      img.onload = function () {
        try {
          var esc = Math.min(1, LADO_MAX_IMAGEN / Math.max(img.naturalWidth, img.naturalHeight));
          var w = Math.max(1, Math.round(img.naturalWidth * esc)), h = Math.max(1, Math.round(img.naturalHeight * esc));
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
          var data = c.toDataURL('image/jpeg', 0.82);
          item.bin = { mime: 'image/jpeg', data: data.split(',')[1] };
          // vista previa chica
          var p = document.createElement('canvas'), pe = Math.min(1, 96 / Math.max(w, h));
          p.width = Math.max(1, Math.round(w * pe)); p.height = Math.max(1, Math.round(h * pe));
          p.getContext('2d').drawImage(c, 0, 0, p.width, p.height);
          item.vista = p.toDataURL('image/jpeg', 0.7);
          URL.revokeObjectURL(url); ok();
        } catch (e) { URL.revokeObjectURL(url); mal(new Error('No pude procesar la imagen.')); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('No pude abrir la imagen (¿formato no compatible?).')); };
      img.src = url;
    });
  }

  function procesarPdf(archivo, item) {
    return leerComoBuffer(archivo).then(function (buf) {
      var cab = String.fromCharCode.apply(null, new Uint8Array(buf, 0, Math.min(5, buf.byteLength)));
      if (cab.indexOf('%PDF') !== 0) throw new Error('Ese archivo no parece un PDF válido.');
      item.bin = { mime: 'application/pdf', data: aBase64(buf) };
    });
  }

  function decodificarTexto(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); } // CSV de bancos argentinos: suele venir en Latin-1
  }
  function recortar(item, texto) {
    if (texto.length > MAX_TEXTO) { item.truncado = true; texto = texto.slice(0, MAX_TEXTO); }
    item.texto = texto;
    if (!texto.trim()) throw new Error('El archivo está vacío.');
  }
  function procesarCsv(archivo, item) {
    return leerComoBuffer(archivo).then(function (buf) { recortar(item, decodificarTexto(buf)); });
  }

  var promesaSheet = null;
  function cargarSheetJS() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (promesaSheet) return promesaSheet;
    promesaSheet = new Promise(function (ok, mal) {
      var s = document.createElement('script');
      s.src = SHEETJS; s.async = true;
      s.onload = function () { window.XLSX ? ok(window.XLSX) : mal(new Error('x')); };
      s.onerror = function () { promesaSheet = null; mal(new Error('No pude cargar el lector de Excel (¿sin conexión?). Probá de nuevo o exportá la planilla a CSV.')); };
      document.head.appendChild(s);
    });
    return promesaSheet;
  }
  function procesarExcel(archivo, item) {
    return Promise.all([leerComoBuffer(archivo), cargarSheetJS()]).then(function (r) {
      var libro;
      try { libro = r[1].read(r[0], { type: 'array' }); } catch (e) { throw new Error('No pude leer esa planilla.'); }
      var partes = libro.SheetNames.slice(0, 3).map(function (n) {
        return '## Hoja: ' + n + '\n' + r[1].utils.sheet_to_csv(libro.Sheets[n]);
      });
      recortar(item, partes.join('\n\n'));
    });
  }

  function agregar(archivos) {
    var rechazos = [];
    Array.prototype.slice.call(archivos || []).forEach(function (archivo) {
      if (lista.length >= MAX_ARCHIVOS) { rechazos.push('Podés adjuntar hasta ' + MAX_ARCHIVOS + ' archivos por mensaje.'); return; }
      var tipo = clasificar(archivo);
      if (!tipo) { rechazos.push('“' + archivo.name + '”: ese formato todavía no se puede analizar. Probá con PDF, Excel, CSV o una imagen.'); return; }
      if (archivo.size > MAX_BYTES) { rechazos.push('“' + archivo.name + '” pesa más de 10 MB.'); return; }
      if (!archivo.size) { rechazos.push('“' + archivo.name + '” está vacío.'); return; }
      var item = { id: 'adj' + (++seq), nombre: archivo.name || 'archivo', tam: archivo.size, tipo: tipo, estado: 'procesando', error: null, vista: null, bin: null, texto: null, truncado: false };
      lista.push(item);
      var trabajo = tipo === 'imagen' ? procesarImagen(archivo, item) : tipo === 'pdf' ? procesarPdf(archivo, item) : tipo === 'csv' ? procesarCsv(archivo, item) : procesarExcel(archivo, item);
      trabajo.then(function () { item.estado = 'listo'; }, function (e) { item.estado = 'error'; item.error = (e && e.message) || 'No pude procesar el archivo.'; })
        .then(avisar);
    });
    avisar();
    return rechazos;
  }

  function quitar(id) { lista = lista.filter(function (a) { return a.id !== id; }); avisar(); }
  function limpiar() { if (!lista.length) return; lista = []; avisar(); }
  function todos() { return lista.slice(); }
  function procesando() { return lista.some(function (a) { return a.estado === 'procesando'; }); }
  function hayListos() { return lista.some(function (a) { return a.estado === 'listo'; }); }

  // Lo que se manda a chat-ia y lo que se guarda como metadato del mensaje (sin contenido)
  function paraEnviar() {
    var listos = lista.filter(function (a) { return a.estado === 'listo'; });
    return {
      bin: listos.filter(function (a) { return a.bin; }).map(function (a) { return { mime: a.bin.mime, data: a.bin.data, nombre: a.nombre }; }),
      texto: listos.filter(function (a) { return a.texto; }).map(function (a) { return { nombre: a.nombre, texto: a.texto + (a.truncado ? '\n[…archivo recortado por tamaño]' : '') }; }),
      meta: listos.map(function (a) { return { nombre: a.nombre, tam: a.tam, tipo: a.tipo }; })
    };
  }

  function tamanoLegible(b) { return b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB'; }

  window.MFAdj = { agregar: agregar, quitar: quitar, limpiar: limpiar, todos: todos, procesando: procesando, hayListos: hayListos, paraEnviar: paraEnviar, onCambio: onCambio, tamano: tamanoLegible, MAX_ARCHIVOS: MAX_ARCHIVOS };
})();
