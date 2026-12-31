# Contexto del Proyecto — `metas_encuentro`

## 1. Propósito del Sistema
Aplicación web móvil (**Google Apps Script Web App**) para que un grupo de **15 a 20 adolescentes** de un **Encuentro de Amistad** construyan sus metas con **base bíblica + plan práctico**, guiados paso a paso en una dinámica de sábado.

- Documentación completa de propósito: [docs/Objetivo.md](docs/Objetivo.md)
- Arquitectura técnica y modelo de datos: [docs/arquitectura.md](docs/arquitectura.md)
- Especificación funcional y stack: [docs/funcional_tecnico.md](docs/funcional_tecnico.md)
- Planes ejecutables para agente IDE: [docs/tareas_agente/00_GUIA_EJECUCION.md](docs/tareas_agente/00_GUIA_EJECUCION.md)

---

## 2. Estado Actual del Repositorio
- **Fase**: Implementación completa en `src/` (tareas `01` a `06` ejecutadas y validadas sintácticamente). **Pendiente de despliegue y ejecución única de `inicializarSistema` por el usuario**.
- **Material base**: `docs/bases_metas/` contiene los documentos ministeriales y versículos de referencia (`SIN FE (Bienvenida).jpg`, `TEMA_ METAS.pdf`, `ESQUEMA METAS.pdf`, `VERSÍCULOS SEGÚN ÁREA.pdf`).

---

## 3. Arquitectura Implementada (`src/`)

### Configuración y Manifiesto
- `src/appsscript.json`: Configurado para Web App (`ANYONE_ANONYMOUS`, `USER_DEPLOYING`, V8, zona horaria `Europe/Madrid`) con scopes OAuth para Sheets, Drive (`drive`, `drive.file`) y `script.external_request`.

### Backend (`src/backend/`)
- `Config.js`: Constante `APP_CONFIG` (con `DEFAULT_SPREADSHEET_ID` ya configurado y `DEFAULT_DRIVE_FOLDER_NAME: 'imagen_meta'`), lectura prioritaria de `DRIVE_FOLDER_ID` desde `Config` con respaldo en `ScriptProperties`, caché en ejecución (`getConfigMap_`) y guard `assertAppActive_()` (`APP_CLOSED:` cuando `APP_ACTIVA !== TRUE`).
- `Database.js`: Capa DRY de acceso a Google Sheets con `LockService` (`withScriptLock_`, `readSheetObjects_`, `appendRecord_`, `upsertRecord_`, `ensureSheetHeaders_`, `generateMetaId_`), gestión de `Participantes` y `Metas` (incluyendo `imagen1Url` / `imagen2Url`), y función de configuración inicial `inicializarSistema(spreadsheetId, driveFolderId)`.
- `CatalogoVersiculos.js`: Define `AREAS_METAS` (8 áreas del PDF + `Estudios / Personal`) y `CATALOGO_VERSICULOS` (*Semillas de la Palabra* con su versión personalizada en primera persona) expuestos mediante `getCatalogoVersiculos_()`.
- `BibleService.js`: Normalizador de citas bíblicas en español (`parseBibleReference_`) y consulta en Reina-Valera 1960 vía `UrlFetchApp` (`https://bolls.life/get-text/RV1960/...`) con `CacheService` (`searchVerseRVR1960_`) y respaldo amable ante fallos.
- `DriveService.js`: Localiza/crea `imagen_meta` junto al Spreadsheet padre (`getSpreadsheetParentFolder_`, `getTargetDriveFolder_`), organiza por subcarpeta Nivel 1 `imagen_meta/<Nombre> (<participantId>)/` (`getParticipantDriveFolder_`), nombra archivos con `<Titulo>__<metaId>_img<N>.jpg` y metadatos, limpia imágenes reemplazadas (`trashDriveFileSafe_`), construye URLs (`buildDriveFileUrl_`) y ofrece `migrarImagenesAImagenMeta()`.
- `PdfService.js`: Plantilla HTML A4 tipo Póster / Vision Board imprimible (`buildMetaPdfHtml_`, `getPdfAreaTheme_`, `buildPdfImagesSection_`, `buildPdfStepsHtml_` con rejilla `<table>` de 2 columnas compatible con Apps Script) y generación de PDF Base64 (`generateMetaPdfBase64_`) con nombre `Meta_<Titulo>_-_<Nombre>.pdf`.
- `Main.js`: `doGet()`, `include()`, wrapper uniforme `handleRpc_(requireActive, fn)` y endpoints RPC públicos:
  - `obtenerEstadoInicial(savedParticipantId)`
  - `registrarOParticipante(nombre, existingParticipantId)`
  - `buscarVersiculoRVR1960(query)`
  - `guardarMeta(payload)`
  - `obtenerDetalleMeta(metaId)`
  - `generarPdfMeta(metaId)`

