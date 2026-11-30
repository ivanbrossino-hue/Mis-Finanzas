package ar.misfinanzas.detector

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/** Baja el resumen del mes y redibuja los widgets. Lo programa `Widgets` (cada 15 min y cuando algo cambia). */
class RefrescoWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        val ctx = applicationContext
        if (!Widgets.hayWidgets(ctx)) return Result.success()
        Resumen.refrescar(ctx)
        // Salga bien o mal se redibuja: así un error ("Sin conexión") también se ve en el widget
        Widgets.actualizarTodos(ctx)
        return Result.success()
    }
}
