# Especificación Funcional y Técnica — Metas Encuentro

## 1. Stack Tecnológico Seleccionado

| Capa | Tecnología | Justificación |
| :--- | :--- | :--- |
| **Plataforma / Runtime** | **Google Apps Script (V8)** | Hosting gratuito dentro del ecosistema Google, integración nativa con Sheets, Drive, `UrlFetchApp` y generación de PDF sin servidor externo. |
| **Despliegue / CI Local** | **CLASP + PowerShell (`deploy_completo.ps1`)** | Validación sintáctica automática con Node.js (`vm.Script`), control de versiones en GitHub y despliegue controlado en `/dev` y `/exec`. |
| **Base de Datos** | **Google Sheets (`SpreadsheetApp`)** | Accesible directamente por el líder como hoja de cálculo para revisar, filtrar y preparar la futura vista admin. |
| **Almacenamiento Multimedia** | **Google Drive (`DriveApp`)** | Evita el límite de 50.000 caracteres por celda en Sheets y permite conservar hasta 2 imágenes nítidas por meta. |
| **Frontend UI** | **HTML5 + Tailwind CSS (CDN)** | Desarrollo ágil, diseño juvenil mobile-first, sin paso de build complejo (totalmente compatible con `HtmlService`). |
| **Lógica Frontend** | **Vanilla JavaScript (ES6+ modular)** | Cero dependencias pesadas, carga instantánea en móviles con datos limitados, código claro para IA y humanos. |
| **Generación de PDF** | **HTML Template + `Utilities.newBlob(...).getAs(MimeType.PDF)`** | Renderizado nativo en backend Apps Script con control total del diseño A4 vertical (incluyendo imágenes embebidas), sin fallos de `window.print()` en móviles iOS/Android. |
| **Buscador Bíblico** | **API Pública RVR1960 vía `UrlFetchApp` + `CacheService`** | Permite buscar cualquier versículo en Reina-Valera 1960 desde el servidor evitando problemas de CORS en el navegador, con caché de 6 horas y respaldo manual. |

---

## 2. Permisos y Manifiesto (`src/appsscript.json`)

Permisos OAuth requeridos para cubrir todas las capacidades:

```json
{
  "timeZone": "Europe/Madrid",
  "dependencies": {},
  "webapp": {
    "access": "ANYONE_ANONYMOUS",
    "executeAs": "USER_DEPLOYING"
  },
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.container.ui",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/script.scriptapp"
  ]
}
```

- **Nota de despliegue**: Al ejecutarse como `USER_DEPLOYING` con acceso `ANYONE_ANONYMOUS`, los adolescentes **no necesitan iniciar sesión con cuenta de Google** para usar la aplicación ni para subir imágenes o generar PDFs.

---

## 3. Detalles Técnicos por Componente

### 3.1. Configuración Inicial (`Config.js` + `ScriptProperties`)
- `SPREADSHEET_ID`: ID del Google Sheet proporcionado por el líder, guardado en `PropertiesService.getScriptProperties()` (o constante centralizada configurable desde `inicializarSistema(spreadsheetId, driveFolderId)`).
- `DRIVE_FOLDER_ID`: ID de la carpeta de Drive donde se guardan las imágenes (si no se especifica, `inicializarSistema()` crea automáticamente una carpeta `"Metas_Encuentro_Imagenes"` en el Drive del líder y guarda su ID en `Config` y `ScriptProperties`).
- **Interruptor de cierre (`APP_ACTIVA`)**:
  - Leído en `obtenerEstadoInicial()` y verificado también al principio de `guardarMeta()` y `registrarParticipante()` para que nadie pueda enviar datos por RPC si el líder ya cerró el sábado.

### 3.2. Capa de Datos (`Database.js`)
Principios **DRY** y **Clean Code**:
- Helper `getSpreadsheet_()` con caché en memoria por ejecución (`let cachedSs = null`).
- Helper `readSheetObjects_(sheetName)`: lee el rango de datos en **una sola llamada** `getDataRange().getValues()` y mapea filas a objetos usando la fila 1 como cabeceras.
- Helper `upsertRowByKey_(sheetName, keyCol, keyVal, recordObj)`: protegido con `LockService.getScriptLock().waitLock(15000)` para actualizar o insertar sin condiciones de carrera.
- Cero llamadas `getValue()`/`setValue()` dentro de bucles.

### 3.3. Catálogo de Versículos y Buscador Bíblico (`CatalogoVersiculos.js` + `BibleService.js`)
1. **Catálogo pre-cargado (`CatalogoVersiculos.js`)**:
   - Contiene los versículos de las **8 áreas** de [VERSÍCULOS SEGÚN ÁREA.pdf](bases_metas/VERSÍCULOS%20SEGÚN%20ÁREA.pdf):
     1. `Salud Divina` (8 versículos)
     2. `Prosperidad` (9 versículos)
     3. `Ministerio y Encuentro` (4 versículos)
     4. `Amor Incondicional y Perdón` (4 versículos)
     5. `Fe y Crecimiento Espiritual` (8 versículos)
     6. `Familia Bendita` (8 versículos)
     7. `Semillas de Salvación` (8 versículos)
     8. `Conexión con los Dones (Padres Espirituales)` (4 versículos)
   - Además se incluye el área `Estudios / Personal` (mencionada en [TEMA_ METAS.pdf](bases_metas/TEMA_%20METAS.pdf)), con versículos sugeridos de sabiduría/esfuerzo o libre búsqueda.
   - Cada entrada tiene `{ id, area, cita, texto, personalizado }`.
