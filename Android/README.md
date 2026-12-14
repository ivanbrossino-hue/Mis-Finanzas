# Mis Finanzas para Android (APK)

La misma app que se usa en iPhone como PWA (`movil/`), pero instalable en Android como una app de verdad, con
tres cosas que una PWA no puede hacer:

1. **Lee las notificaciones de Mercado Pago** y registra los pagos solo (detector).
2. **Widgets en la pantalla de inicio** (seis, ver abajo).
3. **Abre en una pantalla propia**, sin barra del navegador, con cámara para el QR de los tickets.

**La PWA no cambia ni se reemplaza**: en iPhone se sigue usando igual. La app de Android no tiene una copia de
la interfaz: es un `WebView` que carga `https://ivanbrossino-hue.github.io/Mis-Finanzas/movil/` (`Config.SITIO`).
Cada cambio que se sube a la PWA aparece solo en Android, sin recompilar. Solo se recompila el APK cuando
cambia algo nativo (widgets, detector, puente).

Todo el backend ya existe: es la función `gasto-rapido` de Supabase (ver `docs/REGISTRO-RAPIDO.md`).

## Qué hay adentro

| Archivo | Para qué |
|---|---|
| `MainActivity.kt` | La app: `WebView` con la web, botón atrás, cámara (QR y fotos de tickets), archivos, descargas y vuelta del login con Google. Es el ícono «Mis Finanzas». |
| `Puente.kt` | Lo que la web puede pedirle al celular (`window.MisFinanzasApk`): abrir el login de Google, guardar el código del detector, abrir el detector, refrescar widgets, guardar archivos. Lista corta a propósito. |
| `DetectorActivity.kt` | Pantalla del detector: permisos, código de acceso, modo de registro y registro de lo leído. Se abre desde Ajustes → Atajos del celular de la app. |
| `MpNotificationListener.kt`, `EnviarWorker.kt`, `DeshacerWorker.kt`, `AccionReceiver.kt`, `Avisos.kt`, `Registro.kt` | El detector (ver más abajo). |
| `Widgets.kt`, `Vistas.kt`, `WidgetProviders.kt`, `Resumen.kt`, `RefrescoWorker.kt` | Los widgets. |
| `Config.kt`, `Api.kt`, `Formato.kt` | Ajustes guardados, llamadas HTTP, textos. |

## Widgets

Se agregan desde la pantalla de inicio (mantené apretado un espacio vacío → Widgets → «Mis Finanzas»).

| Widget | Tamaño | Qué muestra |
|---|---|---|
| Te queda este mes | 2×1 | Lo que te queda del mes (verde, rojo si es negativo) y el % de ingresos usado. El ojito oculta el monto. |
| Resumen del mes | 4×2 | Te queda, barra de % usado, ingresos, gastos y deuda total. Botón ⟳. |
| Acciones rápidas | 4×1 | Gasto · Ingreso · Escanear QR · Asistente: abren la app directo en esa acción. |
| Último pago detectado | 2×1 | El último pago de Mercado Pago detectado (registrado / pendiente / deshecho), con **Deshacer** durante 10 minutos. |
| Presupuestos | 4×2 | Las categorías más cerca de pasarse de su tope (barra verde, ámbar desde 75 %, roja desde 100 %). |
| Movimientos y pendientes | 4×3 | Los últimos movimientos del mes y cuántos pagos esperan confirmación. |

**Estilo «Liquid Glass».** Los widgets usan el mismo lenguaje visual que la web: fondo de vidrio translúcido (degradado de luz, borde brillante y línea de brillo arriba), botones de vidrio y barras con degradado, en claro y oscuro (`values/colors.xml` y `values-night/colors.xml`, fondos en `drawable/widget_bg.xml` y `widget_btn.xml`). Android no deja desenfocar lo que hay detrás de un widget ni animarlo, así que el efecto es el vidrio sobre tu fondo de pantalla, sin desenfoque ni movimiento.

**Pantalla de carga.** Al abrir, `VeloCarga.kt` dibuja la pantalla de carga en el mismo estilo «Liquid Glass»: fondo con degradado y brillos que se mueven, el logo en un disco de vidrio con halo, un anillo que gira y el nombre de la app. Usa el tema (claro u oscuro) que la web avisó la última vez (`Puente.tema`), y se va cuando la web avisa que ya se dibujó (`Puente.listo`), sin esperar fotos ni tipografías. En Android 12+ la pantalla del sistema es solo el color de fondo (`carga_fondo`), así empalma sin saltos.

**Pantalla completa (sin franja arriba).** La app se dibuja detrás de la barra de estado y de la de gestos (transparentes). `MainActivity` mide esas barras y se las pasa a la web como `--apk-top` / `--apk-bottom` (también por `Puente.insets()`); la web las usa en `--sa-top` / `--sa-bottom`. El teclado achica la web (padding con el alto del teclado). Los íconos de la barra se ponen oscuros en el tema claro.

