/**
 * Capa única DRY de acceso a Google Sheets con LockService e inicialización idempotente.
 */
let cachedSpreadsheet_ = null;

/**
 * Abre y cachea por petición el Google Spreadsheet principal.
 * @return {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet_() {
  if (cachedSpreadsheet_ !== null) {
    return cachedSpreadsheet_;
  }
  cachedSpreadsheet_ = SpreadsheetApp.openById(getSpreadsheetId_());
  return cachedSpreadsheet_;
}

/**
 * Asegura que una hoja existente tenga todas las cabeceras esperadas al final sin mover columnas previas.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet
 * @param {string[]} headers
 */
function ensureSheetHeaders_(sheet, headers) {
  if (!headers || headers.length === 0) {
    return;
  }
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow === 0 || lastCol === 0) {
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#f1f5f9');
    sheet.setFrozenRows(1);
    return;
  }

  const currentHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  const missing = headers.filter(function (h) {
    return currentHeaders.indexOf(h) === -1;
  });

  if (missing.length > 0) {
    const appendRange = sheet.getRange(1, lastCol + 1, 1, missing.length);
    appendRange.setValues([missing]);
    appendRange.setFontWeight('bold');
    appendRange.setBackground('#f1f5f9');
  }
}

/**
 * Obtiene una pestaña existente o la crea con cabeceras formateadas y fila 1 congelada.
 * @param {string} sheetName
 * @param {string[]} headers
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getOrCreateSheet_(sheetName, headers) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (headers && headers.length > 0) {
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setValues([headers]);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#f1f5f9');
      sheet.setFrozenRows(1);
    }
  } else {
    ensureSheetHeaders_(sheet, headers);
  }
  return sheet;
}

/**
 * Lee todas las filas de una pestaña en una única operación y las convierte en objetos.
 * @param {string} sheetName
 * @return {Object[]}
 */
function readSheetObjects_(sheetName) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) {
    return [];
  }
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return [];
  }
  const headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  const records = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const obj = { _rowNumber: i + 1 };
    for (let j = 0; j < headers.length; j++) {
      if (headers[j]) {
        obj[headers[j]] = row[j];
      }
    }
    records.push(obj);
  }
  return records;
}

/**
 * Ejecuta una función crítica bajo LockService para evitar colisiones de escritura.
 * @param {Function} fn
 * @return {*}
 */
function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/**
 * Convierte un objeto en array ordenado según cabeceras.
 * @param {string[]} headers
 * @param {Object} recordObj
 * @return {Array}
 */
function mapRecordToRow_(headers, recordObj) {
  return headers.map(function (h) {
    const val = recordObj[h];
    return val === undefined || val === null ? '' : val;
  });
}

/**
 * Añade una fila al final de la hoja indicada bajo bloqueo de script.
 * @param {string} sheetName
 * @param {string[]} headers
 * @param {Object} recordObj
 */
function appendRecord_(sheetName, headers, recordObj) {
  withScriptLock_(function () {
    const sheet = getOrCreateSheet_(sheetName, headers);
    const rowValues = mapRecordToRow_(headers, recordObj);
    sheet.appendRow(rowValues);
    SpreadsheetApp.flush();
  });
}

/**
 * Inserta o actualiza una fila buscando por keyField === keyValue bajo bloqueo de script.
 * @param {string} sheetName
 * @param {string[]} headers
 * @param {string} keyField
 * @param {string} keyValue
 * @param {Object} recordObj
 */
function upsertRecord_(sheetName, headers, keyField, keyValue, recordObj) {
  withScriptLock_(function () {
    const sheet = getOrCreateSheet_(sheetName, headers);
    const existing = readSheetObjects_(sheetName);
    let targetRow = -1;
    for (let i = 0; i < existing.length; i++) {
      if (String(existing[i][keyField] || '').trim() === String(keyValue || '').trim()) {
        targetRow = existing[i]._rowNumber;
        break;
      }
    }
    const rowValues = mapRecordToRow_(headers, recordObj);
    if (targetRow > 0) {
      sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }
    SpreadsheetApp.flush();
  });
}

/**
 * Serializa fechas provenientes de Google Sheets (Date o string) a texto ISO o YYYY-MM-DD.
 * @param {*} value
 * @param {boolean} dateOnly
 * @return {string}
 */
