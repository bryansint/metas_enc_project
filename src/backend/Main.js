/**
 * Controlador principal de la Web App y endpoints RPC públicos.
 */

/**
 * Sirve la interfaz HTML principal de la Web App.
 * @return {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet() {
  let titulo = APP_CONFIG.DEFAULT_TITULO_ENCUENTRO;
  try {
    const config = getConfigMap_();
    if (config.TITULO_ENCUENTRO) {
      titulo = String(config.TITULO_ENCUENTRO);
    }
  } catch (err) {
    // Usar título por defecto si aún no se ha inicializado ScriptProperties
  }

  return HtmlService.createTemplateFromFile('frontend/index')
    .evaluate()
    .setTitle(titulo)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Incluye parciales HTML del frontend en index.html.
 * @param {string} filename
 * @return {string}
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Wrapper DRY para todos los endpoints RPC: verifica APP_ACTIVA y captura errores limpiamente.
 * @param {boolean} requireActive
 * @param {Function} fn
 * @return {{ok: boolean, data?: *, error?: string}}
 */
function handleRpc_(requireActive, fn) {
  try {
    if (requireActive) {
      assertAppActive_();
    }
    return {
      ok: true,
      data: fn()
    };
  } catch (err) {
    return {
      ok: false,
      error: err && err.message ? err.message : String(err)
    };
  }
}

/**
 * Carga el estado inicial de la aplicación, catálogo bíblico, lista de participantes y metas del usuario.
 * @param {string=} savedParticipantId
 * @return {Object}
 */
function obtenerEstadoInicial(savedParticipantId) {
  return handleRpc_(false, function () {
    let config = getConfigMap_();
    if (!Object.prototype.hasOwnProperty.call(config, 'APP_ACTIVA')) {
      inicializarSistema();
      config = getConfigMap_();
    }
    const rawActive = config.APP_ACTIVA;
    const isActive = rawActive === true || String(rawActive || '').trim().toUpperCase() === 'TRUE';
    const tituloEncuentro = String(config.TITULO_ENCUENTRO || APP_CONFIG.DEFAULT_TITULO_ENCUENTRO).trim();
    const cierreMensaje = String(config.MENSAJE_CIERRE || APP_CONFIG.DEFAULT_CIERRE_MSG).trim();

    if (!isActive) {
      return {
        active: false,
        tituloEncuentro: tituloEncuentro,
        cierreMensaje: cierreMensaje
      };
    }

    const catalogo = getCatalogoVersiculos_();
    const participantes = findParticipants_().map(function (p) {
      return {
        participantId: p.participantId,
        nombre: p.nombre
      };
    });

    let currentUser = null;
    let metas = [];
    if (savedParticipantId) {
      const found = findParticipantById_(savedParticipantId);
      if (found) {
        currentUser = saveOrTouchParticipant_(found.nombre, found.participantId);
        metas = findMetasByParticipant_(currentUser.participantId);
      }
    }

    return {
      active: true,
      tituloEncuentro: tituloEncuentro,
      cierreMensaje: cierreMensaje,
      areas: catalogo.areas,
      catalogoVersiculos: catalogo.versiculos,
      participantes: participantes,
      currentUser: currentUser,
      metas: metas
    };
  });
}

/**
 * Registra o recupera un participante por nombre o participantId existente.
 * @param {string} nombre
 * @param {string=} existingParticipantId
 * @return {Object}
 */
function registrarOParticipante(nombre, existingParticipantId) {
  return handleRpc_(true, function () {
    const participant = saveOrTouchParticipant_(nombre, existingParticipantId);
    const metas = findMetasByParticipant_(participant.participantId);
    return {
      participant: participant,
      metas: metas
    };
  });
}

/**
 * Busca una cita bíblica en Reina-Valera 1960.
 * @param {string} query
 * @return {Object}
 */
function buscarVersiculoRVR1960(query) {
  return handleRpc_(true, function () {
    return searchVerseRVR1960_(query);
  });
}

/**
 * Guarda o actualiza una meta (subiendo nuevas imágenes a Drive si las hay).
 * @param {Object} payload
 * @return {Object}
 */
function guardarMeta(payload) {
  return handleRpc_(true, function () {
    if (!payload || typeof payload !== 'object') {
      throw new Error('No se recibieron los datos de la meta.');
    }

    const participant = findParticipantById_(payload.participantId);
    if (!participant) {
      throw new Error('Participante no reconocido. Vuelve a escribir tu nombre.');
    }

    const existing = payload.metaId ? findMetaById_(payload.metaId) : null;
    const targetMetaId = existing && existing.metaId ? existing.metaId : generateMetaId_();
    const existingIds = existing ? [existing.imagen1Id, existing.imagen2Id] : [];
    const resolvedIds = resolveMetaImages_(existingIds, payload.imagenes, {
      participantId: participant.participantId,
      nombreParticipante: participant.nombre,
      metaId: targetMetaId,
      titulo: payload.titulo
    });

    const saved = saveMetaRecord_({
      metaId: targetMetaId,
      participantId: participant.participantId,
      nombreParticipante: participant.nombre,
      area: payload.area,
      titulo: payload.titulo,
      declaracion: payload.declaracion,
      versiculoCita: payload.versiculoCita,
      versiculoTexto: payload.versiculoTexto,
      versiculoPersonalizado: payload.versiculoPersonalizado,
      fechaLimite: payload.fechaLimite,
      pasos: payload.pasos,
      imagen1Id: resolvedIds[0],
      imagen2Id: resolvedIds[1],
      imagen1Url: buildDriveFileUrl_(resolvedIds[0]),
      imagen2Url: buildDriveFileUrl_(resolvedIds[1]),
      oracion: payload.oracion,
      estado: 'COMPLETADA'
    });

    saved.imagenes = loadMetaImages_(saved);
    return saved;
  });
}

/**
 * Obtiene el detalle completo de una meta con sus imágenes en DataURL para editar/ver.
 * @param {string} metaId
 * @return {Object}
 */
function obtenerDetalleMeta(metaId) {
  return handleRpc_(true, function () {
    const meta = findMetaById_(metaId);
    if (!meta) {
      throw new Error('No encontramos la meta solicitada.');
    }
    meta.imagenes = loadMetaImages_(meta);
    return meta;
  });
}

/**
 * Genera el PDF imprimible de una meta guardada.
 * @param {string} metaId
 * @return {Object}
 */
function generarPdfMeta(metaId) {
  return handleRpc_(true, function () {
    return generateMetaPdfBase64_(metaId);
  });
}
