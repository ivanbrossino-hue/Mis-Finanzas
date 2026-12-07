package ar.misfinanzas.detector

import android.Manifest
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File

/**
 * La app completa: muestra la misma app web que se usa en iPhone (movil/) en una pantalla
 * nativa. Lo único propio de Android es lo que la web no puede hacer sola: widgets,
 * lectura de notificaciones de Mercado Pago, y el login con Google (que Google no deja
 * hacer dentro de un WebView y se resuelve en el navegador).
 */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var raiz: FrameLayout
    private var velo: FrameLayout? = null            // pantalla de apertura (logo) que cubre la web mientras carga
    private var pulso: ObjectAnimator? = null
    private var archivoCb: ValueCallback<Array<Uri>>? = null
    private var fotoArchivo: File? = null
    private var fotoUri: Uri? = null
    private var permisoWeb: PermissionRequest? = null
    private var selectorPendiente: WebChromeClient.FileChooserParams? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Avisos.crearCanal(this)

        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.app_bg))
        raiz = FrameLayout(this)
        raiz.addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        setContentView(raiz)
        mostrarVelo()

        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false          // la pantalla "sin conexión" va por android_asset, que no lo necesita
            allowContentAccess = false
            setSupportMultipleWindows(false)
            userAgentString = userAgentString + " MisFinanzasApk/2"
        }
        web.addJavascriptInterface(Puente(this), "MisFinanzasApk")
        web.webViewClient = Cliente()
        web.webChromeClient = Chrome()
        web.setDownloadListener { url, _, contentDisposition, mime, _ -> descargar(url, contentDisposition, mime) }

        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_AVISOS)
        }

        Fcm.registrar(this)
        AvisosPagosWorker.programar(this)   // avisos de pagos nuevos de Mercado Pago (cada 15 min)
        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        if (web.url == null) manejarIntent(intent, inicial = true)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        manejarIntent(intent, inicial = false)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        Widgets.pedirRefresco(this, false)   // abrir la app también refresca los widgets (con el límite de 3 min)
    }

    override fun onPause() {
        web.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        archivoCb?.onReceiveValue(null)
        archivoCb = null
        web.destroy()
        super.onDestroy()
    }

    // ---------- Animación de apertura ----------

    /** El logo aparece con un resorte suave y late mientras carga la web; cuando la web está lista, se disuelve. */
    private fun mostrarVelo() {
        val dp = resources.displayMetrics.density
        val v = FrameLayout(this)
        v.setBackgroundColor(getColor(R.color.app_bg))
        v.isClickable = true                      // no deja pasar toques a la web mientras tanto
        val logo = ImageView(this)
        logo.setImageResource(R.mipmap.ic_launcher)
        logo.scaleType = ImageView.ScaleType.FIT_CENTER
        val lado = (96 * dp).toInt()
        v.addView(logo, FrameLayout.LayoutParams(lado, lado, Gravity.CENTER))
        raiz.addView(v, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        velo = v

        logo.alpha = 0f
        logo.scaleX = 0.82f
        logo.scaleY = 0.82f
        logo.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(420)
            .setInterpolator(OvershootInterpolator(1.2f))
            .withEndAction {
                if (velo != null) {
                    pulso = ObjectAnimator.ofPropertyValuesHolder(
                        logo,
                        PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.07f),
                        PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.07f),
                    ).apply {
                        duration = 800
                        repeatCount = ObjectAnimator.INFINITE
                        repeatMode = ObjectAnimator.REVERSE
                        start()
                    }
                }
            }
            .start()
        v.postDelayed({ quitarVelo() }, 6000)    // por si la web demora: el velo nunca queda para siempre
    }

    /** La web "florece" (entra con un poco de escala y transparencia) mientras el logo crece y se desvanece. */
    private fun quitarVelo() {
        val v = velo ?: return
        velo = null
        pulso?.cancel()
        web.alpha = 0f
        web.scaleX = 0.97f
        web.scaleY = 0.97f
        web.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(420).setInterpolator(DecelerateInterpolator()).start()
        v.getChildAt(0)?.animate()?.scaleX(1.25f)?.scaleY(1.25f)?.alpha(0f)?.setDuration(320)?.start()
        v.animate().alpha(0f).setDuration(420).withEndAction { raiz.removeView(v) }.start()
    }

    // ---------- Qué abrir ----------

    private fun manejarIntent(i: Intent?, inicial: Boolean) {
        val data = i?.data
        if (data != null && data.scheme == "misfinanzas" && data.host == "auth") {
            volverDelLogin(data)
            return
        }
        val pendiente = i?.getStringExtra("pendiente")
        if (pendiente != null && Regex("[A-Za-z0-9-]{8,64}").matches(pendiente)) {
            web.loadUrl(Config.SITIO + "?pendiente=" + pendiente + if (i?.getBooleanExtra("nota", false) == true) "&nota=1" else "")
            return
        }
        val accion = i?.getStringExtra("accion")
        if (accion != null && accion in ACCIONES) {
            web.loadUrl(Config.SITIO + "?accion=" + accion)
        } else if (inicial) {
            cargarInicio()
        }
    }

    fun cargarInicio() {
        web.loadUrl(Config.SITIO)
    }

    /** Vuelta del login con Google (ver Puente.abrirLoginGoogle). Solo se acepta si la app lo había pedido hace poco. */
    private fun volverDelLogin(data: Uri) {
        if (!loginReciente(this)) {
            cargarInicio()
            return
        }
        val fragmento = data.encodedFragment.orEmpty()
        if (fragmento.contains("access_token") && Regex("^[A-Za-z0-9._~%=&+-]+$").matches(fragmento)) {
            web.loadUrl(Config.SITIO + "?auth=1#" + fragmento)
        } else {
            cargarInicio()   // el usuario canceló o Google devolvió un error: se vuelve a la pantalla de ingreso
        }
    }

    // ---------- Botón atrás ----------

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Primero se deja que la web cierre lo que tenga abierto (ventanas, lector de QR, asistente)
        web.evaluateJavascript("(function(){try{return !!(window.mfAtras&&window.mfAtras())}catch(e){return false}})()") { r ->
            if (r != "true") moveTaskToBack(true)
        }
    }

    // ---------- Navegación ----------

    private inner class Cliente : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
            val u = req.url
            if (u.scheme == "misfinanzas") {
                if (u.host == "auth") volverDelLogin(u)
                return true
            }
            if (esPropia(u)) return false
            abrirAfuera(u)
            return true
        }

        override fun onPageFinished(view: WebView, url: String?) {
            quitarVelo()   // la primera página lista (o la de "sin conexión") descubre la app
        }

        override fun onReceivedError(view: WebView, req: WebResourceRequest, error: WebResourceError) {
            // Solo importa si falló la página principal (un recurso suelto que falla no tira abajo la app)
            if (req.isForMainFrame && req.url.scheme == "https") {
                view.loadUrl("file:///android_asset/sin_conexion.html")
            }
        }
    }

    private fun esPropia(u: Uri): Boolean =
        (u.scheme == "https" && u.host == Uri.parse(Config.SITIO).host) ||
            (u.scheme == "file" && u.path.orEmpty().startsWith("/android_asset/")) ||
            u.scheme in setOf("blob", "data", "about")

    private fun abrirAfuera(u: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, u))
        } catch (e: ActivityNotFoundException) {
            // sin app para abrirlo: no se hace nada
        }
    }

    // ---------- Descargas (copias de seguridad que genera la web) ----------

    private fun descargar(url: String, contentDisposition: String?, mime: String?) {
        if (url.startsWith("blob:")) {
            val nombre = URLUtil.guessFileName(url, contentDisposition, mime)
            val js = "(async()=>{try{const r=await fetch(" + JSONObject.quote(url) + ");const b=await r.blob();" +
                "const f=new FileReader();f.onloadend=()=>MisFinanzasApk.guardarArchivo(" + JSONObject.quote(nombre) +
                "," + JSONObject.quote(mime ?: "") + "||b.type,String(f.result).split(',')[1]);f.readAsDataURL(b);}catch(e){}})()"
            web.evaluateJavascript(js, null)
        } else if (url.startsWith("https://")) {
            abrirAfuera(Uri.parse(url))
        }
    }

    // ---------- Cámara y archivos (lector de QR, fotos de tickets, importar copias) ----------

    private inner class Chrome : WebChromeClient() {
        override fun onPermissionRequest(req: PermissionRequest) {
            runOnUiThread {
                val esMiWeb = req.origin.host == Uri.parse(Config.SITIO).host
                val cam = PermissionRequest.RESOURCE_VIDEO_CAPTURE
                if (!esMiWeb || !req.resources.contains(cam)) {
                    req.deny()   // el micrófono no se concede: el dictado de la web no funciona en WebView
                    return@runOnUiThread
                }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    req.grant(arrayOf(cam))
                } else {
                    permisoWeb?.deny()
                    permisoWeb = req
                    requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAMARA_WEB)
                }
            }
        }

        override fun onShowFileChooser(
            view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams,
        ): Boolean {
            archivoCb?.onReceiveValue(null)
            archivoCb = callback
            val pideFotos = params.acceptTypes.any { it.startsWith("image") }
            if (pideFotos && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                // Con el permiso de cámara declarado, abrir la cámara sin tenerlo concedido falla: se pide antes
                selectorPendiente = params
                requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAMARA_SELECTOR)
            } else {
                lanzarSelector(params)
            }
            return true
        }
    }

    private fun lanzarSelector(params: WebChromeClient.FileChooserParams) {
        val seleccion = try {
            params.createIntent()
        } catch (e: Exception) {
            Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        }
        val extras = mutableListOf<Intent>()
        val pideFotos = params.acceptTypes.any { it.startsWith("image") }
        if (pideFotos && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            try {
                val dir = File(cacheDir, "fotos").apply { mkdirs() }
                val archivo = File.createTempFile("ticket", ".jpg", dir)
                val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", archivo)
                fotoArchivo = archivo
                fotoUri = uri
                extras.add(
                    Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(MediaStore.EXTRA_OUTPUT, uri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                )
            } catch (e: Exception) {
                fotoArchivo = null
                fotoUri = null
            }
        }
        val elegir = Intent.createChooser(seleccion, "Elegir archivo")
        if (extras.isNotEmpty()) elegir.putExtra(Intent.EXTRA_INITIAL_INTENTS, extras.toTypedArray())
        try {
            @Suppress("DEPRECATION")
            startActivityForResult(elegir, REQ_ARCHIVO)
        } catch (e: Exception) {
            archivoCb?.onReceiveValue(null)
            archivoCb = null
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_ARCHIVO) return
        val cb = archivoCb ?: return
        archivoCb = null
        var resultado: Array<Uri>? = WebChromeClient.FileChooserParams.parseResult(resultCode, data)
        val foto = fotoArchivo
        val uriFoto = fotoUri
        if (resultado == null && resultCode == Activity.RESULT_OK && foto != null && uriFoto != null && foto.length() > 0) {
            resultado = arrayOf(uriFoto)   // la respuesta de la cámara viene sin datos: la foto quedó en el archivo pedido
        }
        fotoArchivo = null
        fotoUri = null
        cb.onReceiveValue(resultado)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        val concedido = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
        when (requestCode) {
            REQ_CAMARA_WEB -> {
                val p = permisoWeb ?: return
                permisoWeb = null
                if (concedido) p.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) else p.deny()
            }
            REQ_CAMARA_SELECTOR -> {
                val p = selectorPendiente ?: return
                selectorPendiente = null
                lanzarSelector(p)   // con o sin cámara: si la negó, igual puede elegir una foto de la galería
            }
        }
    }

    companion object {
        private const val REQ_AVISOS = 10
        private const val REQ_CAMARA_WEB = 11
        private const val REQ_CAMARA_SELECTOR = 12
        private const val REQ_ARCHIVO = 20
        private val ACCIONES = setOf("gasto", "ingreso", "qr", "chat")

        private const val LOGIN_VIGENCIA_MS = 10 * 60_000L

        fun anotarInicioLogin(ctx: Context) {
            ctx.getSharedPreferences("cfg", Context.MODE_PRIVATE).edit()
                .putLong("login_t", System.currentTimeMillis()).apply()
        }

        private fun loginReciente(ctx: Context): Boolean {
            val t = ctx.getSharedPreferences("cfg", Context.MODE_PRIVATE).getLong("login_t", 0L)
            return System.currentTimeMillis() - t in 0..LOGIN_VIGENCIA_MS
        }
    }
}
