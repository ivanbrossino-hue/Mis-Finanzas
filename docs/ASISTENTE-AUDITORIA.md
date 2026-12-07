# Mis Finanzas AI — Auditoría del asistente (Etapa 1)

Estado al inicio del rediseño. Todo lo de abajo está verificado leyendo el código; nada se asumió.

## Dónde vive cada cosa

| Pieza | Archivo | Qué hace |
|---|---|---|
| Overlay del asistente (3 vistas: voz, elegir voz, chat) | `movil/index.html` (`#chatBack`, `#vConv`, `#vElegir`, `#chatPanel`) | Estructura |
| Chat: envío, respuesta en stream, aplicar cambios, deshacer, historial | `movil/app.js` (~370–1300) | Lógica de chat + registro de gastos |
| Pantalla de voz, reproductor de audio, elección de voz | `movil/asistente.js` (586 líneas) | Capa de voz sobre el chat; habla con `app.js` por `window.MisFinanzas` / `window.MFAsis` |
| Orbe animado (CSS) | `movil/styles.css` (`.cwrap`, 3 estados: `idle`, `escuchando`, `hablando`) | Avatar actual |
| Edge Function del chat | `nube/chat-ia/index.ts` (1149 líneas) | Auth JWT → Gemini → Claude → OpenRouter → Groq; salida NDJSON por stream (`d`, `frase`, `fin`, `error`) |
| Texto a voz | `nube/tts/index.ts` (ElevenLabs) | **Escrita, no desplegada** según CLAUDE.md → hoy suena la voz del navegador |
| Lectura de tickets (visión) | `nube/leer-ticket/index.ts` | Único backend que hoy recibe imágenes (NVIDIA NIM) |

## Hallazgos que condicionan el rediseño

1. **Persistencia de conversaciones.** Se guardan dentro de `estado.chats[]`, que viaja en `proyectos.data` (JSON del proyecto completo). Consecuencias:
   - No hay tabla de conversaciones: no hay RLS por conversación.
   - **Todos los miembros del proyecto (dueño/editor/lector) ven las conversaciones de los demás**, porque comparten `proyectos.data`.
   - Tope: 30 conversaciones × 150 mensajes. No hay renombrar ni eliminar individual.
   - El `estado` completo se reescribe en cada mensaje (sin control de concurrencia real: gana el último).
   - Para cumplir "cada conversación pertenece al usuario autenticado" hace falta **una tabla nueva con RLS por `user_id`** (SQL que se pega a mano en Supabase).
2. **Chat y voz ya comparten sesión** (`chatHistorial` / `chatSesionId`): la voz llama a `MF.enviarMensaje`, así que el contexto ya es único. Falta no perderlo al cambiar de vista.
3. **Audio automático en el chat de texto: hoy SÍ ocurre.** `chatVozActivada` está en `true` por defecto y `chatHablar()` lee cada respuesta del chat. Va contra la regla del pedido: hay que atar el audio solo al modo voz.
4. **Micrófono = Web Speech API del navegador** (`es-AR`): no existe en Safari/iOS (hoy se oculta el botón). No da nivel de volumen; para ondas reactivas hace falta además `getUserMedia` + `AnalyserNode`. "Interrumpir hablando" (barge-in) con Web Speech es frágil por el eco del propio audio; se resuelve con `getUserMedia` con `echoCancellation` + detección de nivel.
5. **Stream real ya existe** (NDJSON). Se puede mostrar texto vivo y habilitar "Detener" con `AbortController` (hoy no hay). "Regenerar" exige tener en cuenta que una respuesta pudo aplicar cambios (gastos, deudas…): se deshace con la foto `snap` antes de regenerar.
6. **Markdown: no existe.** El prompt prohíbe markdown y la UI escapa HTML. Para tablas/negritas/tarjetas hay que (a) renderizar un subconjunto seguro en cliente y (b) cambiar el prompt del modo texto. En modo voz el prompt debe seguir sin markdown.
7. **Tarjetas y gráficos:** hoy solo la tarjeta de "gasto anotado". Los datos para tarjetas de resumen/comparación ya están calculados en el contexto (`rankingCategorias`, `variacionVsMesAnterior`, `proyeccionFinDeMes`), así que se pueden dibujar desde datos reales, sin que la IA invente números.
8. **Adjuntos: el backend del chat es solo texto.** `chat-ia` no acepta archivos. Lo que se puede hacer realmente:
   - Imágenes y PDF: Gemini y Claude los aceptan en línea; requiere cambiar `chat-ia` (límite de tamaño, tipos) y es compatible con la arquitectura.
   - CSV / Excel: se leen en el cliente y se mandan como texto (sin cambios de modelo).
   - DOCX y "documentos" genéricos: sin integración hoy → no se mostrarían como funcionales.
9. **Selector de modelo (Rápido / Equilibrado / Avanzado) del diseño:** hoy el modelo se fija con secretos del servidor (`GEMINI_MODEL`, etc.). Se puede exponer como preferencia que `chat-ia` mapea a modelos reales; requiere deploy.
10. **Avatar:** hoy hay un orbe CSS con 3 estados y `chat-logo.png`. Faltan Thinking (capas de cristal) y Muted, y reactividad al volumen.
11. **Seguridad:** la API key de Supabase del cliente es la pública (por diseño); las de IA están solo como secretos de la Edge Function. No se toca.
12. **Caché/PWA:** cada cambio exige subir `CACHE_VERSION` en `sw.js` y los `?v=` de `index.html`.

## Archivos que se tocarían

- Frontend: `movil/index.html`, `movil/styles.css`, `movil/app.js` (solo el bloque del asistente), `movil/asistente.js`, `movil/sw.js`; archivos nuevos en `movil/` para avatar, markdown y adjuntos.
- Backend (se pega a mano): `nube/chat-ia/index.ts` (adjuntos, modo, prompt), SQL nuevo para conversaciones (si se elige tabla), `nube/tts` (despliegue).
- No se toca: lógica financiera, login, resto de páginas, `datos-iniciales.js`.
