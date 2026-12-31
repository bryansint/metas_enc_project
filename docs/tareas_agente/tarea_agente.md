# 📋 Plan de Implementación: Enrutamiento a `imagen_meta` (Nivel 1), Asociación Usuario/Meta y URLs en Sheets

## 1. Contexto y Objetivo
- **Qué se busca resolver**:
  1. Dejar de guardar imágenes en la carpeta raíz por defecto (`Metas_Encuentro_Imagenes`) y enrutarlas automáticamente dentro de la carpeta **`imagen_meta`** que vive junto al Google Sheet `bbdd_project_metas` (carpeta `APP ENCUENTRO > METAS`).
  2. Organizar las imágenes dentro de `imagen_meta` con estructura de **Nivel 1 por participante** (`imagen_meta / <Nombre> (<participantId>) / <Titulo_Meta>__<metaId>_img<1|2>.jpg`) y metadatos en la descripción del archivo en Drive.
  3. Añadir las columnas **`imagen1Url`** e **`imagen2Url`** al final de la pestaña `Metas` del Sheet para abrir las imágenes en un clic desde Excel/Sheets, actualizando automáticamente las cabeceras si la hoja ya existía.
  4. Limpiar imágenes antiguas si se reemplazan/eliminan al editar una meta, y ofrecer una función de migración puntual para mover la foto de prueba actual desde `Metas_Encuentro_Imagenes` a `imagen_meta` y archivar la carpeta raíz vacía.
- **Reglas de negocio afectadas**:
  - `Config.js` (nombre de carpeta por defecto, cabeceras de `Metas` y prioridad de `getDriveFolderId_`).
  - `Database.js` (sincronización automática de cabeceras nuevas en hojas existentes, `generateMetaId_`, mapeo/guardado de `imagen1Url` / `imagen2Url`, actualización de `DRIVE_FOLDER_ID` en `Config` al inicializar).
  - `DriveService.js` (detección automática de `imagen_meta` al lado del Spreadsheet, subcarpeta Nivel 1 por usuario, nombrado descriptivo con meta y usuario, limpieza al reemplazar y migración desde carpeta raíz).
  - `Main.js` (`guardarMeta` genera `metaId` antes de subir a Drive para asociar archivos y guarda `imagen1Url` / `imagen2Url`).

## 2. Archivos Afectados
- `src/backend/Config.js` (Modificar)
- `src/backend/Database.js` (Modificar)
- `src/backend/DriveService.js` (Modificar)
- `src/backend/Main.js` (Modificar)
- `contexto.md` (Actualizar esquema de `Metas` y comportamiento de `DriveService`)

## 3. Instrucciones Paso a Paso para el Agente Ejecutor

### Paso 1: Actualizar `src/backend/Config.js`
- **Ubicación**: `APP_CONFIG` y `getDriveFolderId_()` (aprox. líneas 13-69).
- **Acción**:
  1. En `APP_CONFIG.HEADERS.Metas`, añadir `'imagen1Url'` y `'imagen2Url'` **al final del array** (después de `'fechaActualizacion'`), para no desplazar ninguna columna existente A–Q.
  2. Cambiar `DEFAULT_DRIVE_FOLDER_NAME` de `'Metas_Encuentro_Imagenes'` a `'imagen_meta'`, y añadir `LEGACY_DRIVE_FOLDER_NAME: 'Metas_Encuentro_Imagenes'`.
  3. En `getDriveFolderId_()`, invertir la prioridad para que la pestaña `Config` mande sobre `ScriptProperties`:
     ```javascript
     function getDriveFolderId_() {
       const configMap = getConfigMap_();
       const sheetFolderId = String(configMap.DRIVE_FOLDER_ID || '').trim();
       if (sheetFolderId) {
         return sheetFolderId;
       }
       const props = PropertiesService.getScriptProperties();
       return (props.getProperty('DRIVE_FOLDER_ID') || '').trim();
     }
     ```

### Paso 2: Actualizar `src/backend/Database.js`
- **Ubicación**:
  - `getOrCreateSheet_()` (líneas 23-35)
  - `mapRowToMeta_()` (líneas 312-332)
  - `saveMetaRecord_()` (líneas 371-438)
  - `inicializarSistema()` (líneas 448-497)
