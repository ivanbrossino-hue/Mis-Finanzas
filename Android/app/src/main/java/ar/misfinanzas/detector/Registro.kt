package ar.misfinanzas.detector

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Registro local de lo que se fue detectando (queda solo en este celular). Sirve para
 * ver qué pasó con cada notificación, para reintentar sin duplicar y para poder
 * mostrarte los textos reales que manda Mercado Pago.
 */
object Registro {
    class Entrada(
        val id: String,
        val t: Long,
        val texto: String,
        var estado: String,          // enviando | pendiente | registrado | ignorado | duplicado | deshecho | error
        var detalle: String,
        var propuestaId: String? = null,
        var auto: Boolean = false,   // true = hay que confirmarla sola
        var registroId: String? = null,
    )

    private const val MAX = 60
    private val lock = Any()

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("registro", Context.MODE_PRIVATE)

    private fun leer(ctx: Context): MutableList<Entrada> {
        val out = mutableListOf<Entrada>()
        try {
            val arr = JSONArray(prefs(ctx).getString("items", "[]") ?: "[]")
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                out.add(
                    Entrada(
                        id = o.getString("id"),
                        t = o.getLong("t"),
                        texto = o.optString("texto"),
                        estado = o.optString("estado"),
                        detalle = o.optString("detalle"),
                        propuestaId = o.str("propuestaId"),
                        auto = o.optBoolean("auto"),
                        registroId = o.str("registroId"),
                    )
                )
            }
        } catch (e: Exception) {
            // registro dañado: se empieza de cero
        }
        return out
    }

    private fun escribir(ctx: Context, lista: List<Entrada>) {
        val arr = JSONArray()
        for (e in lista.take(MAX)) {
            arr.put(
                JSONObject()
                    .put("id", e.id)
                    .put("t", e.t)
                    .put("texto", e.texto)
                    .put("estado", e.estado)
                    .put("detalle", e.detalle)
                    .put("propuestaId", e.propuestaId ?: JSONObject.NULL)
                    .put("auto", e.auto)
                    .put("registroId", e.registroId ?: JSONObject.NULL)
            )
        }
        prefs(ctx).edit().putString("items", arr.toString()).apply()
    }

    fun todas(ctx: Context): List<Entrada> = synchronized(lock) { leer(ctx) }

    fun buscar(ctx: Context, id: String): Entrada? = synchronized(lock) { leer(ctx).firstOrNull { it.id == id } }

    fun agregar(ctx: Context, e: Entrada) {
        synchronized(lock) {
            val lista = leer(ctx)
            lista.add(0, e)
            escribir(ctx, lista)
        }
        Widgets.actualizarLocal(ctx)   // el widget "Último pago detectado" sale de este registro
    }

    fun actualizar(ctx: Context, id: String, cambios: (Entrada) -> Unit) {
        val cambio = synchronized(lock) {
            val lista = leer(ctx)
            val e = lista.firstOrNull { it.id == id }
            if (e != null) {
                cambios(e)
                escribir(ctx, lista)
            }
            e != null
        }
        if (cambio) Widgets.actualizarLocal(ctx)
    }

    /** ¿Ya se anotó este mismo texto hace menos de `ventanaMs`? (el sistema a veces avisa dos veces) */
    fun reciente(ctx: Context, texto: String, ventanaMs: Long): Boolean = synchronized(lock) {
        val ahora = System.currentTimeMillis()
        leer(ctx).any { it.texto == texto && ahora - it.t < ventanaMs }
    }

    fun limpiar(ctx: Context) {
        synchronized(lock) { prefs(ctx).edit().remove("items").apply() }
    }
}