function serializeSheetDate_(value, dateOnly) {
  if (!value) {
    return '';
  }
  if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
    if (dateOnly) {
      return Utilities.formatDate(value, Session.getScriptTimeZone() || 'Europe/Madrid', 'yyyy-MM-dd');
    }
    return value.toISOString();
  }
  return String(value).trim();
}

/**
 * Normaliza un nombre para mostrar (sin espacios duplicados).
 * @param {string} nombre
 * @return {string}
 */
function normalizeDisplayName_(nombre) {
  return String(nombre || '').trim().replace(/\s+/g, ' ');
}

/**
 * Normaliza un nombre para comparación insensible a mayúsculas y tildes.
 * @param {string} nombre
 * @return {string}
 */
function normalizeNameKey_(nombre) {
  return normalizeDisplayName_(nombre)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Lista todos los participantes registrados.
 * @return {Array<{participantId: string, nombre: string, fechaRegistro: string, ultimoAcceso: string}>}
 */
function findParticipants_() {
  const rows = readSheetObjects_(APP_CONFIG.SHEETS.PARTICIPANTES);
  return rows
    .filter(function (r) {
      return String(r.participantId || '').trim() !== '';
    })
    .map(function (r) {
      return {
        participantId: String(r.participantId).trim(),
        nombre: normalizeDisplayName_(r.nombre),
        fechaRegistro: serializeSheetDate_(r.fechaRegistro, false),
        ultimoAcceso: serializeSheetDate_(r.ultimoAcceso, false)
      };
    });
}

/**
 * Busca un participante por su ID único.
 * @param {string} participantId
 * @return {Object|null}
 */
function findParticipantById_(participantId) {
  const target = String(participantId || '').trim();
  if (!target) {
    return null;
  }
  const all = findParticipants_();
  for (let i = 0; i < all.length; i++) {
    if (all[i].participantId === target) {
      return all[i];
    }
  }
  return null;
}

/**
 * Registra un participante nuevo o actualiza ultimoAcceso si ya existe.
 * @param {string} nombre
 * @param {string=} existingParticipantId
 * @return {Object}
 */
function saveOrTouchParticipant_(nombre, existingParticipantId) {
  const nowIso = new Date().toISOString();
  const participants = findParticipants_();
  const cleanId = String(existingParticipantId || '').trim();
  const cleanName = normalizeDisplayName_(nombre);

  let matched = null;
  if (cleanId) {
    for (let i = 0; i < participants.length; i++) {
      if (participants[i].participantId === cleanId) {
        matched = participants[i];
        break;
      }
    }
  }

  if (!matched && cleanName) {
    const nameKey = normalizeNameKey_(cleanName);
    for (let i = 0; i < participants.length; i++) {
      if (normalizeNameKey_(participants[i].nombre) === nameKey) {
        matched = participants[i];
        break;
      }
    }
  }

  const record = matched
    ? {
        participantId: matched.participantId,
        nombre: matched.nombre || cleanName,
        fechaRegistro: matched.fechaRegistro || nowIso,
        ultimoAcceso: nowIso
      }
    : {
        participantId: 'P-' + Utilities.getUuid().slice(0, 8),
        nombre: cleanName,
        fechaRegistro: nowIso,
        ultimoAcceso: nowIso
      };

  if (!record.nombre || record.nombre.length < 2) {
    throw new Error('Por favor escribe tu nombre (al menos 2 caracteres).');
  }

  upsertRecord_(
    APP_CONFIG.SHEETS.PARTICIPANTES,
    APP_CONFIG.HEADERS.Participantes,
    'participantId',
    record.participantId,
    record
  );

  return record;
}

/**
 * Parsea pasosJson de forma segura.
 * @param {string} rawJson
 * @return {Array}
 */
function parsePasosSafe_(rawJson) {
  if (!rawJson) {
    return [];
  }
  try {
    const parsed = JSON.parse(String(rawJson));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

/**
 * Genera un identificador único para una nueva meta.
 * @return {string}
 */
function generateMetaId_() {
  return 'M-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
}

/**
 * Convierte una fila de la hoja Metas en un objeto limpio para backend/frontend.
 * @param {Object} r
 * @return {Object}
 */
function mapRowToMeta_(r) {
  return {
    metaId: String(r.metaId || '').trim(),
    participantId: String(r.participantId || '').trim(),
    nombreParticipante: normalizeDisplayName_(r.nombreParticipante),
    area: String(r.area || '').trim(),
    titulo: String(r.titulo || '').trim(),
    declaracion: String(r.declaracion || '').trim(),
    versiculoCita: String(r.versiculoCita || '').trim(),
    versiculoTexto: String(r.versiculoTexto || '').trim(),
    versiculoPersonalizado: String(r.versiculoPersonalizado || '').trim(),
    fechaLimite: serializeSheetDate_(r.fechaLimite, true),
    pasos: parsePasosSafe_(r.pasosJson),
    imagen1Id: String(r.imagen1Id || '').trim(),
    imagen2Id: String(r.imagen2Id || '').trim(),
    imagen1Url: String(r.imagen1Url || '').trim(),
    imagen2Url: String(r.imagen2Url || '').trim(),
    oracion: String(r.oracion || '').trim(),
    estado: String(r.estado || 'COMPLETADA').trim(),
    fechaCreacion: serializeSheetDate_(r.fechaCreacion, false),
    fechaActualizacion: serializeSheetDate_(r.fechaActualizacion, false)
  };
}

/**
 * Devuelve las metas de un participante ordenadas de más reciente a más antigua.
 * @param {string} participantId
 * @return {Object[]}
 */
function findMetasByParticipant_(participantId) {
  const target = String(participantId || '').trim();
  if (!target) {
    return [];
  }
  const rows = readSheetObjects_(APP_CONFIG.SHEETS.METAS);
  return rows
    .filter(function (r) {
      return String(r.participantId || '').trim() === target && String(r.metaId || '').trim() !== '';
    })
    .map(mapRowToMeta_)
    .sort(function (a, b) {
      return String(b.fechaCreacion).localeCompare(String(a.fechaCreacion));
    });
}

/**
 * Busca una meta específica por su metaId.
 * @param {string} metaId
 * @return {Object|null}
 */
function findMetaById_(metaId) {
  const target = String(metaId || '').trim();
  if (!target) {
    return null;
  }
  const rows = readSheetObjects_(APP_CONFIG.SHEETS.METAS);
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i].metaId || '').trim() === target) {
      return mapRowToMeta_(rows[i]);
    }
  }
  return null;
}

