package ar.misfinanzas.detector

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.provider.MediaStore
import android.view.ViewGroup
import android.view.WindowManager
import android.view.animation.DecelerateInterpolator
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.core.content.FileProvider
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.File
import java.util.Locale

/**
 * La app completa: muestra la misma app web que se usa en iPhone (movil/) en una pantalla
 * nativa. Lo único propio de Android es lo que la web no puede hacer sola: widgets,
 * lectura de notificaciones de Mercado Pago, y el login con Google (que Google no deja
 * hacer dentro de un WebView y se resuelve en el navegador).
 */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var raiz: FrameLayout
    private var velo: VeloCarga? = null              // pantalla de carga (logo, anillo) que cubre la web mientras abre
    private var veloDesde = 0L
    private var veloMinimoMs = 0L
    // Alto de la barra de estado y de la barra de gestos, en píxeles CSS: la web los usa como margen seguro
    @Volatile private var insetArriba = 0f
    @Volatile private var insetAbajo = 0f
    private var archivoCb: ValueCallback<Array<Uri>>? = null
    private var fotoArchivo: File? = null
    private var fotoUri: Uri? = null
    private var permisoWeb: PermissionRequest? = null
    private lateinit var voz: Voz                      // dictado por voz del asistente (reconocimiento de Android)
    private var shimTardio = false                     // WebView viejo sin scripts al inicio: el reemplazo de voz se inyecta al arrancar la página
    private var selectorPendiente: WebChromeClient.FileChooserParams? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Avisos.crearCanal(this)
        pantallaCompleta()

        raiz = FrameLayout(this)
        voz = Voz(this) { web }
        crearWeb()
        setContentView(raiz)
        escucharBarras()
        // Si Android había cerrado la app en segundo plano, la carga se saca apenas la web esté lista
        mostrarVelo(if (savedInstanceState != null) 250L else 750L)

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
        voz.alPausar()
        web.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        archivoCb?.onReceiveValue(null)
        archivoCb = null
        voz.alDestruir()
        web.destroy()
        super.onDestroy()
    }

    // ---------- La web ----------

    private fun crearWeb() {
        web = WebView(this)
        web.setBackgroundColor(colorFondo(temaGuardado()))
        raiz.addView(web, 0, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false          // la pantalla "sin conexión" va por android_asset, que no lo necesita
            allowContentAccess = false
            setSupportMultipleWindows(false)
            userAgentString = userAgentString + " MisFinanzasApk/3"
        }
        // Que Android no cierre la parte que dibuja la web apenas la app pasa a segundo plano: así al volver
        // está todo como lo dejaste, sin recargar.
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        web.addJavascriptInterface(Puente(this), "MisFinanzasApk")
        web.addJavascriptInterface(voz, "MisFinanzasVoz")
        // El dictado del navegador no anda en un WebView: antes que la web, se cambia por el de Android (ver Voz.kt)
        val origen = "https://" + Uri.parse(Config.SITIO).host
        shimTardio = !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
        if (!shimTardio) {
            try { WebViewCompat.addDocumentStartJavaScript(web, Voz.SHIM, setOf(origen)) } catch (e: Exception) { shimTardio = true }
        }
        web.webViewClient = Cliente()
        web.webChromeClient = Chrome()
        web.setDownloadListener { url, _, contentDisposition, mime, _ -> descargar(url, contentDisposition, mime) }
    }

    /** Si Android igual cerró la parte que dibuja la web, se arma una nueva en vez de cerrar la app con error. */
    private fun recrearWeb() {
        val vieja = web
        raiz.removeView(vieja)
        vieja.destroy()
        crearWeb()
        mostrarVelo(250L)
        cargarInicio()
    }

    // ---------- Pantalla completa: la app se dibuja detrás de la barra de estado (sin franja arriba) ----------

    private fun pantallaCompleta() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        @Suppress("DEPRECATION")
        window.statusBarColor = Color.TRANSPARENT
        @Suppress("DEPRECATION")
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= 29) {
            window.isStatusBarContrastEnforced = false
            window.isNavigationBarContrastEnforced = false
        }
        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        iconosBarras(temaGuardado())
    }

    /** Mide las barras del sistema y el teclado: las barras se pasan a la web, el teclado achica la web. */
    private fun escucharBarras() {
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { v, ins ->
            val barras = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val teclado = ins.getInsets(WindowInsetsCompat.Type.ime()).bottom
            val dens = resources.displayMetrics.density
            v.setPadding(0, 0, 0, teclado)
            insetArriba = barras.top / dens
            insetAbajo = if (teclado > 0) 0f else barras.bottom / dens
            enviarInsets()
            WindowInsetsCompat.Builder(ins).setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE).build()
        }
        ViewCompat.requestApplyInsets(raiz)
    }

    fun insetsJson(): String = String.format(Locale.US, "{\"top\":%.1f,\"bottom\":%.1f}", insetArriba, insetAbajo)

    private fun enviarInsets() {
        if (!::web.isInitialized) return
        val js = String.format(
            Locale.US,
            "(function(){var h=document.documentElement;if(!h)return;h.style.setProperty('--apk-top','%.1fpx');h.style.setProperty('--apk-bottom','%.1fpx');})()",
            insetArriba, insetAbajo,
        )
        web.evaluateJavascript(js, null)
    }

    // ---------- Tema (claro / oscuro) ----------

    private fun prefs() = getSharedPreferences("cfg", Context.MODE_PRIVATE)

    /** El tema que usó la web la última vez; si nunca avisó, el del sistema (igual que la web). */
    private fun temaGuardado(): String {
        val t = prefs().getString("tema", null)
        if (t == "claro" || t == "oscuro") return t
        val noche = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        return if (noche) "oscuro" else "claro"
    }

    private fun colorFondo(tema: String): Int = if (tema == "claro") 0xFFEAF1F6.toInt() else getColor(R.color.app_bg)

    /** Íconos de la barra de estado oscuros sobre el tema claro y blancos sobre el oscuro. */
    private fun iconosBarras(tema: String) {
        val c = WindowInsetsControllerCompat(window, window.decorView)
        c.isAppearanceLightStatusBars = tema == "claro"
        c.isAppearanceLightNavigationBars = tema == "claro"
    }

    /** La web avisa qué tema muestra (Puente.tema). */
    fun aplicarTema(tema: String) {
        if (tema != "claro" && tema != "oscuro") return
        prefs().edit().putString("tema", tema).apply()
        iconosBarras(tema)
        if (::web.isInitialized) web.setBackgroundColor(colorFondo(tema))
    }

    // ---------- Pantalla de carga ----------

    /** Muestra la pantalla de carga; se saca cuando la web avisa que está lista, después de [minimoMs]. */
    private fun mostrarVelo(minimoMs: Long) {
        velo?.let { raiz.removeView(it) }
        val v = VeloCarga(this, temaGuardado() == "claro")
        raiz.addView(v, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        velo = v
        veloDesde = SystemClock.uptimeMillis()
        veloMinimoMs = minimoMs
        v.postDelayed({ if (velo === v) quitarVelo() }, 8000)    // por si la web demora: nunca queda para siempre
    }

    /** La web avisó que ya se dibujó (Puente.listo) o terminó de cargar. */
    fun webLista() {
        quitarVelo()
    }

    /** La web entra con un fundido suave mientras la pantalla de carga se disuelve. */
    private fun quitarVelo() {
        val v = velo ?: return
        val falta = veloMinimoMs - (SystemClock.uptimeMillis() - veloDesde)
        if (falta > 0) {
            v.postDelayed({ if (velo === v) quitarVelo() }, falta)
            return
        }
        velo = null
        web.alpha = 0f
        web.scaleX = 0.98f
        web.scaleY = 0.98f
        web.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(420).setInterpolator(DecelerateInterpolator()).start()
        v.salir { raiz.removeView(v) }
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

        override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
            if (shimTardio && url != null && esPropia(Uri.parse(url)) && url.startsWith("https://")) {
                view.evaluateJavascript(Voz.SHIM, null)
            }
        }

        override fun onPageCommitVisible(view: WebView, url: String?) {
            enviarInsets()
        }

        override fun onPageFinished(view: WebView, url: String?) {
            enviarInsets()
            quitarVelo()   // por si la web no avisó antes (o es la pantalla de "sin conexión")
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            if (view === web) recrearWeb()
            return true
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
                val pedidos = req.resources.filter { it == RECURSO_CAM || it == RECURSO_MIC }
                if (!esMiWeb || pedidos.isEmpty()) {
                    req.deny()
                    return@runOnUiThread
                }
                val faltan = pedidos.map { permisoDe(it) }.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
                if (faltan.isEmpty()) {
                    req.grant(pedidos.toTypedArray())
                } else {
                    permisoWeb?.deny()
                    permisoWeb = req
                    requestPermissions(faltan.toTypedArray(), REQ_PERMISOS_WEB)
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
            REQ_PERMISOS_WEB -> {
                val p = permisoWeb ?: return
                permisoWeb = null
                val ok = p.resources.filter {
                    (it == RECURSO_CAM || it == RECURSO_MIC) && checkSelfPermission(permisoDe(it)) == PackageManager.PERMISSION_GRANTED
                }
                if (ok.isNotEmpty()) p.grant(ok.toTypedArray()) else p.deny()
            }
            REQ_MICROFONO -> voz.permisoRespondido(concedido)
            REQ_CAMARA_SELECTOR -> {
                val p = selectorPendiente ?: return
                selectorPendiente = null
                lanzarSelector(p)   // con o sin cámara: si la negó, igual puede elegir una foto de la galería
            }
        }
    }

    /** Lo pide Voz la primera vez que se le habla al asistente (cartel normal de Android). */
    fun pedirPermisoMicrofono() {
        requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MICROFONO)
    }

    private fun permisoDe(recurso: String): String =
        if (recurso == RECURSO_MIC) Manifest.permission.RECORD_AUDIO else Manifest.permission.CAMERA

    companion object {
        private const val RECURSO_CAM = PermissionRequest.RESOURCE_VIDEO_CAPTURE
        private const val RECURSO_MIC = PermissionRequest.RESOURCE_AUDIO_CAPTURE
        private const val REQ_AVISOS = 10
        private const val REQ_PERMISOS_WEB = 11
        private const val REQ_MICROFONO = 13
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
