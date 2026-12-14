package ar.misfinanzas.detector

import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.widget.Toast
import androidx.browser.customtabs.CustomTabsIntent
import java.io.File

/**
 * Lo que la app web (movil/app.js) puede pedirle al celular. Se ve en la web como
 * `window.MisFinanzasApk`. Es una lista corta a propósito: solo abre pantallas propias,
 * guarda el código de acceso del detector y baja archivos. La app solo carga la web propia
 * (cualquier otro sitio se abre afuera), así que nada ajeno puede usar este puente.
 */
class Puente(private val act: MainActivity) {

    /** El login con Google no funciona dentro de un WebView: se hace en el navegador y vuelve por misfinanzas://auth. */
    @JavascriptInterface
    fun abrirLoginGoogle(url: String) {
        val u = try { Uri.parse(url) } catch (e: Exception) { return }
        val host = u.host.orEmpty()
        if (u.scheme != "https" || !(host.endsWith(".supabase.co") || host == "accounts.google.com")) return
        // Se anota cuándo arrancó el login: la vuelta solo se acepta durante los 10 minutos siguientes
        MainActivity.anotarInicioLogin(act)
        act.runOnUiThread {
            try {
                CustomTabsIntent.Builder().build().launchUrl(act, u)
            } catch (e: Exception) {
                try { act.startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (e2: Exception) {
                    Toast.makeText(act, "No encontré un navegador para iniciar sesión", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    /** Guarda el código de acceso del detector (y desde ahí también lo usan los widgets). */
    @JavascriptInterface
    fun guardarDetector(token: String, url: String): Boolean {
        if (!Regex("^mfa_[A-Za-z0-9_-]{20,80}$").matches(token)) return false
        if (!Regex("^https://[a-z0-9-]+\\.supabase\\.co/functions/v1/gasto-rapido$").matches(url.trim().trimEnd('/'))) return false
        Config.guardarConexion(act, token, url)
        Resumen.limpiarError(act)
        Widgets.pedirRefresco(act, true)
        return true
    }

    @JavascriptInterface
    fun abrirDetector() {
        act.runOnUiThread { act.startActivity(Intent(act, DetectorActivity::class.java)) }
    }

    /** La app web avisa que se guardó algo: se actualizan los widgets (respetando el cupo de consultas). */
    @JavascriptInterface
    fun refrescarWidgets() {
        Widgets.pedirRefresco(act, true)
    }

    /** Alto de la barra de estado y de la de gestos (la app se dibuja detrás de ellas), para que la web deje el margen justo. */
    @JavascriptInterface
    fun insets(): String = act.insetsJson()

    /** La web avisa su tema: los íconos de la barra de estado se ponen oscuros o claros y la carga usa ese tema. */
    @JavascriptInterface
    fun tema(t: String) {
        if (t != "claro" && t != "oscuro") return
        act.runOnUiThread { act.aplicarTema(t) }
    }

    /** La web ya se dibujó: se saca la pantalla de carga sin esperar fotos ni tipografías. */
    @JavascriptInterface
    fun listo() {
        act.runOnUiThread { act.webLista() }
    }

    @JavascriptInterface
    fun reintentar() {
        act.runOnUiThread { act.cargarInicio() }
    }

    /** Guarda en Descargas un archivo que la web generó (por ejemplo la copia de seguridad). */
    @JavascriptInterface
    fun guardarArchivo(nombre: String, mime: String, base64: String) {
        if (base64.length > 28_000_000) {
            aviso("El archivo es demasiado grande")
            return
        }
        Thread {
            try {
                val bytes = Base64.decode(base64, Base64.DEFAULT)
                val limpio = nombre.replace(Regex("[^A-Za-z0-9._ -]"), "_").take(80).ifBlank { "archivo" }
                if (Build.VERSION.SDK_INT >= 29) {
                    val valores = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, limpio)
                        put(MediaStore.Downloads.MIME_TYPE, mime.ifBlank { "application/octet-stream" })
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri = act.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores)
                        ?: throw IllegalStateException("sin destino")
                    act.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                } else {
                    val dir = act.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: throw IllegalStateException("sin carpeta")
                    File(dir, limpio).writeBytes(bytes)
                }
                aviso("Guardado en Descargas: $limpio")
            } catch (e: Exception) {
                aviso("No se pudo guardar el archivo")
            }
        }.start()
    }

    private fun aviso(texto: String) {
        act.runOnUiThread { Toast.makeText(act, texto, Toast.LENGTH_LONG).show() }
    }
}
