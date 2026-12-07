package ar.misfinanzas.detector

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Avisa en el celular de cada pago nuevo que dejó la sincronización de Mercado Pago del servidor
 * (pendiente de categoría, o registrado solo). Android no deja consultar más seguido que cada 15 minutos
 * sin gastar batería; para un aviso instantáneo haría falta Firebase Cloud Messaging.
 * Cada pago se avisa UNA sola vez (se recuerdan los ids ya avisados). La primera vez solo se anota lo que ya había.
 */
class AvisosPagosWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        val ctx = applicationContext
        if (Config.token(ctx).isEmpty()) return Result.success()
        val r = Api.llamar(ctx, "GET", "/resumen", null)
        val j = r.json
        if (r.codigo !in 200..299 || j == null) return Result.retry()

        val prefs = ctx.getSharedPreferences("avisos_pagos", Context.MODE_PRIVATE)
        val primera = !prefs.contains("vistos")

        j.optJSONObject("pendientes")?.optJSONArray("items")?.let { a ->
            for (i in a.length() - 1 downTo 0) {          // del más viejo al más nuevo
                val o = a.getJSONObject(i)
                val id = o.optString("id")
                if (id.isBlank() || !marcarVisto(ctx, id)) continue
                if (primera) continue
                val monto = Formato.pesos(o.optDouble("monto"))
                val quien = o.str("comercio") ?: "un pago"
                val ingreso = o.optString("tipo") == "ingreso"
                Avisos.pagoNuevo(
                    ctx, id, if (ingreso) "Recibiste $monto" else "Pagaste $monto",
                    "$quien. " + if (ingreso) "Tocá para registrarlo." else "¿En qué categoría lo registro?", nota = false
                )
            }
        }
        j.optJSONArray("auto_registrados")?.let { a ->
            for (i in a.length() - 1 downTo 0) {
                val o = a.getJSONObject(i)
                val id = o.optString("id")
                if (id.isBlank() || !marcarVisto(ctx, id)) continue
                if (primera) continue
                Avisos.pagoNuevo(
                    ctx, id, "Registré ${Formato.pesos(o.optDouble("monto"))}",
                    (o.str("comercio") ?: "Pago") + ". ¿Querés agregar una nota con lo que compraste?", nota = true
                )
            }
        }
        if (primera) prefs.edit().putString("vistos", prefs.getString("vistos", "") ?: "").apply()   // ya no es la primera vez
        return Result.success()
    }

    companion object {
        /** Marca un pago como avisado. Devuelve false si ya lo estaba (evita avisar dos veces: Firebase y consulta periódica). */
        @Synchronized
        fun marcarVisto(ctx: Context, id: String): Boolean {
            val prefs = ctx.getSharedPreferences("avisos_pagos", Context.MODE_PRIVATE)
            val vistos = (prefs.getString("vistos", "") ?: "").split(",").filter { it.isNotBlank() }.toMutableList()
            if (id in vistos) return false
            vistos.add(id)
            prefs.edit().putString("vistos", vistos.takeLast(200).joinToString(",")).apply()
            return true
        }

        fun programar(ctx: Context) {
            val pedido = PeriodicWorkRequestBuilder<AvisosPagosWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            androidx.work.WorkManager.getInstance(ctx)
                .enqueueUniquePeriodicWork("avisos-pagos", ExistingPeriodicWorkPolicy.KEEP, pedido)
        }
    }
}
