package ar.misfinanzas.detector

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.SweepGradient
import android.graphics.Typeface
import android.os.SystemClock
import android.view.View
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * Pantalla de carga de la app (cubre la web mientras abre). Mismo lenguaje "Liquid Glass" que la web:
 * fondo con degradado y dos brillos que se mueven lento, el logo dentro de un disco de vidrio con un halo
 * que respira, un anillo de carga que gira y el nombre de la app. Sigue el tema que se usó la última vez
 * (claro u oscuro) para que no haya salto de color cuando aparece la web.
 *
 * Todo se dibuja a mano (sin librerías): una sola vista que se redibuja en cada cuadro mientras está visible.
 */
class VeloCarga(ctx: Context, private val claro: Boolean) : View(ctx) {

    private val d = resources.displayMetrics.density
    private val sp = resources.displayMetrics.scaledDensity
    private val logo: Bitmap? = try { BitmapFactory.decodeResource(resources, R.mipmap.ic_launcher) } catch (e: Exception) { null }
    private val inicio = SystemClock.uptimeMillis()
    private var salidaInicio = 0L
    private var alTerminar: (() -> Unit)? = null

    // Colores de cada tema
    private val fondoArriba = if (claro) 0xFFF3F8FA.toInt() else 0xFF0B2E21.toInt()
    private val fondoAbajo = if (claro) 0xFFD9EAE1.toInt() else 0xFF020D08.toInt()
    private val brillo1 = if (claro) 0x5538C7B4 else 0x552DD4BF
    private val brillo2 = if (claro) 0x4434C26A else 0x3D22C55E
    private val textoColor = if (claro) 0xFF0E2A20.toInt() else 0xFFFFFFFF.toInt()
    private val discoArriba = if (claro) 0xD9FFFFFF.toInt() else 0x2EFFFFFF
    private val discoAbajo = if (claro) 0x8CFFFFFF.toInt() else 0x0AFFFFFF
    private val discoBorde = if (claro) 0xF2FFFFFF.toInt() else 0x47FFFFFF
    private val pistaColor = if (claro) 0x1F0E2A20 else 0x24FFFFFF
    private val halo = if (claro) 0x5530C9A8 else 0x662DD4BF

