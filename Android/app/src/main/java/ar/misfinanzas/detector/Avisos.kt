package ar.misfinanzas.detector

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/** Avisos propios de la app (nunca se leen: el listener solo mira Mercado Pago). */
object Avisos {
    const val CANAL = "resultados"
    const val ACCION_DESHACER = "ar.misfinanzas.detector.DESHACER"
    private const val ID_ERROR = 1

    fun crearCanal(ctx: Context) {
        val canal = NotificationChannel(CANAL, "Pagos detectados", NotificationManager.IMPORTANCE_DEFAULT)
        canal.description = "Avisos cuando se registra o queda pendiente un pago de Mercado Pago"
        ctx.getSystemService(NotificationManager::class.java).createNotificationChannel(canal)
    }

    private fun constructor(ctx: Context, titulo: String, texto: String): NotificationCompat.Builder {
        val abrir = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, DetectorActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_notif)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
            .setContentIntent(abrir)
            .setAutoCancel(true)
    }

    private fun publicar(ctx: Context, id: Int, n: android.app.Notification) {
        val nm = NotificationManagerCompat.from(ctx)
        if (!nm.areNotificationsEnabled()) return
        try {
            nm.notify(id, n)
        } catch (e: SecurityException) {
            // sin permiso de avisos (Android 13+): la app sigue funcionando, solo no avisa
        }
    }

    /** "Pago registrado" con botón Deshacer (el servidor deja deshacer durante 10 minutos). */
    fun registrado(ctx: Context, resumen: String, registroId: String, entradaId: String) {
        val intent = Intent(ctx, AccionReceiver::class.java)
            .setAction(ACCION_DESHACER)
            .putExtra("registroId", registroId)
            .putExtra("entradaId", entradaId)
        val pi = PendingIntent.getBroadcast(
            ctx, entradaId.hashCode(), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n = constructor(ctx, "Pago registrado", resumen)
            .addAction(0, "Deshacer", pi)
            .setTimeoutAfter(10 * 60 * 1000L)
            .build()
        publicar(ctx, entradaId.hashCode(), n)
    }

    fun pendiente(ctx: Context, resumen: String, entradaId: String) {
        publicar(ctx, entradaId.hashCode(), constructor(ctx, "Pago para confirmar", "$resumen. Elegí la categoría en la app (Pendientes).").build())
    }

    /** Aviso de un pago nuevo de Mercado Pago: al tocarlo abre la app en ese pago (categoría o nota). */
    fun pagoNuevo(ctx: Context, id: String, titulo: String, texto: String, nota: Boolean) {
        val abrir = PendingIntent.getActivity(
            ctx, id.hashCode(),
            Intent(ctx, MainActivity::class.java).putExtra("pendiente", id).putExtra("nota", nota)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n = constructor(ctx, titulo, texto).setContentIntent(abrir).build()
        publicar(ctx, id.hashCode(), n)
    }

    fun error(ctx: Context, mensaje: String) {
        publicar(ctx, ID_ERROR, constructor(ctx, "Detector de pagos", mensaje).build())
    }
}
