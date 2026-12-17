# REPULSE | Gym Tracker

Beta de evaluación v0.11.0. Aplicación estática local-first en español, gratuita y sin backend. [Abrir REPULSE](https://juanjogamero.github.io/repulse-gym-tracker/).

## Código
- index.html y styles.css: estructura e interfaz.
- catalog.js: ilustraciones y fichas originales (262 ejercicios, revisión técnica pendiente).
- core.js: validación, estadísticas y lógica pura.
- storage.js: persistencia, detección de conflictos y copias.
- app.js: flujos de aplicación.
- sw.js, register.js, manifest.webmanifest: PWA.
- tests/: regresión Node y navegador.

## Pruebas
Node 22: `node --test tests/core.test.cjs`. Para ejecutar navegador: `npm install --no-save --package-lock=false playwright@1.51.1`, `npx playwright install chromium webkit` y `node tests/browser.cjs`. CI ejecuta pruebas antes de publicar main.

## Datos
Se conservan origen, claves, IDB repulse-local/state/current y esquema 2. La revisión de escritura es un campo adicional compatible. IndexedDB es prioritaria, localStorage es espejo/respaldo. Conflictos detectados detienen guardados: exportar cambios sin guardar y cerrar/reabrir. No hay sincronización entre dispositivos ni cifrado adicional. No subir copias, fotos, datos privados ni credenciales al repositorio.

## Estado
Beta; pendiente validación manual de actualización, estrés de cuota, otros dispositivos, accesibilidad y revisión de precisión técnica de cada ejercicio. La PWA no es garantía de copia remota. Conserva copias de seguridad independientes.

## Recursos visuales
Exercise data by [RepDB (repdb.co)](https://repdb.co), [Free Tier License v1.0](https://github.com/RepDB/exercise-dataset/blob/main/LICENSE-DATA.md). 34 fichas seleccionadas, 64 WebP integrados exclusivamente para uso dentro de REPULSE. No se ofrece la base de datos como descarga independiente ni API. Los otros 228 ejercicios conservan sus esquemas originales. Clasificación muscular orientativa por familias, no validación profesional. No se utilizan animaciones premium ni derivados generativos de RepDB.

## Diseño 0.10
Interfaz móvil con jerarquía de acciones, navegación inferior con estado activo, campos numéricos de 46 px, listas compactas, buscador de ejercicios al editar rutinas y confirmación de eliminación de series completadas. Sin cambios en esquema ni origen. Referencia funcional: https://www.hevyapp.com/features/track-workouts/; diseño propio, sin copiar recursos.

### v0.10.1 — renovación visual del catálogo
193 nuevas referencias específicas de RepDB y Open Exercise Illustrations (CC0 1.0), seleccionadas por variante y equipo; 34 fichas RepDB previas conservadas. Recursos originales, no derivados mediante IA. Fuentes, revisiones y correspondencia en media-sources.json. Los archivos WebP se preparan en CI con `node scripts/build-exercise-images.cjs` (Node 22, conexión necesaria únicamente para esta compilación), se sirven desde el propio dominio y se cachean para uso offline. Antes de probar localmente ejecutar ese mismo comando. Se mantienen los esquemas provisionales para las variantes sin correspondencia específica y se indica la renovación pendiente. Las imágenes son orientativas y requieren revisión profesional de técnica; no equivalen a validación clínica. Sin cambios en los identificadores, almacenamiento ni datos personales.

### v0.10.2 — color y actualización
240 de 262 referencias detalladas; 22 esquemas pendientes. 13 nuevas correspondencias, tres fuentes CC0 sustituidas por RepDB para reducir variación; se mantiene la distinción de ejercicios con IDs propios aunque dos movimientos sean equivalentes. Presentación monocromática en catálogo, rutina y ficha; fotos personales intactas. Open Exercise Art / Alex Mollard: https://github.com/AlexMollard/Open-Exercise-Art, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/, SVG originales con hash fijado, presentación monocromática, licencia de las ilustraciones conservada. Las ilustraciones de las distintas fuentes no tienen todavía idéntica anatomía artística. Versión visible desde atributo data-version y aviso de actualización sin recarga forzada; activación de caché solo tras descarga completa, guardado confirmado antes de recargar. Sin cambios en esquema, origen ni claves.
### v0.11.0 — rediseño móvil
Referencia de patrones UX: Symmetry (https://apps.apple.com/us/app/symmetry-ai-gym-workout-log/id6474446718) y análisis de flujos https://screensdesign.com/apps/symmetry-ai-gym-workout-log/. Diseño propio REPULSE, sin copiar marca, imágenes ni recursos. Inicio con semana real, rutina planificada y actividad, rutinas con miniaturas, entrenamiento con series juntas, opciones avanzadas agrupadas y reanudación persistente; fichas con guía, historial y alternativas. Paleta carbono neutral, lima de identidad, superficies y jerarquía tipográfica. Conserva funcionalidades, IDs, origen y esquema 2, así como catálogo de v0.10.2 (22 dibujos provisionales pendientes).
### v0.12.0 — entrenamiento guiado
Inspiración visual en las capturas públicas de Symmetry: pantalla de sesión centrada en un ejercicio, referencia grande con selección de posiciones reales, selector horizontal de ejercicios, progreso de series y vista de lista alternativa; rutinas compactas con mapa muscular orientativo basado en los grupos existentes. Se conservan acciones y almacenamiento, identidad R/lima, catálogo y modo claro. Sin copiar recursos de Symmetry ni simular vídeos. Fuentes: https://screensdesign.com/apps/symmetry-ai-gym-workout-log/ y https://apps.apple.com/us/app/symmetry-gym-workout-tracker/id6474446718. Pendiente revisión visual física y 22 imágenes provisionales.
### v0.13.0 — inicio sin plantillas y guardado automático
Instalación limpia sin rutinas ni sesiones de muestra. Migración única elimina solo las dos plantillas originales sin modificaciones, uso, sesión activa o planificación; conserva rutinas del usuario e historial. Marcador `starterCleanup` en el esquema 2, sin cambiar claves ni origen. Guardado automático en IndexedDB con espejo local cuando es viable, solicitud de persistencia durante interacción real y estado de guardado visible. Exportación/restauración opcional en Ajustes > Datos y privacidad > Opciones de recuperación. No existe cuenta ni sincronización remota: limpiar almacenamiento o cambiar de dispositivo puede perder datos. La protección persistente depende del navegador. Se mantienen los fallos de guardado visibles.

### v0.14.0 — vídeos de técnica (candidata)
30 referencias MP4 específicas, 28 ejercicios existentes y dos nuevos (curl martillo en banco predicador y remo en T con apoyo de pecho; 264 entradas). Fuente: https://github.com/namnq/workout-free-videos/tree/v2.0.0, CC0 1.0 (la declaración incluye los vídeos); hashes y tamaños fijados en la compilación, archivos servidos desde el propio dominio. Vídeo en la guía y desde entrenamiento activo, reproducción manual, sin audio y en bucle. Las ilustraciones se mantienen; 234 ejercicios sin vídeo específico se señalan como pendientes. No se descargan todos los vídeos en la instalación offline; se requiere conexión para la primera reproducción. Correspondencia basada en metadatos de fuente; revisión técnica visual y reproducción en móvil real pendientes. Sin modificación de IDs existentes, claves, esquema ni datos personales.

### v0.15.0 — segunda ampliación audiovisual (candidata)
37 vídeos asociados, 265 ejercicios, 228 sin vídeo. Nuevas correspondencias: dominadas pronas (demostración agarre ancho), pájaros en polea (polea baja), gemelos en prensa (45°) y nuevo press con mancuernas sobre fitball (CC0, Gym Exercise Videos v2.0.0); press de banca y extensión de cuádriceps sentada, Your Move, CC BY-SA 4.0, archivos de Wikimedia Commons; extensión lumbar en máquina, CDC, dominio público estadounidense, Wikimedia Commons. Atribución, enlaces a autor, archivo y licencia en ficha. Se conservan las licencias de los vídeos de Commons convertidos a MP4 sin audio; hash SHA-1 y tamaño del original fijados, sin alteración de la secuencia visual. Requiere ffmpeg y ffprobe además de Node 22 para compilar; se verifica vídeo H.264, duración y dimensiones mediante ffprobe. Sigue pendiente reproducción efectiva en iPhone, revisión profesional y cobertura completa. Sin cambios en IDs anteriores, esquema ni origen.

### v0.16.0 — experiencia de gimnasio (candidata)
Ficha compartida de guía, historial y alternativas desde entrenamiento; sustitución segura sin perder series completadas; espaciado y opciones plegables; esquema de agarre vectorial original revisado (no fotografía); cardio continuo en minutos con segundos almacenados, sin migración; estimación energética según peso e intensidad, opción para calcular sesiones sin estimación y kcal en historial; aviso de descanso mediante Web Audio y vibración si el navegador lo permite, no garantizado con iOS bloqueado; mensaje diario local al abrir la app. Push diario con app cerrada pendiente de proyecto y configuración segura de Supabase. Se conservan 265 ejercicios y 37 vídeos, IDs, origen y esquema 2. QA pendiente.

### v0.17.0 — Web Push voluntario
Ajustes permite habilitar push, enviar prueba, confirmar recepción y activar motivación diaria a las 17:30 Europe/Madrid, pausar o desactivar. El SW muestra notificaciones y abre la aplicación. La API Supabase conserva exclusivamente la suscripción y hash de un token aleatorio por dispositivo, con RLS sin acceso público. No se envían entrenamientos. Cron solo llama al servicio cuando existe una suscripción confirmada. La prueba física en iPhone sigue siendo obligatoria; requiere PWA instalada e iOS 16.4+. Máximo tres pruebas diarias, 100 dispositivos inicialmente. No se promete entrega exacta ni en modo concentración. Candidata pendiente de CI.

### Motivación diaria — catálogo v2 (365 días)
365 frases originales de REPULSE. Cada suscripción conserva una posición exclusiva entre 365, asignada en la base de datos. En el día civil Europe/Madrid se calcula una permutación determinista; dos suscripciones con posiciones diferentes no comparten frase en la misma fecha, y cada posición recorre las 365 frases una vez en 365 días consecutivos. Los días pausados o sin recepción se saltan, no se reenvían; tras 365 días empieza un ciclo nuevo. Los mensajes de prueba no consumen el ciclo. No requiere actualizar la PWA ni volver a conceder permisos. Se mantiene horario 17:30 y confirmación de recepción previa, sin API externa ni datos de entrenamiento.

Catálogo v3: emoji temático al final de las 365 frases y en la prueba push. Se preserva el orden y las posiciones existentes; no requiere actualización de cliente.