**Volver rápido.** La parte de la web que dibuja tiene prioridad alta aunque la app esté en segundo plano (`setRendererPriorityPolicy`), y si Android igual la cierra se arma de nuevo sin cerrar la app (`onRenderProcessGone`). La web recuerda la página y la altura donde estabas (12 horas) y el service worker guarda Chart.js, jsQR, supabase-js y la tipografía, así una apertura en frío no espera a la red.

**Los widgets de Android no son en tiempo real.** Se dibujan desde la última copia guardada del resumen
(`GET /resumen` de `gasto-rapido`) y esa copia se renueva:

* cada 15 minutos (el mínimo que permite Android, y puede demorar con el celular en ahorro de batería);
* al registrarse o deshacerse un pago desde el detector;
* cuando guardás algo en la app (la web avisa por `refrescarWidgets`) y al abrir la app;
* a mano, con el botón ⟳.

Entre consultas hay una separación mínima (3 min las automáticas, 20 s las manuales) porque el código de acceso
tiene un cupo de **60 consultas por hora**, compartido con el detector. Si no hay internet, el widget sigue
mostrando la última copia con un aviso «sin actualizar». Los widgets usan el mismo código de acceso del
detector: **no se ven datos hasta conectar el celular** (paso 4 de abajo).

## Detector de pagos

```
Notificación de Mercado Pago ──► MpNotificationListener ──► EnviarWorker (WorkManager, con reintentos)
                                                                  │  POST /propuesta  {origen:"android-notif", texto}
                                                                  ▼
                                         función gasto-rapido: Claude interpreta el texto
                                         (¿es un pago? monto, comercio, tipo gasto/ingreso, categoría)
                                                                  │
                          ┌───────────────────────────────────────┴───────────────────────────────┐
                    modo híbrido / todo                                                    solo propuestas
              POST /propuesta/:id/confirmar  →  se registra en la app                    queda en "Pendientes"
              (aviso "Pago registrado" + botón Deshacer, 10 min)                          de la app web
```

| Modo | Qué hace |
|---|---|
| **Híbrido** (por defecto) | Registra solo cuando el comercio ya se conoce (lo categorizaste antes en Pendientes). Los nuevos quedan pendientes; la segunda vez ya es automático. Los **ingresos** siempre quedan pendientes. |
| Todo automático | Registra todo con la categoría que sugiere la IA (si no sugiere ninguna, queda pendiente). |
| Solo propuestas | Nada se registra solo. |

El servidor descarta duplicados (misma notificación en menos de 3 minutos), ignora lo que no es un pago
(promociones, códigos, saldos) y permite deshacer durante 10 minutos.

## Instalarla en el celular

1. Pasá `android\salida\MisFinanzas.apk` al celular (OneDrive, cable, Telegram…) y abrilo. Android pide
   permitir «instalar apps desconocidas» para la app desde la que lo abrís. Si ya tenías el «Detector»
   instalado, se actualiza encima y conserva el código de acceso.
2. **Android 13 o más nuevo**: la primera vez, el acceso a notificaciones sale bloqueado («Ajuste
   restringido»). Ajustes → Apps → Mis Finanzas → ⋮ → **Permitir ajustes restringidos**.
3. Abrí la app e iniciá sesión con Google (se abre el navegador y vuelve sola).
4. **Ajustes → Atajos del celular → Conectar un celular**: dentro del APK ya viene en «Android»; al crear el
   código se guarda solo (no hay que copiarlo). Después, botón **Abrir el detector** → activá el acceso a
   notificaciones para «Mis Finanzas» → «Guardar y probar».
5. En el detector: permitir avisos y, **en Xiaomi/HyperOS**, dejar la app con *Inicio automático* y batería
   *Sin restricciones* (si no, el sistema la mata y se pierden pagos).
6. «Enviar pago de prueba» → tiene que aparecer en Pendientes de la app (ignoralo ahí).

### Pasos de configuración que no se hacen desde el celular

* **Supabase → Authentication → URL Configuration → Redirect URLs**: agregar `misfinanzas://auth`. Sin esto el
  login con Google en el APK vuelve con error.
* **Desplegar la función `gasto-rapido` actualizada** (`nube/gasto-rapido/index.ts`, con `verify_jwt` apagado):
  trae la ruta `GET /resumen` que usan los widgets.
* **Subir los cambios de `movil/`** a GitHub Pages: el APK carga la web desde ahí, y los ajustes para el APK
  (login, atajos, `refrescarWidgets`) están en `app.js` / `index.html`.

## Limitaciones conocidas de la versión Android (WebView)

* **Dictado por voz del chat**: `SpeechRecognition` no existe en WebView; el botón del micrófono no anda. El
  chat de texto y la voz de respuesta sí.
* **Notificaciones push de la app web**: no llegan al APK (Web Push no funciona en WebView). Las del detector
  sí (son propias).
* El login con Google necesita el navegador del celular (Google no permite hacerlo dentro de un WebView).
* Si en algún momento se agrega a la web una función nueva que use algo nativo, hay que sumarla al puente.

## Privacidad