    private val pFondo = Paint(Paint.ANTI_ALIAS_FLAG)
    private val pBrillo = Paint(Paint.ANTI_ALIAS_FLAG)
    private val pHalo = Paint(Paint.ANTI_ALIAS_FLAG)
    private val pDisco = Paint(Paint.ANTI_ALIAS_FLAG)
    private val pBorde = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.2f * d; color = discoBorde }
    private val pPista = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE; strokeWidth = 3.5f * d; strokeCap = Paint.Cap.ROUND; color = pistaColor
    }
    private val pArco = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 3.5f * d; strokeCap = Paint.Cap.ROUND }
    private val pLogo = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val pTitulo = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER; textSize = 25f * sp; color = textoColor
        typeface = Typeface.create("sans-serif", Typeface.BOLD)
        letterSpacing = -0.01f
    }
    private val pSub = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER; textSize = 13.5f * sp; color = textoColor
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }
    private val rect = RectF()
    private var arcoShader: SweepGradient? = null
    private var arcoCx = -1f
    private var arcoCy = -1f

    init {
        isClickable = true   // no deja pasar toques a la web mientras tanto
    }

    /** El logo crece y se disuelve, y la pantalla se desvanece; al final llama a [fin]. */
    fun salir(fin: () -> Unit) {
        if (salidaInicio != 0L) return
        salidaInicio = SystemClock.uptimeMillis()
        alTerminar = fin
        invalidate()
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        pFondo.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), fondoArriba, fondoAbajo, Shader.TileMode.CLAMP)
        arcoShader = null
    }

    override fun onDraw(c: Canvas) {
        val ahora = SystemClock.uptimeMillis()
        val t = (ahora - inicio) / 1000f
        val w = width.toFloat()
        val h = height.toFloat()

        // Salida (0 → 1 en 420 ms)
        val s = if (salidaInicio == 0L) 0f else min(1f, (ahora - salidaInicio) / 420f)
        val alfaTotal = 1f - easeInOut(s)

        // Fondo
        c.drawRect(0f, 0f, w, h, pFondo)
        val mov = sin(t * 0.6f) * 0.05f
        dibujarBrillo(c, w * (0.18f + mov), h * (0.16f - mov * 0.5f), w * 0.85f, brillo1)
        dibujarBrillo(c, w * (0.86f - mov), h * (0.82f + mov * 0.5f), w * 0.9f, brillo2)

        // Entrada del logo (resorte suave) y del texto (sube y aparece)
        val e = min(1f, t / 0.62f)
        val escalaLogo = (0.78f + 0.22f * easeOutBack(e)) * (1f + 0.16f * easeInOut(s))
        val alfaLogo = min(1f, t / 0.3f) * alfaTotal
        val et = max(0f, min(1f, (t - 0.18f) / 0.5f))
        val alfaTexto = easeInOut(et) * (1f - min(1f, s * 1.6f))
        val subidaTexto = (1f - easeInOut(et)) * 14f * d

        val cx = w / 2f
        val cy = h / 2f - 34f * d
        val rDisco = 58f * d
        val rAnillo = 76f * d

        c.save()
        c.scale(escalaLogo, escalaLogo, cx, cy)

        // Halo que respira detrás del disco
        val resp = 0.5f + 0.5f * sin(t * 2.2f)
        val rHalo = (rAnillo + 40f * d) * (0.92f + 0.08f * resp)
        pHalo.shader = RadialGradient(cx, cy, rHalo, intArrayOf(conAlfa(halo, alfaLogo * (0.7f + 0.3f * resp)), 0x00000000), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, rHalo, pHalo)

        // Disco de vidrio
        pDisco.shader = LinearGradient(cx - rDisco, cy - rDisco, cx + rDisco, cy + rDisco,
            conAlfa(discoArriba, alfaLogo), conAlfa(discoAbajo, alfaLogo), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, rDisco, pDisco)
        pBorde.alpha = (255 * alfaLogo * (Color_alpha(discoBorde) / 255f)).toInt()
        c.drawCircle(cx, cy, rDisco, pBorde)

        // Logo
        logo?.let {
            val lado = 74f * d
            rect.set(cx - lado / 2, cy - lado / 2, cx + lado / 2, cy + lado / 2)
            pLogo.alpha = (255 * alfaLogo).toInt()
            c.drawBitmap(it, null, rect, pLogo)
        }

        // Anillo de carga: pista tenue + arco con degradado que gira y se estira
        pPista.alpha = (Color_alpha(pistaColor) * alfaLogo).toInt()
        c.drawCircle(cx, cy, rAnillo, pPista)
        if (arcoShader == null || arcoCx != cx || arcoCy != cy) {
            arcoShader = SweepGradient(cx, cy,
                intArrayOf(0x002DD4BF, 0xFF2DD4BF.toInt(), 0xFF4ADE80.toInt(), 0xFF4ADE80.toInt()),
                floatArrayOf(0f, 0.28f, 0.6f, 1f))
            arcoCx = cx; arcoCy = cy
        }
        pArco.shader = arcoShader
        pArco.alpha = (255 * alfaLogo).toInt()
        val giro = (t * 300f) % 360f
        val barrido = 50f + 150f * (0.5f + 0.5f * sin(t * PI.toFloat() / 0.95f))
        rect.set(cx - rAnillo, cy - rAnillo, cx + rAnillo, cy + rAnillo)
        c.save()
        c.rotate(giro - 90f, cx, cy)
        c.drawArc(rect, 0f, barrido, false, pArco)
        c.restore()

        c.restore()

        // Nombre y leyenda
        val yTitulo = cy + rAnillo + 54f * d + subidaTexto
        pTitulo.alpha = (255 * alfaTexto).toInt()
        c.drawText("Mis Finanzas", cx, yTitulo, pTitulo)
        val parpadeo = 0.5f + 0.18f * sin(t * 2.6f)
        pSub.alpha = (255 * alfaTexto * parpadeo).toInt()
        c.drawText("Preparando tus números…", cx, yTitulo + 26f * d, pSub)

        alpha = alfaTotal
        if (s >= 1f) {
            val fin = alTerminar
            alTerminar = null
            fin?.invoke()
        } else {
            postInvalidateOnAnimation()
        }
    }

    private fun dibujarBrillo(c: Canvas, x: Float, y: Float, r: Float, color: Int) {
        pBrillo.shader = RadialGradient(x, y, r, intArrayOf(color, color and 0x00FFFFFF), null, Shader.TileMode.CLAMP)
        c.drawCircle(x, y, r, pBrillo)
    }

    private fun conAlfa(color: Int, f: Float): Int {
        val a = (Color_alpha(color) * f.coerceIn(0f, 1f)).toInt()
        return (a shl 24) or (color and 0x00FFFFFF)
    }

    @Suppress("FunctionName")
    private fun Color_alpha(color: Int): Int = (color ushr 24) and 0xFF

    private fun easeInOut(x: Float): Float = if (x < 0.5f) 2f * x * x else 1f - (-2f * x + 2f).let { it * it } / 2f

    private fun easeOutBack(x: Float): Float {
        val c1 = 1.4f
        val c3 = c1 + 1f
        val y = x - 1f
        return 1f + c3 * y * y * y + c1 * y * y
    }
}