/**
 * Valida y guarda (crea o actualiza) una meta en Google Sheets.
 * @param {Object} metaPayload
 * @return {Object}
 */
function saveMetaRecord_(metaPayload) {
  if (!metaPayload || typeof metaPayload !== 'object') {
    throw new Error('Datos de meta inválidos.');
  }

  const participantId = String(metaPayload.participantId || '').trim();
  const titulo = String(metaPayload.titulo || '').trim();
  const area = String(metaPayload.area || '').trim();
  const declaracion = String(metaPayload.declaracion || '').trim();
  const fechaLimite = String(metaPayload.fechaLimite || '').trim();
  const oracion = String(metaPayload.oracion || '').trim();
  const pasos = Array.isArray(metaPayload.pasos) ? metaPayload.pasos : [];

  if (!participantId) {
    throw new Error('Falta identificar al participante.');
  }
  if (!titulo || !area) {
    throw new Error('Completa el título y el área de tu meta.');
  }
  if (!declaracion) {
    throw new Error('Escribe tu declaración de fe en presente.');
  }
  if (!fechaLimite) {
    throw new Error('Elige una fecha de finalización para tu meta.');
  }
  if (pasos.length === 0) {
    throw new Error('Añade al menos un paso práctico para alcanzar tu meta.');
  }
  if (!oracion) {
    throw new Error('Escribe tu oración personal para cerrar la meta.');
  }

  const nowIso = new Date().toISOString();
  const requestedId = String(metaPayload.metaId || '').trim();
  const existing = requestedId ? findMetaById_(requestedId) : null;
  const metaId = existing ? existing.metaId : (requestedId || generateMetaId_());

  const record = {
    metaId: metaId,
    participantId: participantId,
    nombreParticipante: normalizeDisplayName_(metaPayload.nombreParticipante),
    area: area,
    titulo: titulo,
    declaracion: declaracion,
    versiculoCita: String(metaPayload.versiculoCita || '').trim(),
    versiculoTexto: String(metaPayload.versiculoTexto || '').trim(),
    versiculoPersonalizado: String(metaPayload.versiculoPersonalizado || '').trim(),
    fechaLimite: fechaLimite,
    pasosJson: JSON.stringify(pasos),
    imagen1Id: String(metaPayload.imagen1Id || '').trim(),
    imagen2Id: String(metaPayload.imagen2Id || '').trim(),
    imagen1Url: String(metaPayload.imagen1Url || '').trim(),
    imagen2Url: String(metaPayload.imagen2Url || '').trim(),
    oracion: oracion,
    estado: String(metaPayload.estado || 'COMPLETADA').trim(),
    fechaCreacion: existing && existing.fechaCreacion ? existing.fechaCreacion : nowIso,
    fechaActualizacion: nowIso
  };

  upsertRecord_(
    APP_CONFIG.SHEETS.METAS,
    APP_CONFIG.HEADERS.Metas,
    'metaId',
    metaId,
    record
  );

  return mapRowToMeta_(record);
}

