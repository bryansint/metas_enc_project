/**
 * Gestión segura de imágenes de visualización en Google Drive (máximo 2 por meta)
 * organizadas en imagen_meta / <Nombre> (<participantId>) / <Titulo>__<metaId>_img<N>.jpg.
 */

/**
 * Localiza la carpeta de Google Drive donde reside el Google Sheet principal.
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getSpreadsheetParentFolder_() {
  const ssFile = DriveApp.getFileById(getSpreadsheetId_());
  const parents = ssFile.getParents();
  return parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
}

/**
 * Busca o crea la carpeta imagen_meta dentro de la carpeta padre del Sheet
 * y sincroniza DRIVE_FOLDER_ID en ScriptProperties.
 * @return {GoogleAppsScript.Drive.Folder}
 */
function resolveImagenMetaFolderInParent_() {
  const parentFolder = getSpreadsheetParentFolder_();
  const existing = parentFolder.getFoldersByName(APP_CONFIG.DEFAULT_DRIVE_FOLDER_NAME);
  let targetFolder = null;

  while (existing.hasNext()) {
    const candidate = existing.next();
    if (!candidate.isTrashed()) {
      targetFolder = candidate;
      break;
    }
  }

  if (!targetFolder) {
    targetFolder = parentFolder.createFolder(APP_CONFIG.DEFAULT_DRIVE_FOLDER_NAME);
  }

  PropertiesService.getScriptProperties().setProperty('DRIVE_FOLDER_ID', targetFolder.getId());
  return targetFolder;
}

/**
 * Obtiene la carpeta raíz de imágenes (imagen_meta) junto al Spreadsheet,
 * evitando la carpeta heredada Metas_Encuentro_Imagenes en raíz.
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getTargetDriveFolder_() {
  const folderId = getDriveFolderId_();
  if (folderId) {
    try {
      const folder = DriveApp.getFolderById(folderId);
      if (folder && !folder.isTrashed() && folder.getName() !== APP_CONFIG.LEGACY_DRIVE_FOLDER_NAME) {
        return folder;
      }
    } catch (err) {
      // Si la carpeta fue eliminada o inaccesible, se localiza/crea junto al Sheet abajo
    }
  }
  return resolveImagenMetaFolderInParent_();
}

/**
 * Sanea texto para nombres legibles de carpetas y archivos en Google Drive.
 * @param {string} value
 * @param {string} fallback
 * @param {number=} maxLen
 * @return {string}
 */
function sanitizeDriveName_(value, fallback, maxLen) {
  let clean = String(value || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s.-]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();

  if (maxLen && clean.length > maxLen) {
    clean = clean.slice(0, maxLen).trim();
  }
  return clean || fallback || 'Archivo';
}

/**
 * Construye la URL directa de visualización en Google Drive para un fileId.
 * @param {string} fileId
 * @return {string}
 */
function buildDriveFileUrl_(fileId) {
  const cleanId = String(fileId || '').trim();
  return cleanId ? 'https://drive.google.com/file/d/' + cleanId + '/view' : '';
}

/**
 * Envía a la papelera de Drive un archivo de forma segura si existe.
 * @param {string} fileId
 */
function trashDriveFileSafe_(fileId) {
  const cleanId = String(fileId || '').trim();
  if (!cleanId) {
    return;
  }
  try {
    DriveApp.getFileById(cleanId).setTrashed(true);
  } catch (err) {
    // Ignorar si ya fue eliminado o no es accesible
  }
}

/**
 * Obtiene o crea la subcarpeta Nivel 1 del participante dentro de imagen_meta.
 * Busca primero por el sufijo (<participantId>) para evitar duplicados.
 * @param {string} participantId
 * @param {string} nombreParticipante
 * @return {GoogleAppsScript.Drive.Folder}
 */
