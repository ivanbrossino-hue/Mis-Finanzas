package ar.misfinanzas.detector

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Manda el texto de una notificación a /propuesta y, según el modo elegido, confirma
 * la propuesta (registra el pago) o la deja pendiente en la app. Corre con WorkManager:
 * si no hay internet o el servidor está ocupado, reintenta solo. Un reintento NUNCA
 * crea otra propuesta (el id de la propuesta queda guardado en el registro) y el
 * servidor además descarta duplicados iguales de los últimos 3 minutos.
 */
class EnviarWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {

    private var reintentando = false

    override fun doWork(): Result {
        val r = hacer()
        // La imagen temporal del comprobante se borra apenas termina (salvo que se vaya a reintentar)
        if (!reintentando) inputData.getString(K_IMAGEN)?.let { runCatching { java.io.File(it).delete() } }
        return r
    }

    private fun hacer(): Result {
        val ctx = applicationContext
        val id = inputData.getString(K_ID) ?: return Result.failure()
        val texto = inputData.getString(K_TEXTO)
        val rutaImagen = inputData.getString(K_IMAGEN)
        if (texto == null && rutaImagen == null) return Result.failure()
        val soloPropuesta = inputData.getBoolean(K_SOLO_PROPUESTA, false)
        val compartido = inputData.getBoolean(K_COMPARTIDO, false)

        if (Config.token(ctx).isEmpty()) {
            Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = "Falta pegar el código de acceso en la app" }
            if (compartido) Avisos.error(ctx, "Falta conectar el celular: Ajustes → Atajos del celular → Conectar un celular.")
            return Result.failure()
        }

