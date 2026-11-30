package ar.misfinanzas.detector

import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import java.text.DateFormat
import java.util.Date

/** Arma lo que se ve en cada widget. Todo sale de datos ya guardados: no usa internet. */
object Vistas {
    private val MESES = arrayOf(
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    )

    fun para(ctx: Context, clase: Class<*>): RemoteViews = when (clase) {
        WidgetTeQueda::class.java -> teQueda(ctx)
        WidgetResumen::class.java -> resumen(ctx)
        WidgetAcciones::class.java -> acciones(ctx)
        WidgetUltimoPago::class.java -> ultimoPago(ctx)
        WidgetPresupuestos::class.java -> presupuestos(ctx)
        WidgetMovimientos::class.java -> movimientos(ctx)
        else -> teQueda(ctx)
    }

    // ---------- Te queda este mes (2×1) ----------
    private fun teQueda(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_te_queda)
        v.setOnClickPendingIntent(R.id.raiz, Widgets.abrir(ctx, null))
        val oculto = Resumen.montoOculto(ctx)
        v.setImageViewResource(R.id.ojo, if (oculto) R.drawable.ic_ojo_off else R.drawable.ic_ojo)
        v.setOnClickPendingIntent(R.id.ojo, Widgets.broadcast(ctx, Widgets.ACCION_OCULTAR))

