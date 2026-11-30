package ar.misfinanzas.detector

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationManagerCompat

/** Botón "Deshacer" del aviso "Pago registrado". */
class AccionReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action != Avisos.ACCION_DESHACER) return
        val registroId = intent.getStringExtra("registroId") ?: return
        val entradaId = intent.getStringExtra("entradaId") ?: return
        DeshacerWorker.encolar(ctx.applicationContext, registroId, entradaId)
        NotificationManagerCompat.from(ctx).cancel(entradaId.hashCode())
    }
}