- **Acción**:
  1. **Sincronización segura de cabeceras nuevas (`ensureSheetHeaders_`)**:
     Crear helper pequeño llamado dentro de `getOrCreateSheet_(sheetName, headers)` cuando la hoja ya existe: si `sheet.getLastRow() >= 1`, leer la fila 1 una sola vez (`getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0]`). Si faltan cabeceras al final (como `imagen1Url`, `imagen2Url`), escribirlas en bloque en la fila 1 con negrita y fondo `#f1f5f9`.
  2. **Helper único `generateMetaId_()`**:
     ```javascript
     function generateMetaId_() {
       return 'M-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
     }
     ```
  3. En `mapRowToMeta_(r)`, incluir `imagen1Url: String(r.imagen1Url || '').trim()` e `imagen2Url: String(r.imagen2Url || '').trim()`.
  4. En `saveMetaRecord_(metaPayload)`:
     - Usar `metaPayload.metaId` si viene ya generado desde `Main.js` (o `existing.metaId`, o `generateMetaId_()`).
     - Incluir `imagen1Url: String(metaPayload.imagen1Url || '').trim()` e `imagen2Url: String(metaPayload.imagen2Url || '').trim()` dentro de `record`.
  5. En `inicializarSistema(spreadsheetId, driveFolderId)`:
     - Si `driveFolderId` viene vacío, resolver la carpeta usando `getTargetDriveFolder_()` (que ya busca `imagen_meta` junto al Spreadsheet) en lugar de crear una carpeta en la raíz.
     - Si la pestaña `Config` ya tenía una fila `DRIVE_FOLDER_ID` con la carpeta antigua, actualizar su valor al nuevo `cleanFolderId` usando `upsertRecord_`.

### Paso 3: Mejorar `src/backend/DriveService.js`
- **Ubicación**: `src/backend/DriveService.js` (completo, líneas 1-128).
- **Acción**:
  1. **Localizar la carpeta donde vive el Excel (`getSpreadsheetParentFolder_()`)**:
     ```javascript
     function getSpreadsheetParentFolder_() {
       const ssFile = DriveApp.getFileById(getSpreadsheetId_());
       const parents = ssFile.getParents();
       return parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
     }
     ```
  2. **Actualizar `getTargetDriveFolder_()`**:
     - Leer `folderId = getDriveFolderId_()`. Si existe y es accesible (`DriveApp.getFolderById(folderId)`) **y** su nombre NO es `APP_CONFIG.LEGACY_DRIVE_FOLDER_NAME` (y no está en papelera), devolver esa carpeta.
     - En caso contrario, buscar dentro de `getSpreadsheetParentFolder_()` una carpeta con nombre `APP_CONFIG.DEFAULT_DRIVE_FOLDER_NAME` (`'imagen_meta'`). Si no existe ahí, crearla dentro de `parentFolder` (`parentFolder.createFolder(APP_CONFIG.DEFAULT_DRIVE_FOLDER_NAME)`).
     - Sincronizar ese ID en `ScriptProperties` (`DRIVE_FOLDER_ID`) y devolver la carpeta.
  3. **Helpers DRY de saneamiento y URL**:
     - `sanitizeDriveName_(value, fallback, maxLen)`: limpia tildes/caracteres prohibidos para nombres de carpeta/archivo (`[^\w\s.-]` → `_`) manteniendo legibilidad.
     - `buildDriveFileUrl_(fileId)`: devuelve `fileId ? 'https://drive.google.com/file/d/' + fileId + '/view' : ''`.
     - `trashDriveFileSafe_(fileId)`: mueve a papelera (`DriveApp.getFileById(cleanId).setTrashed(true)`) en `try/catch` cuando una imagen se elimina o reemplaza.
  4. **Subcarpeta Nivel 1 por Participante (`getParticipantDriveFolder_(participantId, nombreParticipante)`)**:
     - Dentro de `rootImagenesFolder = getTargetDriveFolder_()`:
     - Buscar primero si existe una subcarpeta cuyo nombre contenga `'(' + participantId + ')'` (usando `rootImagenesFolder.getFolders()`), para no duplicar carpetas si el nombre varía levemente.
     - Si no existe, crear `sanitizeDriveName_(nombreParticipante, 'Participante', 40) + ' (' + participantId + ')'` dentro de `rootImagenesFolder`.
  5. **Actualizar `saveBase64ImageToDrive_(base64DataUrl, fileName, targetFolder, description)`**:
     - Aceptar `targetFolder` (por defecto `getTargetDriveFolder_()`) y `description` opcional (`file.setDescription(description)`).
  6. **Actualizar `resolveMetaImages_(existingIds, incomingImages, metaContext)`**:
     - `metaContext` contiene `{ participantId, nombreParticipante, metaId, titulo }`.
     - Obtiene `targetFolder = metaContext && metaContext.participantId ? getParticipantDriveFolder_(metaContext.participantId, metaContext.nombreParticipante) : getTargetDriveFolder_()`.
     - Para cada nueva imagen (`dataUrl`), construye nombre descriptivo:
       `sanitizeDriveName_(metaContext.titulo, 'Meta', 36) + '__' + metaContext.metaId + '_img' + (i + 1) + '.jpg'`
       y descripción `'Usuario: ' + metaContext.nombreParticipante + ' (' + metaContext.participantId + ') | Meta: ' + metaContext.titulo + ' (' + metaContext.metaId + ')'`.
     - Comparar `existingIds` contra `resolvedIds`: cualquier ID anterior que ya no esté en `resolvedIds` se envía a la papelera con `trashDriveFileSafe_`.
  7. **Añadir función de migración puntual `migrarImagenesAImagenMeta()`**:
     - Ejecutable una vez desde el editor de Apps Script por el líder tras desplegar:
       1. Localiza `imagen_meta` junto al Sheet (forzando actualización de `ScriptProperties` y de la clave `DRIVE_FOLDER_ID` en la hoja `Config`).
       2. Asegura cabeceras en `Metas` (`getOrCreateSheet_(APP_CONFIG.SHEETS.METAS, APP_CONFIG.HEADERS.Metas)`).
       3. Recorre las filas de `Metas`: para cada imagen existente (`imagen1Id`, `imagen2Id`), mueve el archivo (`file.moveTo(participantFolder)`) si no estaba ya dentro de la subcarpeta del participante en `imagen_meta`, actualiza su nombre/descripción y rellena `imagen1Url` / `imagen2Url` en el Sheet.
       4. Si existe la carpeta raíz antigua `Metas_Encuentro_Imagenes` y queda vacía (sin archivos ni subcarpetas), la envía a la papelera (`setTrashed(true)`).
       5. Limpia `cachedConfigMap_ = null` y devuelve resumen en `Logger.log`.

