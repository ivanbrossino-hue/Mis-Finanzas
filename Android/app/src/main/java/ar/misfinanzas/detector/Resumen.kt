package ar.misfinanzas.detector

import android.content.Context
import org.json.JSONObject

/**
 * Resumen del mes que muestran los widgets. Viene de GET /resumen (función gasto-rapido) y
 * se guarda tal cual en el celular: los widgets se dibujan siempre desde esta copia, así
 * aparecen al instante y siguen mostrando algo si no hay internet.
 */
object Resumen {
    class Barra(val nombre: String, val gastado: Double, val tope: Double, val pct: Int)
    class Mov(val fecha: String, val concepto: String, val categoria: String, val monto: Double)
    class Datos(
        val mes: String,
        val existe: Boolean,
        val ingresos: Double,
        val gastos: Double,
        val cuotasPagadas: Double,
        val teQueda: Double,
        val pctUsado: Int,
        val deudaTotal: Double,
        val barras: List<Barra>,
        val ultimos: List<Mov>,
        val pendientes: Int,
    )

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("widgets", Context.MODE_PRIVATE)

    /** Última copia guardada, o null si todavía no se pudo bajar ninguna. */
    fun cargar(ctx: Context): Datos? {
        val texto = prefs(ctx).getString("resumen", null) ?: return null
        return try {
            val j = JSONObject(texto)
            val barras = mutableListOf<Barra>()
            j.optJSONArray("presupuestos")?.let { a ->
                for (i in 0 until a.length()) {
                    val o = a.getJSONObject(i)
                    barras.add(Barra(o.optString("nombre").ifBlank { Formato.categoria(o.optString("categoria")) }, o.optDouble("gastado"), o.optDouble("tope"), o.optInt("pct")))
                }
            }
            val ultimos = mutableListOf<Mov>()
            j.optJSONArray("ultimos")?.let { a ->
                for (i in 0 until a.length()) {
                    val o = a.getJSONObject(i)
                    val cat = o.str("nombre_categoria") ?: o.str("categoria")?.let { Formato.categoria(it) } ?: ""
                    ultimos.add(Mov(o.optString("fecha"), o.optString("concepto"), cat, o.optDouble("monto")))
                }
            }
            Datos(
                mes = j.optString("mes"),
                existe = j.optBoolean("existe"),
                ingresos = j.optDouble("ingresos"),
                gastos = j.optDouble("gastos"),
                cuotasPagadas = j.optDouble("cuotas_pagadas"),
                teQueda = j.optDouble("te_queda"),
                pctUsado = j.optInt("pct_usado"),
                deudaTotal = j.optDouble("deuda_total"),
                barras = barras,
                ultimos = ultimos,
                pendientes = j.optJSONObject("pendientes")?.optInt("cantidad") ?: 0,
            )
        } catch (e: Exception) {
            null
        }
    }

    /** Cuándo se bajó la última copia (ms), 0 si nunca. */
    fun ultimaVez(ctx: Context): Long = prefs(ctx).getLong("resumen_t", 0L)

    /** Último mensaje de error (para mostrarlo en el widget), o null si la última llamada salió bien. */
    fun error(ctx: Context): String? = prefs(ctx).getString("resumen_err", null)

    /** Baja el resumen y lo guarda. Devuelve true si salió bien. Va por red: no llamar desde el hilo principal. */
    fun refrescar(ctx: Context): Boolean {
        if (Config.token(ctx).isEmpty()) {
            prefs(ctx).edit().putString("resumen_err", "Conectá el celular desde Ajustes → Atajos").apply()
            return false
        }
        val r = Api.llamar(ctx, "GET", "/resumen", null)
        val j = r.json
        if (r.codigo in 200..299 && j != null && j.has("te_queda")) {
            prefs(ctx).edit()
                .putString("resumen", j.toString())
                .putLong("resumen_t", System.currentTimeMillis())
                .remove("resumen_err")
                .apply()
            return true
        }
        val msg = when {
            r.codigo == -1 -> "Sin conexión"
            r.codigo == 401 || r.codigo == 403 -> "Código de acceso inválido: volvé a conectar el celular"
            r.codigo == 429 -> "Demasiadas consultas, se reintenta solo"
            else -> j?.str("mensaje") ?: "Error ${r.codigo}"
        }
        prefs(ctx).edit().putString("resumen_err", msg).apply()
        return false
    }

    /** Borra el aviso de error (por ejemplo cuando se vuelve a conectar el celular con un código nuevo). */
    fun limpiarError(ctx: Context) {
        prefs(ctx).edit().remove("resumen_err").apply()
    }

    // ---- Ocultar el monto (ojito del widget "Te queda este mes") ----
    fun montoOculto(ctx: Context): Boolean = prefs(ctx).getBoolean("oculto", false)

    fun alternarOculto(ctx: Context) {
        prefs(ctx).edit().putBoolean("oculto", !montoOculto(ctx)).apply()
    }
}
