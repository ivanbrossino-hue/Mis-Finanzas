package ar.misfinanzas.detector

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioGroup
import android.widget.TextView
import android.widget.Toast
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.text.DateFormat
import java.util.Date
import java.util.UUID

/** Pantalla única: permisos, conexión con el servicio, modo de registro y registro de lo leído. */
class DetectorActivity : Activity() {

    private lateinit var tvAcceso: TextView
    private lateinit var etToken: EditText
    private lateinit var etUrl: EditText
    private lateinit var tvConexion: TextView
    private lateinit var rgModo: RadioGroup
    private lateinit var tvVacio: TextView
    private lateinit var listaRegistro: LinearLayout

    private val handler = Handler(Looper.getMainLooper())
    private val refresco = object : Runnable {
        override fun run() {
            refrescarRegistro()
            handler.postDelayed(this, 3000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_detector)
        Avisos.crearCanal(this)

        tvAcceso = findViewById(R.id.tvAcceso)
        etToken = findViewById(R.id.etToken)
        etUrl = findViewById(R.id.etUrl)
        tvConexion = findViewById(R.id.tvConexion)
        rgModo = findViewById(R.id.rgModo)
        tvVacio = findViewById(R.id.tvVacio)
        listaRegistro = findViewById(R.id.listaRegistro)

        etToken.setText(Config.token(this))
        etUrl.setText(Config.url(this))

        findViewById<Button>(R.id.btnAcceso).setOnClickListener {
            abrir(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
        findViewById<Button>(R.id.btnGuardar).setOnClickListener { guardarYProbar() }

        rgModo.check(
            when (Config.modo(this)) {
                Config.MODO_TODO -> R.id.rbTodo
                Config.MODO_PROPUESTAS -> R.id.rbPropuestas
                else -> R.id.rbHibrido
            }
        )
        rgModo.setOnCheckedChangeListener { _, id ->
            Config.guardarModo(
                this,
                when (id) {
                    R.id.rbTodo -> Config.MODO_TODO
                    R.id.rbPropuestas -> Config.MODO_PROPUESTAS
                    else -> Config.MODO_HIBRIDO
                }
            )
        }

        findViewById<Button>(R.id.btnAvisos).setOnClickListener {
            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            } else {
                Toast.makeText(this, "Los avisos ya están permitidos", Toast.LENGTH_SHORT).show()
            }
        }
        findViewById<Button>(R.id.btnBateria).setOnClickListener {
            abrir(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }

        findViewById<Button>(R.id.btnPrueba).setOnClickListener { enviarPrueba() }

        findViewById<Button>(R.id.btnCopiar).setOnClickListener {
            val texto = Registro.todas(this).joinToString("\n\n") {
                DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(it.t)) +
                    " [" + it.estado + "] " + it.detalle + "\n" + it.texto
            }
            getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("registro", texto))
            Toast.makeText(this, "Registro copiado", Toast.LENGTH_SHORT).show()
        }
        findViewById<Button>(R.id.btnLimpiar).setOnClickListener {
            Registro.limpiar(this)
            refrescarRegistro()
        }
    }

    override fun onResume() {
        super.onResume()
        refrescarAcceso()
        handler.post(refresco)
    }

    override fun onPause() {
        super.onPause()
        handler.removeCallbacks(refresco)
    }

    private fun abrir(intent: Intent) {
        try {
            startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, "Este celular no tiene esa pantalla de ajustes", Toast.LENGTH_LONG).show()
        }
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun refrescarAcceso() {
        val activo = NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)
        if (activo) {
            tvAcceso.text = "✔ Activado: la app está leyendo las notificaciones de Mercado Pago."
            tvAcceso.setTextColor(getColor(R.color.ok))
        } else {
            tvAcceso.text = "✘ Desactivado: sin este acceso no puede detectar ningún pago."
            tvAcceso.setTextColor(getColor(R.color.error))
        }
    }

    private fun estadoConexion(texto: String, ok: Boolean?) {
        tvConexion.text = texto
        tvConexion.setTextColor(
            getColor(
                when (ok) {
                    true -> R.color.ok
                    false -> R.color.error
                    null -> R.color.texto_suave
                }
            )
        )
    }

