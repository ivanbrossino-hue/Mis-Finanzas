package ar.misfinanzas.detector

import android.content.Context
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** Llamadas HTTP a la Edge Function `gasto-rapido` (contrato en docs/REGISTRO-RAPIDO.md). */
object Api {
    /** `codigo` = -1 si no hubo conexión (en ese caso `error` trae el motivo). */
    class Respuesta(val codigo: Int, val json: JSONObject?, val error: String?)

    fun llamar(ctx: Context, metodo: String, ruta: String, cuerpo: JSONObject?): Respuesta {
        val con = try {
            URL(Config.url(ctx) + ruta).openConnection() as HttpURLConnection
        } catch (e: Exception) {
            return Respuesta(-1, null, "dirección inválida")
        }
        return try {
            con.requestMethod = metodo
            con.connectTimeout = 15_000
            con.readTimeout = 45_000    // el servidor puede tardar: interpreta el texto con IA
            con.setRequestProperty("Authorization", "Bearer " + Config.token(ctx))
            con.setRequestProperty("Accept", "application/json")
            if (cuerpo != null) {
                con.doOutput = true
                con.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                con.outputStream.use { it.write(cuerpo.toString().toByteArray(Charsets.UTF_8)) }
            }
            val codigo = con.responseCode
            val flujo = if (codigo >= 400) con.errorStream else con.inputStream
            val texto = flujo?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = try { JSONObject(texto) } catch (e: Exception) { null }
            Respuesta(codigo, json, null)
        } catch (e: IOException) {
            Respuesta(-1, null, e.message ?: "sin conexión")
        } finally {
            con.disconnect()
        }
    }
}

/** Texto de un campo JSON, o null si falta, es null o está vacío (org.json devuelve "null" a secas). */
fun JSONObject.str(clave: String): String? =
    if (isNull(clave)) null else optString(clave).takeIf { it.isNotBlank() }
