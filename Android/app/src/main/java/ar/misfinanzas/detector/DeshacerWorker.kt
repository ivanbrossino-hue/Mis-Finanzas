package ar.misfinanzas.detector

import android.content.Context
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import org.json.JSONObject

/** Deshace un registro hecho por esta app (el servidor lo permite durante 10 minutos). */
class DeshacerWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {

    override fun doWork(): Result {
        val ctx = applicationContext
        val registroId = inputData.getString("registroId") ?: return Result.failure()
        val entradaId = inputData.getString("entradaId") ?: return Result.failure()

        val r = Api.llamar(ctx, "POST", "/deshacer", JSONObject().put("id", registroId))
        if (r.codigo == -1 || r.codigo == 429 || r.codigo >= 500) {
            if (runAttemptCount < 4) return Result.retry()
            Registro.actualizar(ctx, entradaId) { it.detalle = it.detalle + " · no se pudo deshacer (sin conexión)" }
            return Result.failure()
        }
        if (r.codigo in 200..299) {
            Registro.actualizar(ctx, entradaId) {
                it.estado = "deshecho"
                it.detalle = "Deshecho. El pago volvió a quedar pendiente en la app (si no lo querés, ignoralo ahí)."
                it.registroId = null
            }
            Widgets.pedirRefresco(ctx, true)
            return Result.success()
        }
        val msg = r.json?.str("mensaje") ?: "Error ${r.codigo}"
        Registro.actualizar(ctx, entradaId) { it.detalle = it.detalle + " · no se pudo deshacer: " + msg }
        return Result.failure()
    }

    companion object {
        fun encolar(ctx: Context, registroId: String, entradaId: String) {
            val pedido = OneTimeWorkRequestBuilder<DeshacerWorker>()
                .setInputData(workDataOf("registroId" to registroId, "entradaId" to entradaId))
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            WorkManager.getInstance(ctx).enqueue(pedido)
        }
    }
}