    private fun guardarYProbar() {
        val token = etToken.text.toString().trim()
        val url = etUrl.text.toString().trim().trimEnd('/')
        if (!token.startsWith("mfa_")) {
            estadoConexion("Pegá el código completo: tiene que empezar con mfa_", false)
            return
        }
        if (!url.startsWith("https://")) {
            estadoConexion("La dirección tiene que empezar con https://", false)
            return
        }
        Config.guardarConexion(this, token, url)
        estadoConexion("Probando…", null)
        val ctx = applicationContext
        Thread {
            val config = Api.llamar(ctx, "GET", "/config", null)
            var mensaje: String
            var ok = false
            if (config.codigo == -1) {
                mensaje = "No se pudo conectar: " + (config.error ?: "sin internet")
            } else if (config.codigo !in 200..299) {
                mensaje = config.json?.str("mensaje") ?: "Error ${config.codigo}"
            } else {
                // ¿Es un código de tipo Android? Ignorar una propuesta que no existe no tiene
                // ningún efecto: 404 = es Android; 403 = es de otro tipo (iPhone).
                val alcance = Api.llamar(ctx, "POST", "/propuesta/00000000-0000-0000-0000-000000000000/ignorar", JSONObject())
                when (alcance.codigo) {
                    404 -> { ok = true; mensaje = "✔ Conectado (código de tipo Android)." }
                    403 -> mensaje = "El código funciona pero no es de tipo Android. Generá uno nuevo en la app: Conectar un celular → Android."
                    else -> mensaje = alcance.json?.str("mensaje") ?: "Respuesta inesperada (${alcance.codigo})"
                }
            }
            runOnUiThread { estadoConexion(mensaje, ok) }
        }.start()
    }

    private fun enviarPrueba() {
        if (Config.token(this).isEmpty()) {
            Toast.makeText(this, "Primero guardá el código de acceso (paso 2)", Toast.LENGTH_LONG).show()
            return
        }
        val id = UUID.randomUUID().toString()
        val texto = "Pagaste \$ 1 a Prueba Mis Finanzas"
        Registro.agregar(this, Registro.Entrada(id, System.currentTimeMillis(), texto, "enviando", "Prueba: enviando…"))
        EnviarWorker.encolar(this, id, texto, soloPropuesta = true)
        refrescarRegistro()
    }

    private fun icono(estado: String) = when (estado) {
        "registrado" -> "✔"
        "pendiente" -> "⏳"
        "error" -> "✘"
        "ignorado" -> "–"
        "duplicado" -> "＝"
        "deshecho" -> "↩"
        else -> "…"
    }

    private fun colorDe(estado: String) = getColor(
        when (estado) {
            "registrado" -> R.color.ok
            "pendiente" -> R.color.alerta
            "error" -> R.color.error
            else -> R.color.texto_suave
        }
    )

    private fun refrescarRegistro() {
        val items = Registro.todas(this)
        listaRegistro.removeAllViews()
        tvVacio.visibility = if (items.isEmpty()) View.VISIBLE else View.GONE
        val formato = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT)
        val ahora = System.currentTimeMillis()
        for (e in items) {
            val caja = LinearLayout(this)
            caja.orientation = LinearLayout.VERTICAL
            caja.setPadding(0, dp(10), 0, dp(10))

            val cabecera = TextView(this)
            cabecera.text = icono(e.estado) + " " + formato.format(Date(e.t)) + " · " + e.detalle
            cabecera.textSize = 13f
            cabecera.setTextColor(colorDe(e.estado))
            cabecera.setTypeface(cabecera.typeface, Typeface.BOLD)
            caja.addView(cabecera)

            val crudo = TextView(this)
            crudo.text = e.texto.replace("\n", " ⏎ ")
            crudo.textSize = 12f
            crudo.setTextColor(getColor(R.color.texto_suave))
            caja.addView(crudo)

            val registroId = e.registroId
            if (e.estado == "registrado" && registroId != null && ahora - e.t < 10 * 60 * 1000L) {
                val deshacer = Button(this)
                deshacer.text = "Deshacer"
                deshacer.isAllCaps = false
                deshacer.setOnClickListener {
                    DeshacerWorker.encolar(applicationContext, registroId, e.id)
                    Toast.makeText(this, "Deshaciendo…", Toast.LENGTH_SHORT).show()
                    deshacer.isEnabled = false
                }
                caja.addView(deshacer)
            }
            listaRegistro.addView(caja)
        }
    }
}
