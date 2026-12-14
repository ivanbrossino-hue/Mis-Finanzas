package ar.misfinanzas.detector

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject

/**
 * Dictado por voz para el asistente.
 *
 * Dentro de un WebView el reconocimiento de voz del navegador (webkitSpeechRecognition) no funciona: siempre
 * contesta "sin permiso". Por eso la app inyecta al inicio de la página [SHIM], que reemplaza
 * window.SpeechRecognition por uno que usa el reconocimiento de voz de Android (SpeechRecognizer). La web
 * (asistente.js, asistente-chat.js) no cambia: usa la misma API de siempre.
 *
 * El primer uso pide el permiso del micrófono (RECORD_AUDIO) con el cartel normal de Android.
 * Solo atiende a la página propia (Config.SITIO).
 */
class Voz(private val act: MainActivity, private val web: () -> WebView) {

    private val main = Handler(Looper.getMainLooper())
    private var rec: SpeechRecognizer? = null

    private var actual = 0                 // id de la sesión en curso (lo pone la web); 0 = ninguna
    private var lang = "es-AR"
    private var parciales = false
    private var continuo = false
    private var detenerPedido = false
    private var empezo = false
    private var reintentosOcupado = 0
    private val finales = mutableListOf<String>()
    private var esperandoPermiso = false

    // ---------- Llamadas desde la web (hilo del puente: todo se pasa al hilo principal) ----------

    @JavascriptInterface
    fun iniciar(id: Int, lang: String?, parciales: Boolean, continuo: Boolean) {
        main.post { iniciarEnMain(id, lang, parciales, continuo) }
    }

    @JavascriptInterface
    fun detener(id: Int) {
        main.post {
            if (id != actual) return@post
            if (esperandoPermiso) { terminar(); return@post }
            detenerPedido = true
            try { rec?.stopListening() } catch (e: Exception) { terminar(); return@post }
            // Si Android no devuelve nada después de cortar, igual se cierra la sesión
            main.postDelayed({ if (actual == id) terminar() }, 2500)
        }
    }

    @JavascriptInterface
    fun cancelar(id: Int) {
        main.post {
            if (id != actual) return@post
            try { rec?.cancel() } catch (e: Exception) {}
            terminar()
        }
    }

    // ---------- Ciclo de vida (los llama MainActivity) ----------

    fun alPausar() {
        if (actual != 0 && !esperandoPermiso) {
            try { rec?.cancel() } catch (e: Exception) {}
            terminar()
        }
    }

    fun alDestruir() {
        try { rec?.destroy() } catch (e: Exception) {}
        rec = null
        actual = 0
    }

    /** Respuesta del cartel de permiso del micrófono. */
    fun permisoRespondido(concedido: Boolean) {
        if (!esperandoPermiso) return
        esperandoPermiso = false
        if (actual == 0) return
        if (concedido) {
            arrancar()
        } else {
            if (!act.shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
                Toast.makeText(
                    act,
                    "Para hablarle al asistente, activá el micrófono en Ajustes > Apps > Mis Finanzas > Permisos.",
                    Toast.LENGTH_LONG,
                ).show()
            }
            error("not-allowed")
            terminar()
        }
    }

    // ---------- Sesión ----------

    private fun iniciarEnMain(id: Int, lang: String?, parciales: Boolean, continuo: Boolean) {
        if (actual != 0) {   // quedó una sesión abierta: se cierra antes de abrir otra
            try { rec?.cancel() } catch (e: Exception) {}
            terminar()
        }
        actual = id
        this.lang = (lang ?: "").ifBlank { "es-AR" }
        this.parciales = parciales
        this.continuo = continuo
        detenerPedido = false
        empezo = false
        reintentosOcupado = 0
        finales.clear()

        val host = try { Uri.parse(web().url ?: "").host } catch (e: Exception) { null }
        if (host != Uri.parse(Config.SITIO).host) {
            error("not-allowed")
            terminar()
            return
        }
        if (act.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            esperandoPermiso = true
            act.pedirPermisoMicrofono()
            return
        }
        arrancar()
    }