2. **Buscador RVR1960 (`BibleService.js`)**:
   - **Normalizador de citas**: Convierte entradas humanas como `"filipenses 4:13"`, `"Fil 4.13"`, `"1 juan 5:14"`, `"salmo 23:1-3"` al código numérico estándar de libro bíblico (1–66), capítulo y versículo/rango.
   - **Fuente de datos**: Petición `UrlFetchApp.fetch()` con `muteHttpExceptions: true` hacia la API pública gratuita `https://bolls.life/get-text/RV1960/{bookNum}/{chapter}/` (devuelve todos los versículos del capítulo en RVR1960 sin necesidad de API Key) filtrando el versículo o rango solicitado, y limpiando etiquetas HTML (`<[^>]+>`) si las hubiera.
   - **Caché**: `CacheService.getScriptCache()` almacena el capítulo/cita durante 21.600 s (6 horas) para respuestas instantáneas si varios chicos buscan el mismo pasaje.
   - **Respaldo resiliente**: Si la cita no se reconoce o la API externa falla temporalmente, el servidor devuelve `{ ok: false, motivo }` con un mensaje amable y el frontend habilita de inmediato el campo de texto para pegar o escribir el versículo manualmente sin bloquear al usuario.

### 3.4. Gestión y Compresión de Imágenes (`js_components.html` + `DriveService.js`)
- **En Frontend (`compressImageToBase64`)**:
  - Acepta `image/*` desde `<input type="file" accept="image/*" multiple>`.
  - Máximo **2 imágenes por meta**.
  - Redimensiona proporcionalmente en `<canvas>` a un máximo de `960px` en su lado mayor y exporta como `image/jpeg` con calidad `0.78`.
  - Resultado típico: **70 KB – 180 KB** por imagen (muy por debajo de los límites de `google.script.run` y veloz en 4G).
- **En Backend (`DriveService.js`)**:
  - Decodifica el Base64 (`Utilities.base64Decode`), crea el archivo dentro de `DRIVE_FOLDER_ID` con nombre `meta_<metaId>_<1|2>.jpg` y devuelve `{ fileId, dataUrl }`.
  - Para mostrar imágenes existentes al editar una meta o generar el PDF, `DriveService` lee el blob por `fileId` y genera el `data:image/jpeg;base64,...` de forma segura sin exponer permisos públicos en Drive.

### 3.5. Reconocimiento de Participante y Autoguardado (`js_state.html`)
- **`localStorage` clave `metas_encuentro_user`**: guarda `{ participantId, nombre }`.
  - Al recargar o volver a abrir la web en el mismo móvil, valida el `participantId` contra la lista actual de `Participantes` y entra directo sin pedir nombre.
  - Si cambia de móvil, el botón *"¿Ya entraste desde otro móvil?"* le permite seleccionar su nombre de la lista cargada desde Sheets y vincula ese nuevo móvil a su `participantId`.
- **`localStorage` clave `metas_encuentro_draft`**: guarda el progreso del wizard en curso (excepto archivos muy pesados o manteniendo miniaturas ligeras) para proteger contra cierres accidentales del navegador móvil. Se limpia al guardar la meta.

### 3.6. Generación de PDF Imprimible (`PdfService.js`)
- Construye un documento HTML A4 vertical (`@page { size: A4; margin: 14mm; }`) limpio, moderno e imprimible (tinta amigable con fondo claro y acentos de color):
  1. Cabecera con insignia del *Encuentro de Amistad*, **Área**, **Título de la Meta** y nombre del joven.
  2. **Imágenes de visualización (1 o 2)** justo debajo del título (en rejilla de 1 o 2 columnas con bordes redondeados).
  3. Tarjeta destacada: **Declaración de Fe (en tiempo presente)**.
  4. Tarjeta bíblica: **Cita + Texto bíblico + Confesión personalizada** (si existe).
  5. Meta temporal: **Fecha límite** + **Lista numerada de pasos mensuales** con checkbox visual `[ ]` para que pueda ir marcándolos en papel.
  6. Caja de cierre: **Oración personal**.
- Convierte con `Utilities.newBlob(html, 'text/html', nombreArchivo).getAs(MimeType.PDF)` y devuelve `{ fileName, base64 }` al frontend.
- El frontend convierte el Base64 a `Blob('application/pdf')` y dispara la descarga directa (`a.download = fileName`) compatible con Android Chrome e iOS Safari.

### 3.7. Reglas de Calidad y Compatibilidad con `deploy_completo.ps1`
1. **Validación Node (`vm.Script`)**:
   - Evitar sintaxis no soportada o scripts rotos en bloques `<script>` de archivos `.html`.
   - Toda etiqueta `<script>` y `<style>` en cualquier `.html` debe estar balanceada en ese mismo archivo.
2. **Clean Code y DRY**:
   - Prohibido duplicar lógica de lectura/escritura de Sheets, llamadas `google.script.run` o renderizado de tarjetas.
   - Prohibido dejar variables declaradas sin usar o `console.log` de depuración.
3. **Prohibición de despliegue automático**:
   - Ningún agente ejecuta `clasp` ni `deploy_completo.ps1`. El usuario ejecuta manualmente:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1
     ```