### Frontend (`src/frontend/`)
- `index.html`: Shell responsive mobile-first (`100dvh`, `max-w-xl md:max-w-2xl`, `overflow-x-hidden`, barra inferior `sticky bottom-0` con `safe-area-inset-bottom`, clases 100% Tailwind CSS v3 CDN) con vistas `#view-loading`, `#view-closed`, `#view-welcome`, `#view-home` y `#view-wizard`.
- `styles.html`: Animaciones de transición (`fadeSlideIn`), regla anti-zoom en iOS (`font-size: 16px` en `< 640px`), `.touch-scroll`, `.safe-bottom-pad` y `overflow-x: hidden`.
- `js_state.html`: Estado `AppState`, `createEmptyDraft()`, persistencia de usuario y borrador en `localStorage`.
- `js_api.html`: Wrapper `callServer()` sobre `google.script.run` y objeto `window.Api` con detección automática de `APP_CLOSED:`.
- `js_components.html`: Utilidades `escapeHtml`, `showToast`, `setGlobalLoading`, compresor de imágenes `<canvas>` (`compressImageFile`), `downloadBase64Pdf` (con soporte seguro para iOS Safari), `formatDatePretty`, `showView` y `showClosedScreen`.
- `js_wizard.html`: Flujo completo del wizard de 7 fases (`WIZARD_STEPS`) con rejillas adaptativas, controles anti-zoom (`text-base sm:text-sm`), objetivos táctiles `>= 36px–44px`, `break-words`, Resumen Final editable con título + imágenes al principio, listado "Mis Metas", descarga PDF y cambio de móvil/usuario.

---

## 4. Estructura en Google Sheets (`SPREADSHEET_ID`)
1. `Config`: `['clave', 'valor', 'descripcion']` (`APP_ACTIVA`, `MENSAJE_CIERRE`, `TITULO_ENCUENTRO`, `DRIVE_FOLDER_ID`).
2. `Participantes`: `['participantId', 'nombre', 'fechaRegistro', 'ultimoAcceso']`.
3. `Metas`: `['metaId', 'participantId', 'nombreParticipante', 'area', 'titulo', 'declaracion', 'versiculoCita', 'versiculoTexto', 'versiculoPersonalizado', 'fechaLimite', 'pasosJson', 'imagen1Id', 'imagen2Id', 'oracion', 'estado', 'fechaCreacion', 'fechaActualizacion', 'imagen1Url', 'imagen2Url']`.

---

## 5. Reglas de Despliegue y Puesta en Marcha
- **PROHIBIDO** que los agentes ejecuten `clasp` o `scripts\deploy_completo.ps1`.
- Para testear, subir a GitHub y publicar en Apps Script, el usuario ejecuta manualmente:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1
  ```
- **Inicialización única**: Abrir el editor de Apps Script (`clasp open`) y ejecutar una vez `inicializarSistema("ID_DE_TU_GOOGLE_SHEET", "")` aceptando los permisos OAuth.
- **Cierre al finalizar el sábado**: Cambiar `APP_ACTIVA` a `FALSE` en la pestaña `Config` del Sheet y despublicar la Web App cuando finalice el evento.
