package ar.misfinanzas.detector

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject

/** Avisos instantáneos por Firebase Cloud Messaging. Si falta app/google-services.json, todo esto queda inactivo sin romper nada. */
object Fcm {
    private fun disponible(ctx: Context): Boolean =
        try { FirebaseApp.getApps(ctx).isNotEmpty() || FirebaseApp.initializeApp(ctx) != null } catch (e: Throwable) { false }

    /** Pide el token de este celular y se lo manda al servidor (POST /fcm). Se llama al abrir la app. */
    fun registrar(ctx: Context) {
        if (Config.token(ctx).isEmpty() || !disponible(ctx)) return
        try {
            FirebaseMessaging.getInstance().token.addOnSuccessListener { t -> Thread { enviar(ctx.applicationContext, t) }.start() }
        } catch (e: Throwable) { /* sin Firebase: queda la consulta cada 15 min */ }
    }

    fun enviar(ctx: Context, token: String) {
        if (Config.token(ctx).isEmpty() || token.isBlank()) return
        val prefs = ctx.getSharedPreferences("fcm", Context.MODE_PRIVATE)
        if (prefs.getString("enviado", "") == token) return           // ya registrado: no repetir en cada apertura
        val r = Api.llamar(ctx, "POST", "/fcm", JSONObject().put("token", token))
        if (r.codigo in 200..299) prefs.edit().putString("enviado", token).apply()
    }
}

class MisFirebaseService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        Thread { Fcm.enviar(applicationContext, token) }.start()
    }

    override fun onMessageReceived(m: RemoteMessage) {
        val d = m.data
        val id = d["id"] ?: return
        // Si el aviso ya salió (por esta vía o por la consulta de 15 min) no se repite
        if (!AvisosPagosWorker.marcarVisto(applicationContext, id)) return
        Avisos.pagoNuevo(applicationContext, id, d["titulo"] ?: "Pago nuevo", d["cuerpo"] ?: "", nota = d["nota"] == "1")
    }
}
