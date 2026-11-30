package ar.misfinanzas.detector

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Base de los seis widgets: dibujan desde la copia guardada (al instante) y piden una
 * actualización por internet si la copia ya está vieja. Lo que muestra cada uno está en `Vistas`.
 */
abstract class WidgetBase : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) mgr.updateAppWidget(id, Vistas.para(ctx, this.javaClass))
        Widgets.pedirRefresco(ctx, false)
    }

    override fun onEnabled(ctx: Context) {
        Widgets.programar(ctx)
        Widgets.pedirRefresco(ctx, false)
    }

    override fun onDisabled(ctx: Context) {
        Widgets.cancelarSiNoHay(ctx)
    }
}

class WidgetTeQueda : WidgetBase()
class WidgetResumen : WidgetBase()
class WidgetAcciones : WidgetBase()
class WidgetUltimoPago : WidgetBase()
class WidgetPresupuestos : WidgetBase()
class WidgetMovimientos : WidgetBase()

/** Botones de los widgets que no abren la app: ojito, ⟳ y Deshacer. */
class WidgetsReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val app = ctx.applicationContext
        when (intent.action) {
            Widgets.ACCION_OCULTAR -> {
                Resumen.alternarOculto(app)
                Widgets.actualizarTodos(app)
            }
            Widgets.ACCION_ACTUALIZAR -> Widgets.pedirRefresco(app, true)
            Widgets.ACCION_DESHACER_ULTIMO -> {
                val registroId = intent.getStringExtra("registroId") ?: return
                val entradaId = intent.getStringExtra("entradaId") ?: return
                DeshacerWorker.encolar(app, registroId, entradaId)
            }
        }
    }
}
