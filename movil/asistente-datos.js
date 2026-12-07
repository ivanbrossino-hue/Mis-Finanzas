/* ===========================================================
   Mis Finanzas AI — Conversaciones en Supabase (por usuario)
   Tablas: asistente_conversaciones y asistente_mensajes (nube/14-asistente-conversaciones.sql).
   La seguridad NO depende de este archivo: la garantiza el RLS del servidor (user_id = auth.uid()).
   Aun así, todas las consultas filtran por el usuario para no pedir filas ajenas.
   Si las tablas todavía no existen (el SQL no se ejecutó), activo() devuelve false y app.js
   sigue guardando en estado.chats como antes: nada se rompe ni se pierde.
   API: window.MFDatos
   =========================================================== */
(function () {
  'use strict';

  var sb = null, uid = null;
  var estado = 'desconocido';   // 'desconocido' | 'si' | 'no'
  var verificacion = null;

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach(function (_, i) { b[i] = Math.random() * 256; });
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // La tabla no existe todavía (404 / PGRST205 / 42P01) -> false; cualquier otro error (red, sesión) -> desconocido
  function esTablaInexistente(err) {
    if (!err) return false;
    var c = String(err.code || '');
    return c === 'PGRST205' || c === '42P01' || c === 'PGRST200' || err.status === 404 || /does not exist|could not find the table|schema cache/i.test(String(err.message || ''));
  }

  function iniciar(cliente, userId) {
    if (!cliente || !userId) { estado = 'no'; return Promise.resolve(false); }
    if (sb !== cliente || uid !== userId) { sb = cliente; uid = userId; estado = 'desconocido'; verificacion = null; }
    if (estado !== 'desconocido') return Promise.resolve(estado === 'si');
    if (!verificacion) {
      verificacion = sb.from('asistente_conversaciones').select('id').limit(1).then(function (r) {
        if (r.error) { estado = esTablaInexistente(r.error) ? 'no' : 'desconocido'; }
        else estado = 'si';
        verificacion = null;
        return estado === 'si';
      }, function () { verificacion = null; return false; });
    }
    return verificacion;
  }
  function activo() { return estado === 'si'; }

  function fallo(r) { if (r && r.error) throw r.error; return r; }
  function aMs(v) { var t = Date.parse(v); return isFinite(t) ? t : Date.now(); }

  function listar() {
    return sb.from('asistente_conversaciones').select('id,titulo,actualizado_en').eq('user_id', uid)
      .order('actualizado_en', { ascending: false }).limit(200).then(function (r) {
        fallo(r);
        return (r.data || []).map(function (c) { return { id: c.id, titulo: c.titulo, actualizado: aMs(c.actualizado_en) }; });
      });
  }
  function crear(id, titulo) {
    return sb.from('asistente_conversaciones').insert({ id: id, user_id: uid, titulo: String(titulo || 'Conversación').slice(0, 120) }).then(fallo);
  }
  function renombrar(id, titulo) {
    return sb.from('asistente_conversaciones').update({ titulo: String(titulo || 'Conversación').slice(0, 120) }).eq('id', id).eq('user_id', uid).then(fallo);
  }
  function tocar(id) {
    return sb.from('asistente_conversaciones').update({ actualizado_en: new Date().toISOString() }).eq('id', id).eq('user_id', uid).then(fallo);
  }
  function eliminar(id) {
    return sb.from('asistente_conversaciones').delete().eq('id', id).eq('user_id', uid).then(fallo);
  }
  function eliminarTodo() {
    return sb.from('asistente_conversaciones').delete().eq('user_id', uid).then(fallo);
  }
  function eliminarMensaje(id) {
    return sb.from('asistente_mensajes').delete().eq('id', id).eq('user_id', uid).then(fallo);
  }
  // Todo lo del usuario, para descargarlo: [{ titulo, actualizado, mensajes: [{ rol, texto, origen, fecha }] }]
  function exportar() {
    return Promise.all([
      sb.from('asistente_conversaciones').select('id,titulo,creado_en,actualizado_en').eq('user_id', uid).order('actualizado_en', { ascending: false }).limit(500),
      sb.from('asistente_mensajes').select('conversacion_id,rol,texto,origen,creado_en').eq('user_id', uid).order('creado_en', { ascending: true }).limit(10000)
    ]).then(function (r) {
      fallo(r[0]); fallo(r[1]);
      var por = {};
      (r[1].data || []).forEach(function (m) { (por[m.conversacion_id] = por[m.conversacion_id] || []).push({ rol: m.rol, texto: m.texto, origen: m.origen, fecha: m.creado_en }); });
      return (r[0].data || []).map(function (c) { return { titulo: c.titulo, creado: c.creado_en, actualizado: c.actualizado_en, mensajes: por[c.id] || [] }; });
    });
  }
  function mensajes(id) {
    return sb.from('asistente_mensajes').select('id,rol,texto,texto_ia,origen,adjuntos,visual,creado_en')
      .eq('conversacion_id', id).eq('user_id', uid).order('creado_en', { ascending: true }).limit(500).then(function (r) {
        fallo(r);
        return (r.data || []).map(function (m) {
          return { id: m.id, rol: m.rol, texto: m.texto, textoIA: m.texto_ia || undefined, origen: m.origen, adjuntos: m.adjuntos || undefined, visual: m.visual || undefined, guardado: true };
        });
      });
  }
  // lista: [{ id, rol, texto, textoIA, origen, adjuntos }]; conserva el orden aunque se manden juntos
  function agregar(convId, lista) {
    var base = Date.now();
    var filas = lista.map(function (m, i) {
      return {
        id: m.id || uuid(), conversacion_id: convId, user_id: uid, rol: m.rol, texto: String(m.texto || '').slice(0, 20000),
        texto_ia: m.textoIA ? String(m.textoIA).slice(0, 20000) : null, origen: m.origen === 'voz' ? 'voz' : 'texto',
        adjuntos: (m.adjuntos && m.adjuntos.length) ? m.adjuntos : null, visual: m.visual || null, creado_en: new Date(base + i).toISOString()
      };
    });
    if (!filas.length) return Promise.resolve();
    return sb.from('asistente_mensajes').insert(filas).then(fallo);
  }

  // Copia las conversaciones viejas (estado.chats) a las tablas, una sola vez por conversación y por usuario.
  // No toca ni borra estado.chats. Devuelve la cantidad migrada.
  function migrar(legado) {
    var clave = 'misFinanzas_asisMig_' + uid, hechos = [];
    try { hechos = JSON.parse(localStorage.getItem(clave) || '[]'); } catch (e) { hechos = []; }
    var pendientes = (legado || []).filter(function (c) { return c && c.id && hechos.indexOf(c.id) === -1 && (c.mensajes || []).length; });
    var n = 0;
    return pendientes.reduce(function (p, c) {
      return p.then(function () {
        var id = uuid(), fin = c.actualizado || Date.now(), msgs = c.mensajes || [];
        return sb.from('asistente_conversaciones').insert({ id: id, user_id: uid, titulo: String(c.titulo || 'Conversación').slice(0, 120), creado_en: new Date(fin - msgs.length * 1000).toISOString(), actualizado_en: new Date(fin).toISOString() })
          .then(fallo).then(function () {
            var filas = msgs.map(function (m, i) {
              return { id: uuid(), conversacion_id: id, user_id: uid, rol: m.rol === 'assistant' ? 'assistant' : 'user', texto: String(m.texto || '').slice(0, 20000),
                texto_ia: m.textoIA ? String(m.textoIA).slice(0, 20000) : null, origen: 'texto', creado_en: new Date(fin - (msgs.length - i) * 1000).toISOString() };
            });
            return sb.from('asistente_mensajes').insert(filas).then(fallo);
          }).then(function () {
            hechos.push(c.id); n++;
            try { localStorage.setItem(clave, JSON.stringify(hechos)); } catch (e) {}
          });
      });
    }, Promise.resolve()).then(function () { return n; });
  }

  window.MFDatos = { iniciar: iniciar, activo: activo, uuid: uuid, listar: listar, crear: crear, renombrar: renombrar, tocar: tocar, eliminar: eliminar, eliminarTodo: eliminarTodo, mensajes: mensajes, eliminarMensaje: eliminarMensaje, exportar: exportar, agregar: agregar, migrar: migrar };
})();