function getParticipantDriveFolder_(participantId, nombreParticipante) {
  const rootImagenesFolder = getTargetDriveFolder_();
  const cleanPid = String(participantId || '').trim();
  const suffix = '(' + cleanPid + ')';

  if (cleanPid) {
    const folders = rootImagenesFolder.getFolders();
    while (folders.hasNext()) {
      const f = folders.next();
      if (!f.isTrashed() && f.getName().indexOf(suffix) !== -1) {
        return f;
      }
    }
  }

  const folderName = cleanPid
    ? sanitizeDriveName_(nombreParticipante, 'Participante', 40) + ' ' + suffix
    : sanitizeDriveName_(nombreParticipante, 'Participante', 40);
  return rootImagenesFolder.createFolder(folderName);
}

/**
 * Construye el nombre descriptivo de archivo para una imagen de meta.
 * @param {string} titulo
 * @param {string} metaId
 * @param {number} slotNumber
 * @return {string}
 */
function buildMetaImageFileName_(titulo, metaId, slotNumber) {
  const safeTitle = sanitizeDriveName_(titulo, 'Meta', 36).replace(/\s+/g, '_');
  const safeMetaId = sanitizeDriveName_(metaId, 'sin_id', 30);
  return safeTitle + '__' + safeMetaId + '_img' + slotNumber + '.jpg';
}

/**
 * Construye la descripción con metadatos de usuario y meta para Google Drive.
 * @param {Object} metaContext
 * @return {string}
 */
function buildMetaImageDescription_(metaContext) {
  const ctx = metaContext || {};
  return (
    'Usuario: ' +
    String(ctx.nombreParticipante || '').trim() +
    ' (' +
    String(ctx.participantId || '').trim() +
    ') | Meta: ' +
    String(ctx.titulo || '').trim() +
    ' (' +
    String(ctx.metaId || '').trim() +
    ')'
  );
}

/**
 * Guarda una imagen en Base64 DataURL dentro de la carpeta indicada en Drive.
 * @param {string} base64DataUrl
 * @param {string} fileName
 * @param {GoogleAppsScript.Drive.Folder=} targetFolder
 * @param {string=} description
 * @return {string} ID del archivo creado en Drive.
 */
function saveBase64ImageToDrive_(base64DataUrl, fileName, targetFolder, description) {
  const raw = String(base64DataUrl || '').trim();
  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new Error('Formato de imagen no válido. Usa JPG, PNG o WebP.');
  }

  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64Body = match[2].replace(/\s+/g, '');
  const bytes = Utilities.base64Decode(base64Body);
  const safeName = String(fileName || 'meta_visualizacion.jpg').replace(/[^\w.\-]+/g, '_');

  const folder = targetFolder || getTargetDriveFolder_();
  const blob = Utilities.newBlob(bytes, mimeType, safeName);
  const file = folder.createFile(blob);
  if (description) {
    file.setDescription(description);
  }
  return file.getId();
}

/**
 * Lee una imagen desde Google Drive y la devuelve como DataURL Base64.
 * Devuelve '' si el ID está vacío o si el archivo no existe.
 * @param {string} fileId
 * @return {string}
 */
function getDriveImageAsDataUrl_(fileId) {
  const cleanId = String(fileId || '').trim();
  if (!cleanId) {
    return '';
  }
  try {
    const file = DriveApp.getFileById(cleanId);
    const blob = file.getBlob();
    const mimeType = blob.getContentType() || 'image/jpeg';
    const base64 = Utilities.base64Encode(blob.getBytes());
    return 'data:' + mimeType + ';base64,' + base64;
  } catch (err) {
    return '';
  }
}

/**
 * Procesa hasta APP_CONFIG.MAX_IMAGES_PER_META imágenes enviadas desde el cliente,
 * guardándolas en imagen_meta/<Nombre> (<participantId>)/ y limpiando imágenes reemplazadas.
 * @param {string[]} existingIds
 * @param {Array<{fileId?: string, dataUrl?: string, name?: string}>} incomingImages
 * @param {Object=} metaContext
 * @return {string[]} Array fijo de longitud 2: [imagen1Id, imagen2Id].
 */