### Paso 4: Actualizar `guardarMeta()` en `src/backend/Main.js`
- **Ubicación**: Función `guardarMeta(payload)`, líneas 152-186 de `src/backend/Main.js`.
- **Acción**:
  - Resolver `const targetMetaId = (existing && existing.metaId) ? existing.metaId : generateMetaId_();` **antes** de llamar a `resolveMetaImages_`.
  - Pasar el contexto completo a `resolveMetaImages_`:
    ```javascript
    const resolvedIds = resolveMetaImages_(existingIds, payload.imagenes, {
      participantId: participant.participantId,
      nombreParticipante: participant.nombre,
      metaId: targetMetaId,
      titulo: payload.titulo
    });
    ```
  - Pasar `metaId: targetMetaId`, `imagen1Url: buildDriveFileUrl_(resolvedIds[0])` e `imagen2Url: buildDriveFileUrl_(resolvedIds[1])` dentro de `saveMetaRecord_`.

### Paso 5: Actualizar `contexto.md`
- **Ubicación**: `contexto.md`.
- **Acción**: Reflejar que `DriveService.js` guarda en `imagen_meta/<Nombre> (<participantId>)/` junto al Sheet y que la pestaña `Metas` incluye `imagen1Url` e `imagen2Url` al final.

## 4. Criterios de Verificación y Calidad (Checklist para el Ejecutor)
- [ ] ¿`imagen1Url` e `imagen2Url` se agregaron al final de `APP_CONFIG.HEADERS.Metas` y `ensureSheetHeaders_` actualiza hojas existentes sin romper filas previas?
- [ ] ¿`getTargetDriveFolder_()` busca `imagen_meta` dentro de la carpeta padre de `bbdd_project_metas` y nunca crea carpetas en la raíz de Drive?
- [ ] ¿Cada nueva imagen queda dentro de `imagen_meta/<Nombre> (<participantId>)/` con el título y `metaId` en nombre y descripción?
- [ ] ¿Se reutiliza `generateMetaId_()` sin duplicar la generación de IDs entre `Main.js` y `Database.js`, y no hay variables sin usar?
- [ ] **Recordatorio Deploy / Clasp**: NO ejecutar `clasp push` ni `scripts\deploy_completo.ps1`. Indicar al usuario al finalizar que ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\deploy_completo.ps1` y luego ejecute una vez `migrarImagenesAImagenMeta()` desde el editor de Apps Script (`clasp open`) para reubicar la foto de prueba, actualizar `Config` y poblar las URLs existentes.