/**
 * Función de inicialización única (ejecutar manualmente desde Apps Script).
 * Configura ScriptProperties, crea carpeta en Drive si falta, crea las 3 pestañas
 * y puebla los valores iniciales de Config si está vacía.
 *
 * @param {string=} spreadsheetId ID del Google Sheet principal.
 * @param {string=} driveFolderId ID opcional de carpeta en Google Drive.
 * @return {Object}
 */
function inicializarSistema(spreadsheetId, driveFolderId) {
  const props = PropertiesService.getScriptProperties();
  const cleanSheetId = String(spreadsheetId || props.getProperty('SPREADSHEET_ID') || APP_CONFIG.DEFAULT_SPREADSHEET_ID || '').trim();
  if (!cleanSheetId) {
    throw new Error('Debes proporcionar el spreadsheetId en inicializarSistema("TU_SPREADSHEET_ID", "").');
  }
  props.setProperty('SPREADSHEET_ID', cleanSheetId);
  cachedSpreadsheet_ = null;
  cachedConfigMap_ = null;

  let cleanFolderId = String(driveFolderId || '').trim();
  if (!cleanFolderId) {
    cleanFolderId = getTargetDriveFolder_().getId();
  }
  props.setProperty('DRIVE_FOLDER_ID', cleanFolderId);

  let configExisted = false;
  withScriptLock_(function () {
    const configSheet = getOrCreateSheet_(APP_CONFIG.SHEETS.CONFIG, APP_CONFIG.HEADERS.Config);
    getOrCreateSheet_(APP_CONFIG.SHEETS.PARTICIPANTES, APP_CONFIG.HEADERS.Participantes);
    getOrCreateSheet_(APP_CONFIG.SHEETS.METAS, APP_CONFIG.HEADERS.Metas);

    if (readSheetObjects_(APP_CONFIG.SHEETS.CONFIG).length === 0) {
      const initialConfigRows = [
        ['APP_ACTIVA', 'TRUE', 'Cambiar a FALSE al terminar el encuentro para cerrar el formulario'],
        ['MENSAJE_CIERRE', APP_CONFIG.DEFAULT_CIERRE_MSG, 'Mensaje mostrado cuando APP_ACTIVA es FALSE'],
        ['TITULO_ENCUENTRO', APP_CONFIG.DEFAULT_TITULO_ENCUENTRO, 'Título visible en la cabecera de la aplicación'],
        ['DRIVE_FOLDER_ID', cleanFolderId, 'ID de la carpeta de Drive donde se guardan las imágenes']
      ];
      configSheet.getRange(2, 1, initialConfigRows.length, 3).setValues(initialConfigRows);
      SpreadsheetApp.flush();
    } else {
      configExisted = true;
    }
  });

  if (configExisted) {
    cachedConfigMap_ = null;
    const currentFolderInConfig = String(getConfigMap_().DRIVE_FOLDER_ID || '').trim();
    if (currentFolderInConfig !== cleanFolderId) {
      upsertRecord_(
        APP_CONFIG.SHEETS.CONFIG,
        APP_CONFIG.HEADERS.Config,
        'clave',
        'DRIVE_FOLDER_ID',
        {
          clave: 'DRIVE_FOLDER_ID',
          valor: cleanFolderId,
          descripcion: 'ID de la carpeta de Drive donde se guardan las imágenes'
        }
      );
    }
  }

  cachedConfigMap_ = null;
  const summary = {
    ok: true,
    spreadsheetId: cleanSheetId,
    driveFolderId: cleanFolderId,
    sheets: [APP_CONFIG.SHEETS.CONFIG, APP_CONFIG.SHEETS.PARTICIPANTES, APP_CONFIG.SHEETS.METAS]
  };
  Logger.log('Sistema inicializado correctamente: ' + JSON.stringify(summary));
  return summary;
}