function resolveMetaImages_(existingIds, incomingImages, metaContext) {
  const safeExisting = Array.isArray(existingIds) ? existingIds : [];
  if (!Array.isArray(incomingImages)) {
    return [String(safeExisting[0] || '').trim(), String(safeExisting[1] || '').trim()];
  }

  const ctx = metaContext || {};
  const targetFolder = ctx.participantId
    ? getParticipantDriveFolder_(ctx.participantId, ctx.nombreParticipante)
    : getTargetDriveFolder_();
  const description = ctx.metaId ? buildMetaImageDescription_(ctx) : '';

  const maxCount = APP_CONFIG.MAX_IMAGES_PER_META;
  const trimmed = incomingImages.slice(0, maxCount);
  const resolvedIds = [];

  for (let i = 0; i < trimmed.length; i++) {
    const item = trimmed[i] || {};
    const keptId = String(item.fileId || '').trim();
    if (keptId) {
      resolvedIds.push(keptId);
      continue;
    }
    const dataUrl = String(item.dataUrl || '').trim();
    if (dataUrl) {
      const fileName = ctx.metaId
        ? buildMetaImageFileName_(ctx.titulo, ctx.metaId, i + 1)
        : 'meta_' + Date.now() + '_' + (i + 1) + '.jpg';
      resolvedIds.push(saveBase64ImageToDrive_(dataUrl, fileName, targetFolder, description));
    }
  }

  for (let j = 0; j < safeExisting.length; j++) {
    const oldId = String(safeExisting[j] || '').trim();
    if (oldId && resolvedIds.indexOf(oldId) === -1) {
      trashDriveFileSafe_(oldId);
    }
  }

  return [resolvedIds[0] || '', resolvedIds[1] || ''];
}

/**
 * Carga las imágenes de una meta desde Drive como lista [{ fileId, dataUrl }].
 * @param {Object} meta
 * @return {Array<{fileId: string, dataUrl: string}>}
 */
function loadMetaImages_(meta) {
  const ids = [meta && meta.imagen1Id, meta && meta.imagen2Id];
  const result = [];
  for (let i = 0; i < ids.length; i++) {
    const id = String(ids[i] || '').trim();
    if (!id) {
      continue;
    }
    const dataUrl = getDriveImageAsDataUrl_(id);
    if (dataUrl) {
      result.push({ fileId: id, dataUrl: dataUrl });
    }
  }
  return result;
}

/**
 * Comprueba si un archivo de Drive ya tiene como padre directo a targetFolderId.
 * @param {GoogleAppsScript.Drive.File} file
 * @param {string} targetFolderId
 * @return {boolean}
 */
function isFileInFolder_(file, targetFolderId) {
  const parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === targetFolderId) {
      return true;
    }
  }
  return false;
}

/**
 * Función de migración puntual (ejecutar una vez desde Apps Script):
 * 1) Localiza/crea imagen_meta junto al Spreadsheet y actualiza ScriptProperties + Config.
 * 2) Asegura las cabeceras imagen1Url e imagen2Url en la pestaña Metas.
 * 3) Reubica imágenes previas a imagen_meta/<Nombre> (<participantId>)/, las renombra y guarda sus URLs.
 * 4) Archiva (envía a papelera) la carpeta antigua Metas_Encuentro_Imagenes si queda vacía.
 * @return {Object}
 */