        val d = Resumen.cargar(ctx)
        if (!hayDatos(ctx, v, d)) return v
        d!!
        montoConColor(v, if (oculto) OCULTO else Formato.pesos(d.teQueda), d.teQueda < 0)
        v.setTextViewText(
            R.id.sub,
            if (oculto) "Tocá el ojo para verlo" else "${d.pctUsado}% de tus ingresos usado"
        )
        return v
    }

    // ---------- Resumen del mes (4×2) ----------
    private fun resumen(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_resumen)
        v.setOnClickPendingIntent(R.id.raiz, Widgets.abrir(ctx, null))
        v.setOnClickPendingIntent(R.id.refrescar, Widgets.broadcast(ctx, Widgets.ACCION_ACTUALIZAR))
        v.setTextViewText(R.id.hora, pie(ctx))

        val d = Resumen.cargar(ctx)
        v.setTextViewText(R.id.titulo, if (d != null) "Resumen de " + nombreMes(d.mes) else "Resumen del mes")
        if (!hayDatos(ctx, v, d)) return v
        d!!
        montoConColor(v, Formato.pesos(d.teQueda), d.teQueda < 0)
        v.setTextViewText(R.id.pct, "${d.pctUsado}% usado")
        v.removeAllViews(R.id.barraBox)
        v.addView(R.id.barraBox, barra(ctx, d.pctUsado))
        v.setTextViewText(R.id.ingresos, Formato.pesos(d.ingresos))
        v.setTextViewText(R.id.gastos, Formato.pesos(d.gastos))
        v.setTextViewText(R.id.deuda, Formato.pesos(d.deudaTotal))
        return v
    }

    // ---------- Acciones rápidas (4×1) ----------
    private fun acciones(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_acciones)
        v.setOnClickPendingIntent(R.id.btnGasto, Widgets.abrir(ctx, "gasto"))
        v.setOnClickPendingIntent(R.id.btnIngreso, Widgets.abrir(ctx, "ingreso"))
        v.setOnClickPendingIntent(R.id.btnQr, Widgets.abrir(ctx, "qr"))
        v.setOnClickPendingIntent(R.id.btnAsistente, Widgets.abrir(ctx, "chat"))
        return v
    }

    // ---------- Último pago detectado (2×1) ----------
    private fun ultimoPago(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_ultimo_pago)
        v.setOnClickPendingIntent(R.id.raiz, Widgets.abrir(ctx, null))
        val relevantes = setOf("registrado", "pendiente", "deshecho", "enviando")
        val e = Registro.todas(ctx).firstOrNull { it.estado in relevantes }
        if (e == null) {
            v.setTextViewText(R.id.titulo, "Último pago detectado")
            v.setTextViewText(R.id.tiempo, "")
            v.setTextViewText(R.id.detalle, "Todavía no se detectó ningún pago de Mercado Pago")
            v.setViewVisibility(R.id.deshacer, View.GONE)
            return v
        }
        v.setTextViewText(
            R.id.titulo,
            when (e.estado) {
                "registrado" -> "Pago registrado"
                "pendiente" -> "Pago para confirmar"
                "deshecho" -> "Pago deshecho"
                else -> "Enviando pago…"
            }
        )
        v.setTextViewText(R.id.tiempo, hace(e.t))
        v.setTextViewText(R.id.detalle, e.detalle)

        // El servidor deja deshacer durante 10 minutos: se ofrece el botón solo dentro de ese plazo
        val puedeDeshacer = e.estado == "registrado" && e.registroId != null &&
            System.currentTimeMillis() - e.t < 9 * 60_000L
        if (puedeDeshacer) {
            val extras = Intent().putExtra("registroId", e.registroId).putExtra("entradaId", e.id)
            v.setViewVisibility(R.id.deshacer, View.VISIBLE)
            v.setOnClickPendingIntent(R.id.deshacer, Widgets.broadcast(ctx, Widgets.ACCION_DESHACER_ULTIMO, extras))
        } else {
            v.setViewVisibility(R.id.deshacer, View.GONE)
        }
        return v
    }

    // ---------- Presupuestos (4×2) ----------
    private fun presupuestos(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_presupuestos)
        v.setOnClickPendingIntent(R.id.raiz, Widgets.abrir(ctx, null))
        v.setOnClickPendingIntent(R.id.refrescar, Widgets.broadcast(ctx, Widgets.ACCION_ACTUALIZAR))
        v.setTextViewText(R.id.hora, pie(ctx))
        v.removeAllViews(R.id.filas)

        val d = Resumen.cargar(ctx)
        if (!hayDatos(ctx, v, d)) return v
        d!!
        if (d.barras.isEmpty()) {
            v.setViewVisibility(R.id.filas, View.GONE)
            v.setViewVisibility(R.id.vacio, View.VISIBLE)
            v.setTextViewText(R.id.vacio, "Todavía no definiste presupuestos. Tocá para abrir la app.")
            return v
        }
        for (b in d.barras.take(5)) {
            val f = RemoteViews(ctx.packageName, R.layout.widget_fila_pres)
            f.setTextViewText(R.id.nombre, b.nombre)
            f.setTextViewText(R.id.valores, Formato.pesos(b.gastado) + " de " + Formato.pesos(b.tope) + " · ${b.pct}%")
            f.addView(R.id.barraBox, barra(ctx, b.pct))
            v.addView(R.id.filas, f)
        }
        return v
    }

    // ---------- Movimientos y pendientes (4×3) ----------
    private fun movimientos(ctx: Context): RemoteViews {
        val v = RemoteViews(ctx.packageName, R.layout.widget_movimientos)
        v.setOnClickPendingIntent(R.id.raiz, Widgets.abrir(ctx, null))
        v.setOnClickPendingIntent(R.id.refrescar, Widgets.broadcast(ctx, Widgets.ACCION_ACTUALIZAR))
        v.setTextViewText(R.id.hora, pie(ctx))
        v.removeAllViews(R.id.filas)

        val d = Resumen.cargar(ctx)
        if (!hayDatos(ctx, v, d)) {
            v.setViewVisibility(R.id.pend, View.GONE)
            return v
        }
        d!!
        if (d.pendientes > 0) {
            v.setViewVisibility(R.id.pend, View.VISIBLE)
            v.setTextViewText(R.id.pend, if (d.pendientes == 1) "1 pendiente" else "${d.pendientes} pendientes")
        } else {
            v.setViewVisibility(R.id.pend, View.GONE)
        }
        if (d.ultimos.isEmpty()) {
            v.setViewVisibility(R.id.filas, View.GONE)
            v.setViewVisibility(R.id.vacio, View.VISIBLE)
            v.setTextViewText(R.id.vacio, "Este mes todavía no tiene movimientos.")
            return v
        }
        for (m in d.ultimos.take(5)) {
            val f = RemoteViews(ctx.packageName, R.layout.widget_fila_mov)
            f.setTextViewText(R.id.concepto, m.concepto.ifBlank { m.categoria.ifBlank { "Movimiento" } })
            f.setTextViewText(R.id.detalle, listOf(m.categoria, fechaCorta(m.fecha)).filter { it.isNotBlank() }.joinToString(" · "))
            f.setTextViewText(R.id.monto, Formato.pesos(m.monto))
            v.addView(R.id.filas, f)
        }
        return v
    }

    // ---------- Ayudas ----------

    private const val OCULTO = "\$ ••••••"

    /**
     * Si todavía no hay datos (o el mes no está creado) muestra el motivo en vez del contenido.
     * Devuelve true cuando hay datos para dibujar.
     */
    private fun hayDatos(ctx: Context, v: RemoteViews, d: Resumen.Datos?): Boolean {
        if (d != null && d.existe) {
            v.setViewVisibility(R.id.contenido, View.VISIBLE)
            v.setViewVisibility(R.id.vacio, View.GONE)
            return true
        }
        v.setViewVisibility(R.id.contenido, View.GONE)
        v.setViewVisibility(R.id.filas, View.GONE)
        v.setViewVisibility(R.id.vacio, View.VISIBLE)
        v.setTextViewText(
            R.id.vacio,
            if (d == null) (Resumen.error(ctx) ?: "Cargando…") else "Este mes todavía no está creado en la app. Tocá para abrirla."
        )
        return false
    }

    /**
     * El color del monto no se cambia por código: hay dos textos iguales, uno verde y otro rojo,
     * y se muestra el que corresponde. Así el color acompaña el modo claro/oscuro del celular.
     */
    private fun montoConColor(v: RemoteViews, texto: String, negativo: Boolean) {
        v.setTextViewText(R.id.monto, texto)
        v.setTextViewText(R.id.montoNeg, texto)
        v.setViewVisibility(R.id.monto, if (negativo) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.montoNeg, if (negativo) View.VISIBLE else View.GONE)
    }

    /** Barra de progreso: verde hasta 74 %, ámbar hasta 99 %, roja desde 100 %. */
    private fun barra(ctx: Context, pct: Int): RemoteViews {
        val layout = when {
            pct >= 100 -> R.layout.widget_barra_bad
            pct >= 75 -> R.layout.widget_barra_warn
            else -> R.layout.widget_barra_ok
        }
        val b = RemoteViews(ctx.packageName, layout)
        b.setProgressBar(R.id.barra, 100, pct.coerceIn(0, 100), false)
        return b
    }

    /** Texto corto de estado: la hora de la última actualización, o un aviso si falló. */
    private fun pie(ctx: Context): String {
        if (Resumen.error(ctx) != null) return "⚠ sin actualizar"
        val t = Resumen.ultimaVez(ctx)
        return if (t > 0) DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(t)) else ""
    }

    private fun nombreMes(mes: String): String {
        val n = mes.substringAfter('-', "").toIntOrNull() ?: return mes
        return MESES.getOrNull(n - 1) ?: mes
    }

    /** "2026-11-29" -> "29/11" */
    private fun fechaCorta(f: String): String {
        val p = f.split('-')
        return if (p.size == 3) "${p[2]}/${p[1]}" else ""
    }

    private fun hace(t: Long): String {
        val min = (System.currentTimeMillis() - t) / 60_000
        return when {
            min < 1 -> "ahora"
            min < 60 -> "hace $min min"
            min < 24 * 60 -> "hace ${min / 60} h"
            else -> "hace ${min / (24 * 60)} d"
        }
    }
}
