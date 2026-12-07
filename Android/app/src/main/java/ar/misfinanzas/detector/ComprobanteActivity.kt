package ar.misfinanzas.detector

import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import android.widget.Toast
import java.io.File
import java.util.UUID

/**
 * Recibe un comprobante compartido desde otra app (por ejemplo «Compartir comprobante» de Mercado Pago):
 * una imagen o un texto. No tiene pantalla propia: reduce la imagen, la deja en la caché de la app y la manda
 * a leer con la misma cola que el detector (EnviarWorker). El resultado llega como aviso, con «Deshacer».
 */
class ComprobanteActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val intent = intent
        if (intent?.action != Intent.ACTION_SEND) { finish(); return }

        if (Config.token(this).isEmpty()) {
            Toast.makeText(this, "Primero conectá el celular en Mis Finanzas: Ajustes → Atajos del celular", Toast.LENGTH_LONG).show()
            finish(); return
        }

        val tipo = intent.type.orEmpty()
        if (tipo.startsWith("image/")) {
            @Suppress("DEPRECATION")
            val uri: Uri? = intent.getParcelableExtra(Intent.EXTRA_STREAM)
            if (uri == null) { Toast.makeText(this, "No pude abrir esa imagen", Toast.LENGTH_LONG).show(); finish(); return }
            Toast.makeText(this, "Leyendo el comprobante…", Toast.LENGTH_SHORT).show()
            // Se procesa acá mismo (mientras la app que compartió nos deja leer la imagen) y la pantalla se cierra al terminar
            Thread {
                val ruta = prepararImagen(uri)
                runOnUiThread {
                    if (ruta == null) {
                        Toast.makeText(this, "No pude leer esa imagen. Probá con una captura de pantalla del comprobante.", Toast.LENGTH_LONG).show()
                    } else {
                        val id = UUID.randomUUID().toString()
                        Registro.agregar(this, Registro.Entrada(id, System.currentTimeMillis(), "Comprobante compartido (imagen)", "enviando", "Leyendo el comprobante…"))
                        EnviarWorker.encolarComprobante(this, id, ruta, null)
                        Toast.makeText(this, "Listo: te aviso cuando esté cargado", Toast.LENGTH_SHORT).show()
                    }
                    finish()
                }
            }.start()
        } else if (tipo == "text/plain") {
            val texto = intent.getStringExtra(Intent.EXTRA_TEXT).orEmpty().trim().take(1500)
            if (texto.none { it.isDigit() }) {
                Toast.makeText(this, "Ese texto no parece un comprobante de pago", Toast.LENGTH_LONG).show()
            } else {
                val id = UUID.randomUUID().toString()
                Registro.agregar(this, Registro.Entrada(id, System.currentTimeMillis(), texto.take(300), "enviando", "Leyendo el comprobante…"))
                EnviarWorker.encolarComprobante(this, id, null, texto)
                Toast.makeText(this, "Listo: te aviso cuando esté cargado", Toast.LENGTH_SHORT).show()
            }
            finish()
        } else {
            Toast.makeText(this, "Por ahora solo se pueden compartir imágenes del comprobante", Toast.LENGTH_LONG).show()
            finish()
        }
    }

    /** Baja la imagen a un máximo de 1600 px de lado en JPEG (el servidor acepta hasta 4,5 MB) y devuelve la ruta del archivo temporal. */
    private fun prepararImagen(uri: Uri): String? {
        return try {
            val limites = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, limites) }
            val mayor = maxOf(limites.outWidth, limites.outHeight)
            if (mayor <= 0) return null
            var muestra = 1
            while (mayor / muestra > 3200) muestra *= 2
            val opciones = BitmapFactory.Options().apply { inSampleSize = muestra }
            val original = contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opciones) } ?: return null
            val lado = maxOf(original.width, original.height)
            val bmp = if (lado > 1600) {
                val f = 1600f / lado
                Bitmap.createScaledBitmap(original, (original.width * f).toInt().coerceAtLeast(1), (original.height * f).toInt().coerceAtLeast(1), true)
            } else original
            val destino = File(cacheDir, "comprobante-" + UUID.randomUUID() + ".jpg")
            destino.outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 88, it) }
            if (bmp !== original) bmp.recycle()
            original.recycle()
            if (destino.length() > 4_000_000L) { destino.delete(); null } else destino.absolutePath
        } catch (e: Exception) {
            null
        } catch (e: OutOfMemoryError) {
            null
        }
    }
}