function migrarImagenesAImagenMeta() {
  const imagenMetaFolder = resolveImagenMetaFolderInParent_();
  const imagenMetaId = imagenMetaFolder.getId();

  getOrCreateSheet_(APP_CONFIG.SHEETS.CONFIG, APP_CONFIG.HEADERS.Config);
  getOrCreateSheet_(APP_CONFIG.SHEETS.METAS, APP_CONFIG.HEADERS.Metas);

  upsertRecord_(
    APP_CONFIG.SHEETS.CONFIG,
    APP_CONFIG.HEADERS.Config,
    'clave',
    'DRIVE_FOLDER_ID',
    {
      clave: 'DRIVE_FOLDER_ID',
      valor: imagenMetaId,
      descripcion: 'ID de la carpeta de Drive donde se guardan las imágenes'
    }
  );
  cachedConfigMap_ = null;

  const rows = readSheetObjects_(APP_CONFIG.SHEETS.METAS);
  let movedFiles = 0;
  let updatedMetas = 0;

  for (let i = 0; i < rows.length; i++) {
    const meta = mapRowToMeta_(rows[i]);
    if (!meta.metaId) {
      continue;
    }

    const imageIds = [meta.imagen1Id, meta.imagen2Id];
    const hasImages = Boolean(imageIds[0] || imageIds[1]);
    let participantFolder = null;

    if (hasImages) {
      participantFolder = meta.participantId
        ? getParticipantDriveFolder_(meta.participantId, meta.nombreParticipante)
        : imagenMetaFolder;
    }

    const ctx = {
      participantId: meta.participantId,
      nombreParticipante: meta.nombreParticipante,
      metaId: meta.metaId,
      titulo: meta.titulo
    };

    for (let slot = 0; slot < imageIds.length; slot++) {
      const fileId = imageIds[slot];
      if (!fileId) {
        continue;
      }
      try {
        const file = DriveApp.getFileById(fileId);
        if (!file.isTrashed()) {
          if (participantFolder && !isFileInFolder_(file, participantFolder.getId())) {
            file.moveTo(participantFolder);
            movedFiles++;
          }
          file.setName(buildMetaImageFileName_(meta.titulo, meta.metaId, slot + 1));
          file.setDescription(buildMetaImageDescription_(ctx));
        }
      } catch (err) {
        // Ignorar si un archivo ya no existe en Drive
      }
    }

    const url1 = buildDriveFileUrl_(meta.imagen1Id);
    const url2 = buildDriveFileUrl_(meta.imagen2Id);

    if (meta.imagen1Url !== url1 || meta.imagen2Url !== url2) {
      upsertRecord_(
        APP_CONFIG.SHEETS.METAS,
        APP_CONFIG.HEADERS.Metas,
        'metaId',
        meta.metaId,
        {
          metaId: meta.metaId,
          participantId: meta.participantId,
          nombreParticipante: meta.nombreParticipante,
          area: meta.area,
          titulo: meta.titulo,
          declaracion: meta.declaracion,
          versiculoCita: meta.versiculoCita,
          versiculoTexto: meta.versiculoTexto,
          versiculoPersonalizado: meta.versiculoPersonalizado,
          fechaLimite: meta.fechaLimite,
          pasosJson: JSON.stringify(meta.pasos || []),
          imagen1Id: meta.imagen1Id,
          imagen2Id: meta.imagen2Id,
          oracion: meta.oracion,
          estado: meta.estado,
          fechaCreacion: meta.fechaCreacion,
          fechaActualizacion: meta.fechaActualizacion,
          imagen1Url: url1,
          imagen2Url: url2
        }
      );
      updatedMetas++;
    }
  }

  let trashedLegacyFolders = 0;
  const legacyFolders = DriveApp.getFoldersByName(APP_CONFIG.LEGACY_DRIVE_FOLDER_NAME);
  while (legacyFolders.hasNext()) {
    const legacy = legacyFolders.next();
    if (!legacy.isTrashed() && !legacy.getFiles().hasNext() && !legacy.getFolders().hasNext()) {
      legacy.setTrashed(true);
      trashedLegacyFolders++;
    }
  }

  cachedConfigMap_ = null;
  const summary = {
    ok: true,
    imagenMetaFolderId: imagenMetaId,
    movedFiles: movedFiles,
    updatedMetas: updatedMetas,
    trashedLegacyFolders: trashedLegacyFolders
  };
  Logger.log('Migración a imagen_meta completada: ' + JSON.stringify(summary));
  return summary;
}
