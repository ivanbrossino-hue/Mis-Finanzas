package ar.misfinanzas.detector

import android.app.Notification
import android.content.ComponentName
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.UUID

/**
 * Lee las notificaciones de Mercado Pago (y SOLO de esa app: cualquier otra se descarta
 * en la primera línea, sin leerla ni guardarla) y las manda a procesar.
 */
class MpNotificationListener : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null || sbn.packageName != Config.PAQUETE_MP) return
        val n = sbn.notification ?: return
        if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return   // el resumen de un grupo repite el contenido
        val extras = n.extras ?: return

        val titulo = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val cuerpo = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString().orEmpty()
        val texto = listOf(titulo, cuerpo).filter { it.isNotBlank() }.joinToString("\n").trim().take(1500)
        if (texto.isEmpty()) return

        val ctx = applicationContext
        val corto = texto.take(300)
        if (Registro.reciente(ctx, corto, 60_000)) return   // el sistema a veces avisa dos veces lo mismo

        val id = UUID.randomUUID().toString()
        val ahora = System.currentTimeMillis()
        if (texto.none { it.isDigit() }) {
            // Sin ningún número no puede ser un pago: no se gasta una llamada a la IA
            Registro.agregar(ctx, Registro.Entrada(id, ahora, corto, "ignorado", "Sin números: no se envió"))
            return
        }
        Registro.agregar(ctx, Registro.Entrada(id, ahora, corto, "enviando", "Enviando…"))
        EnviarWorker.encolar(ctx, id, texto)
    }

    override fun onListenerDisconnected() {
        // Algunos celulares (Xiaomi, Samsung) sueltan el servicio para ahorrar batería:
        // se le pide al sistema que lo vuelva a enlazar.
        requestRebind(ComponentName(this, MpNotificationListener::class.java))
    }
}
