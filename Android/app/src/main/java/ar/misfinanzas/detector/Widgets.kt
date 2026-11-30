package ar.misfinanzas.detector

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

/**
 * Coordina los widgets: cuándo se actualizan y qué pasa al tocarlos.
 *
 * Los widgets de Android no son en tiempo real. Se dibujan desde la última copia guardada del
 * resumen (ver `Resumen`) y esa copia se renueva: cada 15 minutos, cuando se registra o se
 * deshace un pago, cuando se guarda algo en la app, y a mano con el botón ⟳. Para cuidar el cupo
 * de 60 consultas por hora del código de acceso hay una separación mínima entre consultas
 * (3 min las automáticas, 20 s las pedidas a mano); si piden una antes, se hace más tarde.
 */
object Widgets {
    const val ACCION_OCULTAR = "ar.misfinanzas.detector.OCULTAR"
    const val ACCION_ACTUALIZAR = "ar.misfinanzas.detector.ACTUALIZAR"
    const val ACCION_DESHACER_ULTIMO = "ar.misfinanzas.detector.DESHACER_ULTIMO"

    private const val GAP_AUTOMATICO = 3 * 60_000L
    private const val GAP_MANUAL = 20_000L

    private val proveedores = listOf(
        WidgetTeQueda::class.java,
        WidgetResumen::class.java,
        WidgetAcciones::class.java,
        WidgetUltimoPago::class.java,
        WidgetPresupuestos::class.java,
        WidgetMovimientos::class.java,
    )

    private fun ids(ctx: Context, clase: Class<*>): IntArray =
        AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, clase))

    fun hayWidgets(ctx: Context): Boolean = proveedores.any { ids(ctx, it).isNotEmpty() }

    /** Redibuja todos los widgets puestos en la pantalla, sin usar internet. */
    fun actualizarTodos(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        for (clase in proveedores) {
            val lista = ids(ctx, clase)
            if (lista.isEmpty()) continue
            val vistas = try {
                Vistas.para(ctx, clase)
            } catch (e: Exception) {
                continue   // un widget con problemas no tiene que tumbar a los demás
            }
            mgr.updateAppWidget(lista, vistas)
        }
    }

    /** Redibuja sin internet, solo si hay widgets (lo usa el registro de pagos cada vez que cambia). */
    fun actualizarLocal(ctx: Context) {
        try {
            if (hayWidgets(ctx)) actualizarTodos(ctx)
        } catch (e: Exception) {
            // nunca debe romper quien lo llama
        }
    }

    /** Programa la actualización periódica (WorkManager respeta un mínimo de 15 minutos). */
    fun programar(ctx: Context) {
        val pedido = PeriodicWorkRequestBuilder<RefrescoWorker>(15, TimeUnit.MINUTES)
            .setConstraints(conRed())
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("refresco-periodico", ExistingPeriodicWorkPolicy.KEEP, pedido)
    }

    fun cancelarSiNoHay(ctx: Context) {
        if (!hayWidgets(ctx)) {
            val wm = WorkManager.getInstance(ctx)
            wm.cancelUniqueWork("refresco-periodico")
            wm.cancelUniqueWork("refresco")
            wm.cancelUniqueWork("refresco-diferido")
        }
    }

    /** Pide bajar el resumen de nuevo, respetando la separación mínima entre consultas. */
    fun pedirRefresco(ctx: Context, manual: Boolean) {
        if (!hayWidgets(ctx)) return
        val minimo = if (manual) GAP_MANUAL else GAP_AUTOMATICO
        val desdeLaUltima = System.currentTimeMillis() - Resumen.ultimaVez(ctx)
        val wm = WorkManager.getInstance(ctx)
        if (desdeLaUltima >= minimo) {
            // Si ya hay una en cola no se agrega otra (varios pedidos juntos hacen una sola consulta)
            val pedido = OneTimeWorkRequestBuilder<RefrescoWorker>().setConstraints(conRed()).build()
            wm.enqueueUniqueWork("refresco", ExistingWorkPolicy.KEEP, pedido)
        } else {
            val pedido = OneTimeWorkRequestBuilder<RefrescoWorker>()
                .setInitialDelay(minimo - desdeLaUltima, TimeUnit.MILLISECONDS)
                .setConstraints(conRed())
                .build()
            wm.enqueueUniqueWork("refresco-diferido", ExistingWorkPolicy.REPLACE, pedido)
        }
    }

    private fun conRed() = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    // ---- Toques ----

    /** Abre la app completa; con `accion` (gasto, ingreso, qr, chat) va directo a esa pantalla. */
    fun abrir(ctx: Context, accion: String?): PendingIntent {
        val intent = Intent(ctx, MainActivity::class.java)
            .setData(Uri.parse("misfinanzas://widget/" + (accion ?: "inicio")))
            .putExtra("accion", accion)
        return PendingIntent.getActivity(
            ctx, ("abrir" + accion).hashCode(), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
    }

    /** Botón que no abre la app, solo avisa a `WidgetsReceiver`. */
    fun broadcast(ctx: Context, accion: String, extras: Intent? = null): PendingIntent {
        val intent = Intent(ctx, WidgetsReceiver::class.java).setAction(accion)
        if (extras != null) intent.putExtras(extras)
        return PendingIntent.getBroadcast(
            ctx, accion.hashCode(), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
    }
}
