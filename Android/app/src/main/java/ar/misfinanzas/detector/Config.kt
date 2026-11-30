package ar.misfinanzas.detector

import android.content.Context

/** Ajustes guardados en el celular (almacenamiento privado de la app, sin backup). */
object Config {
    /** Función `gasto-rapido` del proyecto de Supabase (ver docs/REGISTRO-RAPIDO.md). */
    const val URL_POR_DEFECTO = "https://iivjrpfkwkxgxzgyzrvq.supabase.co/functions/v1/gasto-rapido"

    /** Dónde vive la app web (la misma PWA que se usa en iPhone): la app de Android la abre en una pantalla propia. */
    const val SITIO = "https://ivanbrossino-hue.github.io/Mis-Finanzas/movil/"

    /** Única app cuyas notificaciones se leen. El resto del celular no se toca. */
    const val PAQUETE_MP = "com.mercadopago.wallet"

    const val MODO_HIBRIDO = "hibrido"        // registra solo si ya conoce el comercio
    const val MODO_TODO = "todo"              // registra todo con la categoría sugerida
    const val MODO_PROPUESTAS = "propuestas"  // nada se registra solo

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("cfg", Context.MODE_PRIVATE)

    fun token(ctx: Context): String = prefs(ctx).getString("token", "").orEmpty().trim()

    fun url(ctx: Context): String =
        prefs(ctx).getString("url", URL_POR_DEFECTO).orEmpty().trim().trimEnd('/').ifEmpty { URL_POR_DEFECTO }

    fun modo(ctx: Context): String = prefs(ctx).getString("modo", MODO_HIBRIDO) ?: MODO_HIBRIDO

    fun guardarConexion(ctx: Context, token: String, url: String) {
        prefs(ctx).edit().putString("token", token.trim()).putString("url", url.trim().trimEnd('/')).apply()
    }

    fun guardarModo(ctx: Context, modo: String) {
        prefs(ctx).edit().putString("modo", modo).apply()
    }
}
