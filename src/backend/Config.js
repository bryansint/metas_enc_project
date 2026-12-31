/**
 * Configuración global y acceso centralizado a propiedades del sistema.
 */
const APP_CONFIG = {
  SHEETS: {
    CONFIG: 'Config',
    PARTICIPANTES: 'Participantes',
    METAS: 'Metas'
  },
  HEADERS: {
    Config: ['clave', 'valor', 'descripcion'],
    Participantes: ['participantId', 'nombre', 'fechaRegistro', 'ultimoAcceso'],
    Metas: [
      'metaId',
      'participantId',
      'nombreParticipante',
      'area',
      'titulo',
      'declaracion',
      'versiculoCita',
      'versiculoTexto',
      'versiculoPersonalizado',
      'fechaLimite',
      'pasosJson',
      'imagen1Id',
      'imagen2Id',
      'oracion',
      'estado',
      'fechaCreacion',
      'fechaActualizacion',
      'imagen1Url',
      'imagen2Url'
    ]
  },
  DEFAULT_DRIVE_FOLDER_NAME: 'imagen_meta',
  LEGACY_DRIVE_FOLDER_NAME: 'Metas_Encuentro_Imagenes',
  MAX_IMAGES_PER_META: 2,
  LOCK_TIMEOUT_MS: 15000,
  DEFAULT_SPREADSHEET_ID: '1PSVEcgiopmymKZQ51CgeycDSbOv2yPiNu_VhnZ8UGJs',
  DEFAULT_CIERRE_MSG: 'El Encuentro de Amistad ha finalizado la creación de metas por hoy. ¡Nos vemos pronto!',
  DEFAULT_TITULO_ENCUENTRO: 'Encuentro de Amistad — Metas con Fe'
};

let cachedConfigMap_ = null;

/**
 * Obtiene el ID del Google Sheet configurado en ScriptProperties o fallback.
 * @return {string}
 */
function getSpreadsheetId_() {
  const props = PropertiesService.getScriptProperties();
  const id = (props.getProperty('SPREADSHEET_ID') || APP_CONFIG.DEFAULT_SPREADSHEET_ID || '').trim();
  if (!id) {
    throw new Error(
      'SPREADSHEET_ID no está configurado. Ejecuta una vez inicializarSistema("TU_SPREADSHEET_ID", "") desde el editor de Apps Script.'
    );
  }
  return id;
}

/**
 * Obtiene el ID de la carpeta de Drive configurada para imágenes de metas.
 * @return {string}
 */
function getDriveFolderId_() {
  const configMap = getConfigMap_();
  const sheetFolderId = String(configMap.DRIVE_FOLDER_ID || '').trim();
  if (sheetFolderId) {
    return sheetFolderId;
  }
  const props = PropertiesService.getScriptProperties();
  return (props.getProperty('DRIVE_FOLDER_ID') || '').trim();
}

/**
 * Lee y cachea en memoria el mapa clave -> valor de la pestaña Config.
 * @return {Object<string, string>}
 */
function getConfigMap_() {
  if (cachedConfigMap_ !== null) {
    return cachedConfigMap_;
  }
  const rows = readSheetObjects_(APP_CONFIG.SHEETS.CONFIG);
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    const key = String(rows[i].clave || '').trim();
    if (key) {
      map[key] = rows[i].valor;
    }
  }
  cachedConfigMap_ = map;
  return cachedConfigMap_;
}

/**
 * Verifica que la aplicación esté activa según la clave APP_ACTIVA en Config.
 * Lanza un error controlado con prefijo APP_CLOSED: si está desactivada.
 */
function assertAppActive_() {
  const config = getConfigMap_();
  const rawActive = config.APP_ACTIVA;
  const isActive = rawActive === true || String(rawActive || '').trim().toUpperCase() === 'TRUE';
  if (!isActive) {
    const msg = String(config.MENSAJE_CIERRE || APP_CONFIG.DEFAULT_CIERRE_MSG).trim();
    throw new Error('APP_CLOSED:' + msg);
  }
}