    private fun arrancar() {
        if (actual == 0) return
        if (!SpeechRecognizer.isRecognitionAvailable(act)) {
            Toast.makeText(
                act,
                "Este celular no tiene el dictado por voz de Google. Instalá o actualizá la app de Google para poder hablarle al asistente.",
                Toast.LENGTH_LONG,
            ).show()
            error("sin-servicio")
            terminar()
            return
        }
        val r = rec ?: SpeechRecognizer.createSpeechRecognizer(act).also {
            it.setRecognitionListener(Oyente())
            rec = it
        }
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, act.packageName)
        try {
            r.startListening(intent)
        } catch (e: Exception) {
            error("audio-capture")
            terminar()
        }
    }

    private fun terminar() {
        val id = actual
        if (id == 0) return
        actual = 0
        esperandoPermiso = false
        enviar(id, "end", null)
    }

    private fun error(codigo: String) {
        if (actual == 0) return
        enviar(actual, "error", JSONObject().put("error", codigo))
    }

    private fun resultados(parcial: String?) {
        val arr = JSONArray()
        finales.forEach { arr.put(JSONObject().put("t", it).put("f", true)) }
        if (!parcial.isNullOrBlank()) arr.put(JSONObject().put("t", parcial).put("f", false))
        if (arr.length() == 0) return
        enviar(actual, "result", JSONObject().put("resultados", arr))
    }

    private fun enviar(id: Int, tipo: String, datos: JSONObject?) {
        val js = "window.__mfVoz&&window.__mfVoz.evento($id," + JSONObject.quote(tipo) + "," + (datos?.toString() ?: "null") + ")"
        try { web().evaluateJavascript(js, null) } catch (e: Exception) {}
    }

    private fun texto(b: Bundle?): String? =
        b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.trim()

    private inner class Oyente : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {
            if (actual == 0 || empezo) return
            empezo = true
            enviar(actual, "start", null)
            enviar(actual, "audiostart", null)
        }

        override fun onBeginningOfSpeech() {
            if (actual != 0) enviar(actual, "speechstart", null)
        }

        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}

        override fun onEndOfSpeech() {
            if (actual != 0) enviar(actual, "speechend", null)
        }

        override fun onPartialResults(partialResults: Bundle?) {
            if (actual == 0 || !parciales) return
            val t = texto(partialResults)
            if (!t.isNullOrBlank()) resultados(t)
        }

        override fun onResults(results: Bundle?) {
            if (actual == 0) return
            val t = texto(results)
            if (!t.isNullOrBlank()) {
                finales.add(t)
                resultados(null)
            }
            if (continuo && !detenerPedido) {
                // Como en el navegador con continuous = true: se sigue escuchando hasta que la web corte
                val id = actual
                main.postDelayed({ if (actual == id && !detenerPedido) arrancar() }, 120)
            } else {
                terminar()
            }
        }

        override fun onError(code: Int) {
            if (actual == 0) return
            if (detenerPedido) { terminar(); return }
            when (code) {
                SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> {
                    // En modo continuo, si ya se dijo algo, el silencio solo cierra la sesión (la web decide qué hacer)
                    if (!(continuo && finales.isNotEmpty())) error("no-speech")
                }
                SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> error("not-allowed")
                SpeechRecognizer.ERROR_AUDIO -> error("audio-capture")
                SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> {
                    if (reintentosOcupado++ < 1) {
                        try { rec?.destroy() } catch (e: Exception) {}
                        rec = null
                        val id = actual
                        main.postDelayed({ if (actual == id) arrancar() }, 250)
                        return
                    }
                    error("network")
                }
                SpeechRecognizer.ERROR_CLIENT -> error("aborted")
                12, 13 -> error("language-not-supported")   // idioma no disponible (Android 12+)
                else -> error("network")
            }
            terminar()
        }

        override fun onEvent(eventType: Int, params: Bundle?) {}
    }

    companion object {
        /**
         * Reemplazo de window.SpeechRecognition que usa el reconocimiento de voz de Android (ver arriba).
         * Corre al inicio de cada página propia, antes que los scripts de la web.
         */
        val SHIM = """
(function(){
  if (window.__mfVoz || !window.MisFinanzasVoz) return;
  var B = window.MisFinanzasVoz, activos = {}, sig = 1;
  function SR(){
    this.lang = 'es-AR'; this.interimResults = false; this.continuous = false; this.maxAlternatives = 1;
    this.onstart = this.onend = this.onresult = this.onerror = this.onnomatch = null;
    this.onaudiostart = this.onaudioend = this.onspeechstart = this.onspeechend = this.onsoundstart = this.onsoundend = null;
    this._l = {}; this._id = 0;
  }
  SR.prototype.addEventListener = function(t, f){ (this._l[t] = this._l[t] || []).push(f); };
  SR.prototype.removeEventListener = function(t, f){ var a = this._l[t] || [], i = a.indexOf(f); if (i >= 0) a.splice(i, 1); };
  SR.prototype._emit = function(t, e){
    e = e || {}; e.type = t; e.target = this; var self = this, h = this['on' + t];
    try { if (h) h.call(this, e); } catch (x) { setTimeout(function(){ throw x; }); }
    (this._l[t] || []).slice().forEach(function(f){ try { f.call(self, e); } catch (x) { setTimeout(function(){ throw x; }); } });
  };
  SR.prototype.start = function(){
    if (this._id) throw new DOMException('Ya está escuchando', 'InvalidStateError');
    var id = sig++; this._id = id; activos[id] = this;
    B.iniciar(id, String(this.lang || 'es-AR'), !!this.interimResults, !!this.continuous);
  };
  SR.prototype.stop = function(){ if (this._id) B.detener(this._id); };
  SR.prototype.abort = function(){ if (this._id) B.cancelar(this._id); };
  function lista(rs){
    var out = rs.map(function(x){ var r = [{ transcript: x.t, confidence: 0.9 }]; r.isFinal = !!x.f; r.item = function(i){ return r[i]; }; return r; });
    out.item = function(i){ return out[i]; };
    return out;
  }
  window.__mfVoz = { evento: function(id, tipo, d){
    var r = activos[id]; if (!r) return;
    if (tipo === 'result') r._emit('result', { results: lista(d.resultados), resultIndex: 0 });
    else if (tipo === 'error') r._emit('error', { error: d.error, message: d.error });
    else if (tipo === 'end') { delete activos[id]; r._id = 0; r._emit('end'); }
    else r._emit(tipo);
  } };
  try { Object.defineProperty(window, 'SpeechRecognition', { value: SR, writable: true, configurable: true }); } catch (e) { window.SpeechRecognition = SR; }
  try { Object.defineProperty(window, 'webkitSpeechRecognition', { value: SR, writable: true, configurable: true }); } catch (e) { window.webkitSpeechRecognition = SR; }
})();
""".trimIndent()
    }
}
