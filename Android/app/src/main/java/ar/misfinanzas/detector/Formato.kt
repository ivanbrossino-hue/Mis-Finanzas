package ar.misfinanzas.detector

import java.text.NumberFormat
import java.util.Locale

/** Textos para mostrar. Solo es presentación: la categoría real la decide el servidor. */
object Formato {
    // Copia de solo lectura de los nombres de CATEGORIAS de movil/app.js (si se agrega una
    // categoría nueva, acá cae al id tal cual hasta que se actualice esta lista).
    private val categorias = mapOf(
        "vivienda" to "Vivienda",
        "trabajo" to "Trabajo",
        "alimentacion" to "Alimentación",
        "transporte" to "Transporte",
        "salud" to "Salud",
        "educacion" to "Educación",
        "mascota" to "Mascota",
        "entretenimiento" to "Entretenimiento",
        "ropa" to "Ropa / Personal",
        "seguros" to "Seguros / Imprevistos",
        "ahorro" to "Ahorro e Inversión",
    )

    fun categoria(id: String): String = categorias[id] ?: id

    /** 3500.0 -> "$ 3.500" */
    fun pesos(monto: Double): String {
        val f = NumberFormat.getIntegerInstance(Locale("es", "AR"))
        return "\$ " + f.format(Math.round(monto))
    }

    fun resumenPago(esIngreso: Boolean, monto: Double, comercio: String?): String {
        val base = (if (esIngreso) "Ingreso de " else "Gasto de ") + pesos(monto)
        return if (comercio == null) base else base + (if (esIngreso) " de " else " en ") + comercio
    }
}