* Solo lee notificaciones del paquete `com.mercadopago.wallet` (`Config.PAQUETE_MP`); cualquier otra se
  descarta en la primera línea del listener, sin leerla ni guardarla.
* El texto de cada notificación de Mercado Pago viaja a tu función `gasto-rapido`, que lo manda a Claude
  para interpretarlo (el texto no se guarda en el servidor).
* El código `mfa_…` queda en el almacenamiento privado de la app (`allowBackup=false`: no va a backups).
  Si perdés el celular, revocalo desde la app (Ajustes → Atajos del celular → Revocar).
* La app solo carga su propia web; cualquier otro enlace se abre afuera, en el navegador. La vuelta del login
  (`misfinanzas://auth`) solo se acepta durante los 10 minutos posteriores a haberlo iniciado desde la app.

## Compartir un comprobante (cargar un gasto desde una imagen)

Sirve para lo que Mercado Pago no avisa por notificación (por ejemplo, las transferencias que hacés vos):
en Mercado Pago, después de transferir, tocá **Compartir comprobante** (o sacá una captura y compartila desde
la galería) y elegí **Mis Finanzas: cargar gasto**. La app reduce la imagen, la manda a `gasto-rapido`
(`POST /propuesta` con `imagenBase64`, ya soportado por el servidor: no hay que redesplegar nada), Claude lee
monto, destinatario y fecha, y el gasto se carga solo con la categoría sugerida (aviso con **Deshacer**). Si no
puede leer un pago, avisa y no registra nada. También acepta texto compartido (`text/plain`). No acepta PDF.
Código: `ComprobanteActivity.kt` (recibe y reduce la imagen) + `EnviarWorker.encolarComprobante` (misma cola
con reintentos que el detector). Requiere el celular conectado (código de acceso guardado) y el modo no puede
estar en «Solo propuestas» para que se cargue solo; en ese modo queda pendiente en la app.

## Compilar

Las herramientas (JDK 17, Android SDK, Gradle) viven en `%USERPROFILE%\android-dev`, **fuera de OneDrive**, y
toda la salida de compilación también (por eso `build.gradle.kts` lee `MF_BUILD_DIR`).

```powershell
powershell -ExecutionPolicy Bypass -File android\compilar.ps1
# → android\salida\MisFinanzas.apk
```

Se firma con la clave de debug de esta PC (`%USERPROFILE%\.android\debug.keystore`): mientras compiles siempre
acá, cada versión nueva se instala encima de la anterior sin perder la configuración. Si algún día compilás en
otra PC, desinstalá la app antes de instalar esa versión.

## Si algo falla

* «Falta pegar el código» / 401: el código no está guardado, está revocado o es de otro tipo.
* Widget con «Conectá el celular…» o «Cargando…»: todavía no hay código guardado, o la función `gasto-rapido`
  no tiene la ruta `/resumen` desplegada (el widget muestra el error).
* Widget desactualizado: Android espera como mínimo 15 minutos entre actualizaciones automáticas; el botón ⟳
  fuerza una (con el límite de 20 s).
* No llega nada y el acceso figura activado: Xiaomi/Samsung cierran la app. Revisá el paso 5; como último
  recurso desactivá y reactivá el acceso a notificaciones.
* Quedó «Enviando…» con reintentos: sin internet o el servidor ocupado (reintenta hasta 6 veces con espera
  creciente); si se agotan, avisa y queda marcado como error en el registro.
* Se registró algo mal: botón **Deshacer** del aviso o del widget (10 min) o, después, borrarlo desde el
  Historial de la app.

## Mantenimiento

`Formato.kt` tiene una copia de **solo presentación** de los nombres de categoría. El servidor es quien
decide la categoría: si se agrega una categoría nueva, esta app sigue funcionando (muestra el id) y solo hay
que sumarla ahí para que se vea con tilde y mayúscula.

## Avisos de pagos de Mercado Pago (APK)
`AvisosPagosWorker` (WorkManager, cada 15 min) consulta `GET /resumen` y muestra una notificación nativa por cada pago nuevo
(pendiente de categoría o registrado solo). Al tocarla abre la app en ese pago (`?pendiente=<id>`). Cada pago se avisa una vez;
la primera corrida solo anota lo que ya existía. Es la cota de Android: para avisos instantáneos hace falta Firebase Cloud Messaging.

## Avisos instantáneos (Firebase Cloud Messaging)
1. En [Firebase](https://console.firebase.google.com) creá un proyecto, agregá una app Android con el nombre de paquete `ar.misfinanzas.detector` y bajá `google-services.json`.
2. Copialo a `android/app/google-services.json` (ya no hace falta nada más: el plugin se activa solo si el archivo existe).
3. En Firebase → Configuración del proyecto → Cuentas de servicio → "Generar nueva clave privada": ese JSON va como secreto `FIREBASE_SERVICE_ACCOUNT` en Supabase (Edge Functions → Secrets).
4. Recompilá el APK. Al abrirlo registra su token en el servidor (`POST /fcm`) y desde ahí cada pago nuevo de Mercado Pago llega en segundos. Sin Firebase sigue funcionando la consulta cada 15 min.