        // Paso 1: crear la propuesta (se salta si un intento anterior ya la creó)
        if (Registro.buscar(ctx, id)?.propuestaId == null) {
            val cuerpo = JSONObject().put("origen", "android-notif")
            if (rutaImagen != null) {
                val archivo = java.io.File(rutaImagen)
                if (!archivo.exists()) {
                    Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = "No se encontró la imagen del comprobante" }
                    return Result.failure()
                }
                val b64 = android.util.Base64.encodeToString(archivo.readBytes(), android.util.Base64.NO_WRAP)
                cuerpo.put("imagenBase64", b64)
            } else {
                cuerpo.put("texto", texto)
            }
            val terminado = etapaPropuesta(ctx, id, cuerpo, soloPropuesta, compartido)
            if (terminado != null) return terminado
        }

        // Paso 2: confirmarla, solo si corresponde registrar sola
        val e = Registro.buscar(ctx, id) ?: return Result.failure()
        if (!e.auto || e.propuestaId == null) return Result.success()
        return etapaConfirmar(ctx, e)
    }

    /** Devuelve el resultado final si ya no hay nada más que hacer, o null si falta confirmar. */
    private fun etapaPropuesta(ctx: Context, id: String, cuerpo: JSONObject, soloPropuesta: Boolean, compartido: Boolean): Result? {
        val r = Api.llamar(ctx, "POST", "/propuesta", cuerpo)
        if (transitorio(r)) return reintento(ctx, id, r.error ?: "código ${r.codigo}")
        if (r.codigo !in 200..299) {
            val msg = mensajeError(r)
            Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = msg }
            if (r.codigo == 401 || r.codigo == 403) Avisos.error(ctx, msg)
            return Result.failure()
        }
        val j = r.json
        if (j == null) {
            Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = "Respuesta inesperada del servidor" }
            return Result.failure()
        }
        if (j.optBoolean("ignorado")) {
            Registro.actualizar(ctx, id) { it.estado = "ignorado"; it.detalle = "No parece un pago: no se registró nada" }
            if (compartido) Avisos.error(ctx, "No pude encontrar un pago en ese comprobante. Probá con una captura donde se vea el monto y a quién.")
            return Result.success()
        }
        if (j.optBoolean("ya_existe")) {
            Registro.actualizar(ctx, id) { it.estado = "duplicado"; it.detalle = "Ya estaba detectado hace unos minutos" }
            if (compartido) Avisos.error(ctx, "Ese pago ya estaba cargado (se detectó hace pocos minutos).")
            return Result.success()
        }
        val propuestaId = j.str("id")
        if (propuestaId == null) {
            Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = "Respuesta sin id de propuesta" }
            return Result.failure()
        }

        val esIngreso = j.optString("tipo") == "ingreso"
        val categoria = j.optJSONObject("sugerencia")?.str("categoria")
        val auto = !soloPropuesta && when (Config.modo(ctx)) {
            Config.MODO_TODO -> esIngreso || categoria != null
            // Un comprobante que compartís vos a propósito se carga solo (con la categoría sugerida), aunque el comercio sea nuevo
            Config.MODO_HIBRIDO -> j.optBoolean("comercio_conocido") || (compartido && (esIngreso || categoria != null))
            else -> false
        }
        val resumen = Formato.resumenPago(esIngreso, j.optDouble("monto", 0.0), j.str("comercio"))
        Registro.actualizar(ctx, id) {
            it.propuestaId = propuestaId
            it.auto = auto
            it.estado = if (auto) "enviando" else "pendiente"
            it.detalle = if (auto) resumen else "$resumen → quedó pendiente en la app"
        }
        if (!auto) {
            Avisos.pendiente(ctx, resumen, id)
            return Result.success()
        }
        return null
    }

    private fun etapaConfirmar(ctx: Context, e: Registro.Entrada): Result {
        val propuestaId = e.propuestaId ?: return Result.failure()
        val r = Api.llamar(ctx, "POST", "/propuesta/$propuestaId/confirmar", JSONObject())
        if (transitorio(r)) return reintento(ctx, e.id, r.error ?: "código ${r.codigo}")

        val j = r.json
        if (r.codigo in 200..299 && j != null) {
            val movId = j.str("id")
            val categoria = j.str("categoria")
            val concepto = j.str("concepto")
            val destino = if (categoria != null) {
                " → " + Formato.categoria(categoria) + (if (concepto != null) " ($concepto)" else "")
            } else {
                " → ingreso registrado"
            }
            val textoFinal = e.detalle + destino
            Registro.actualizar(ctx, e.id) { it.estado = "registrado"; it.detalle = textoFinal; it.registroId = movId }
            if (movId != null) Avisos.registrado(ctx, textoFinal, movId, e.id)
            Widgets.pedirRefresco(ctx, true)   // el gasto nuevo cambia lo que muestran los widgets
            return Result.success()
        }

        val codigo = j?.str("error")
        val msg = mensajeError(r)
        if (codigo == "ya_resuelta") {
            Registro.actualizar(ctx, e.id) { it.estado = "duplicado"; it.detalle = e.detalle + " → ya estaba resuelto en la app" }
            return Result.success()
        }
        if (codigo == "categoria_requerida") {
            Registro.actualizar(ctx, e.id) { it.estado = "pendiente"; it.detalle = e.detalle + " → falta la categoría: quedó pendiente en la app" }
            Avisos.pendiente(ctx, e.detalle, e.id)
            return Result.success()
        }
        Registro.actualizar(ctx, e.id) { it.estado = "error"; it.detalle = e.detalle + " → " + msg }
        if (r.codigo == 401 || r.codigo == 403) Avisos.error(ctx, msg)
        return Result.failure()
    }

    private fun transitorio(r: Api.Respuesta) = r.codigo == -1 || r.codigo == 429 || r.codigo >= 500

    private fun mensajeError(r: Api.Respuesta): String =
        r.json?.str("mensaje") ?: "Error ${r.codigo}"

    private fun reintento(ctx: Context, id: String, motivo: String): Result {
        if (runAttemptCount < MAX_INTENTOS) {
            reintentando = true
            Registro.actualizar(ctx, id) { it.estado = "enviando"; it.detalle = "Sin respuesta ($motivo), reintentando…" }
            return Result.retry()
        }
        Registro.actualizar(ctx, id) { it.estado = "error"; it.detalle = "No se pudo enviar: $motivo" }
        Avisos.error(ctx, "No se pudo registrar un pago de Mercado Pago ($motivo). Abrí la app para ver el detalle.")
        return Result.failure()
    }

    companion object {
        const val K_ID = "id"
        const val K_TEXTO = "texto"
        const val K_SOLO_PROPUESTA = "solo"
        const val K_IMAGEN = "imagen"          // ruta de un JPEG temporal (el comprobante compartido)
        const val K_COMPARTIDO = "compartido"  // lo compartió el usuario a propósito
        private const val MAX_INTENTOS = 6

        /** soloPropuesta = true ignora el modo elegido y nunca confirma (lo usa el botón de prueba). */
        fun encolar(ctx: Context, id: String, texto: String, soloPropuesta: Boolean = false) {
            encolarDatos(ctx, workDataOf(K_ID to id, K_TEXTO to texto, K_SOLO_PROPUESTA to soloPropuesta), id)
        }

        /** Comprobante compartido desde otra app: imagen (JPEG temporal) o texto. */
        fun encolarComprobante(ctx: Context, id: String, rutaImagen: String?, texto: String?) {
            val datos = if (rutaImagen != null) workDataOf(K_ID to id, K_IMAGEN to rutaImagen, K_COMPARTIDO to true)
            else workDataOf(K_ID to id, K_TEXTO to texto, K_COMPARTIDO to true)
            encolarDatos(ctx, datos, id)
        }

        private fun encolarDatos(ctx: Context, datos: androidx.work.Data, id: String) {
            val pedido = OneTimeWorkRequestBuilder<EnviarWorker>()
                .setInputData(datos)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                .build()
            WorkManager.getInstance(ctx).enqueueUniqueWork("env-$id", ExistingWorkPolicy.KEEP, pedido)
        }
    }
}
