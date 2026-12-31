/**
 * Generación de documento PDF A4 imprimible en 1 sola página con estética de Póster Editorial.
 * Maquetación basada en <table> y fondos tintados de alto contraste para Blob.getAs(MimeType.PDF).
 */

const MESES_ES_PDF = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

const DEFAULT_PDF_THEME = {
  primario: '#312E81',
  heroBg: '#E0E7FF',
  claro: '#EEF2FF',
  badgeBg: '#C7D2FE',
  acento: '#4F46E5',
  borde: '#A5B4FC'
};

const PDF_AREA_THEMES = {
  'Salud Divina': {
    primario: '#065F46',
    heroBg: '#D1FAE5',
    claro: '#ECFDF5',
    badgeBg: '#A7F3D0',
    acento: '#10B981',
    borde: '#6EE7B7'
  },
  'Prosperidad': {
    primario: '#1E3A8A',
    heroBg: '#DBEAFE',
    claro: '#EFF6FF',
    badgeBg: '#FEF3C7',
    acento: '#F59E0B',
    borde: '#93C5FD'
  },
  'Ministerio y Encuentro': {
    primario: '#4C1D95',
    heroBg: '#EDE9FE',
    claro: '#F5F3FF',
    badgeBg: '#DDD6FE',
    acento: '#8B5CF6',
    borde: '#C4B5FD'
  },
  'Amor Incondicional y Perdón': {
    primario: '#9D174D',
    heroBg: '#FCE7F3',
    claro: '#FDF2F8',
    badgeBg: '#FBCFE8',
    acento: '#EC4899',
    borde: '#F9A8D4'
  },
  'Fe y Crecimiento Espiritual': {
    primario: '#312E81',
    heroBg: '#E0E7FF',
    claro: '#EEF2FF',
    badgeBg: '#C7D2FE',
    acento: '#6366F1',
    borde: '#A5B4FC'
  },
  'Familia Bendita': {
    primario: '#92400E',
    heroBg: '#FEF3C7',
    claro: '#FFFBEB',
    badgeBg: '#FDE68A',
    acento: '#D97706',
    borde: '#FCD34D'
  },
  'Semillas de Salvación': {
    primario: '#155E75',
    heroBg: '#CFFAFE',
    claro: '#ECFEFF',
    badgeBg: '#A5F3FC',
    acento: '#06B6D4',
    borde: '#67E8F9'
  },
  'Conexión con los Dones (Padres Espirituales)': {
    primario: '#3730A3',
    heroBg: '#E0E7FF',
    claro: '#EEF2FF',
    badgeBg: '#C7D2FE',
    acento: '#6366F1',
    borde: '#A5B4FC'
  },
  'Estudios / Personal': {
    primario: '#1E293B',
    heroBg: '#E2E8F0',
    claro: '#F8FAFC',
    badgeBg: '#CBD5E1',
    acento: '#3B82F6',
    borde: '#94A3B8'
  }
};

/**
 * Devuelve la paleta de colores editorial correspondiente al área de la meta.
 * @param {string} area
 * @return {{primario: string, heroBg: string, claro: string, badgeBg: string, acento: string, borde: string}}
 */
function getPdfAreaTheme_(area) {
  const key = String(area || '').trim();
  return PDF_AREA_THEMES[key] || DEFAULT_PDF_THEME;
}

/**
 * Escapa caracteres HTML peligrosos antes de renderizar en la plantilla PDF.
 * @param {*} value
 * @return {string}
 */
function escapeHtmlPdf_(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Capitaliza la primera letra de un texto para mejorar la presentación editorial.
 * @param {string} value
 * @return {string}
 */
function capitalizeFirst_(value) {
  const clean = String(value || '').trim();
  if (!clean) {
    return '';
  }
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Normaliza un segmento de texto para usarlo como nombre limpio de archivo PDF.
 * @param {string} value
 * @param {string} fallback
 * @param {number=} maxLen
 * @return {string}
 */
function slugifyPdfSegment_(value, fallback, maxLen) {
  let clean = String(value || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (maxLen && clean.length > maxLen) {
    clean = clean.slice(0, maxLen).replace(/_+$/g, '');
  }
  return clean || fallback || 'Archivo';
}

/**
 * Convierte una fecha YYYY-MM-DD a formato legible en español.
 * @param {string} isoDate
 * @return {string}
 */
function formatDateEs_(isoDate) {
  const clean = String(isoDate || '').trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return clean;
  }
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  if (monthIdx < 0 || monthIdx > 11) {
    return clean;
  }
  return day + ' de ' + MESES_ES_PDF[monthIdx] + ' de ' + year;
}

/**
 * Genera el bloque HTML de imágenes de visualización enmarcadas con altura adaptativa.
 * @param {string[]} imageDataUrls
 * @param {{primario: string, heroBg: string, claro: string, badgeBg: string, acento: string, borde: string}} theme
 * @param {boolean} compactMode
 * @return {string}
 */
function buildPdfImagesSection_(imageDataUrls, theme, compactMode) {
  if (!Array.isArray(imageDataUrls) || imageDataUrls.length === 0) {
    return '';
  }

  const singleMaxH = compactMode ? '125px' : '165px';
  const pairMaxH = compactMode ? '115px' : '145px';
  const cardGap = compactMode ? '7px' : '9px';

  let bodyHtml = '';
  if (imageDataUrls.length === 1) {
    bodyHtml =
      '<div class="image-single-wrap">' +
      '<img class="visual-img-single" style="max-height: ' + singleMaxH + ';" src="' + escapeHtmlPdf_(imageDataUrls[0]) + '" alt="Visualización" />' +
      '</div>';
  } else {
    bodyHtml =
      '<table class="images-grid" cellspacing="0" cellpadding="0"><tr>' +
      '<td class="image-cell"><img class="visual-img-pair" style="max-height: ' + pairMaxH + ';" src="' + escapeHtmlPdf_(imageDataUrls[0]) + '" alt="Visualización 1" /></td>' +
      '<td class="image-cell"><img class="visual-img-pair" style="max-height: ' + pairMaxH + ';" src="' + escapeHtmlPdf_(imageDataUrls[1]) + '" alt="Visualización 2" /></td>' +
      '</tr></table>';
  }

  return (
    '<div class="vision-board-card" style="border-top: 3px solid ' + theme.acento + '; margin-bottom: ' + cardGap + ';">' +
    bodyHtml +
    '<div class="vision-caption">Visualización de fe &bull; &laquo;La fe es la certeza de lo que se espera...&raquo; (Hebreos 11:1)</div>' +
    '</div>'
  );
}

/**
 * Renderiza una celda de tarjeta individual para un paso del plan de acción.
 * @param {Object} paso
 * @param {number} stepNum
 * @param {{primario: string, heroBg: string, claro: string, badgeBg: string, acento: string, borde: string}} theme
 * @return {string}
 */
function buildPdfStepCardCell_(paso, stepNum, theme) {
  const item = paso || {};
  const mesPill = item.mes
    ? '<div style="margin-top: 4px;">' +
      '<span class="step-month" style="background-color: ' + theme.claro + '; color: ' + theme.primario + '; border: 1px solid ' + theme.borde + ';">' +
      escapeHtmlPdf_(item.mes) +
      '</span></div>'
    : '';

  return (
    '<td class="step-td">' +
    '<div class="step-card" style="border-left: 4px solid ' + theme.acento + ';">' +
    '<table class="step-inner-table" cellspacing="0" cellpadding="0"><tr>' +
    '<td class="step-badge-col">' +
    '<span class="step-num-badge" style="background-color: ' + theme.claro + '; color: ' + theme.primario + '; border: 1.5px solid ' + theme.acento + ';">' + stepNum + '</span>' +
    '</td>' +
    '<td class="step-body-col">' +
    '<div class="step-text"><span class="step-check" style="color: ' + theme.acento + ';">&#9744;</span> ' +
    escapeHtmlPdf_(item.texto || '') +
    '</div>' +
    mesPill +
    '</td>' +
    '</tr></table>' +
    '</div>' +
    '</td>'
  );
}

/**
 * Renderiza los pasos prácticos como tarjetas compactas en rejilla de 2 columnas (1 columna si hay 1 paso).
 * @param {Object[]} pasos
 * @param {{primario: string, heroBg: string, claro: string, badgeBg: string, acento: string, borde: string}} theme
 * @return {string}
 */
function buildPdfStepsHtml_(pasos, theme) {
  if (!Array.isArray(pasos) || pasos.length === 0) {
    return '<div class="empty-steps">Sin pasos definidos todavía.</div>';
  }

  if (pasos.length === 1) {
    return (
      '<table class="steps-grid" cellspacing="0" cellpadding="0"><tr>' +
      buildPdfStepCardCell_(pasos[0], 1, theme) +
      '</tr></table>'
    );
  }

  let rowsHtml = '';
  for (let i = 0; i < pasos.length; i += 2) {
    const leftCell = buildPdfStepCardCell_(pasos[i], i + 1, theme);
    const rightCell = i + 1 < pasos.length
      ? buildPdfStepCardCell_(pasos[i + 1], i + 2, theme)
      : '<td class="step-td step-td-empty"></td>';
    rowsHtml += '<tr>' + leftCell + rightCell + '</tr>';
  }

  return '<table class="steps-grid" cellspacing="0" cellpadding="0">' + rowsHtml + '</table>';
}

/**
 * Construye el HTML completo en 1 sola página A4 con estética de Póster / Carta de Fe Imprimible.
 * @param {Object} meta
 * @param {string[]} imageDataUrls
 * @return {string}
 */
function buildMetaPdfHtml_(meta, imageDataUrls) {
  const config = getConfigMap_();
  const tituloEncuentro = String(config.TITULO_ENCUENTRO || APP_CONFIG.DEFAULT_TITULO_ENCUENTRO);
  const theme = getPdfAreaTheme_(meta.area);
  const pasos = Array.isArray(meta.pasos) ? meta.pasos : [];
  const displayTitle = capitalizeFirst_(meta.titulo);

  const totalTextLen =
    String(meta.declaracion || '').length +
    String(meta.versiculoTexto || '').length +
    String(meta.versiculoPersonalizado || '').length +
    String(meta.oracion || '').length;
  const compactMode = pasos.length >= 5 || totalTextLen > 650;
  const cardGap = compactMode ? '7px' : '9px';
  const cardPad = compactMode ? '8px 12px' : '10px 13px';

  const confesionHtml = meta.versiculoPersonalizado
    ? '<div class="personal-confession" style="border-left: 4px solid ' + theme.acento + ';">' +
      '<div class="confession-label" style="color: ' + theme.primario + ';">Mi Confesión Personal</div>' +
      '<div class="confession-text">&laquo;' + escapeHtmlPdf_(meta.versiculoPersonalizado) + '&raquo;</div>' +
      '</div>'
    : '';

  const versiculoHtml = meta.versiculoCita || meta.versiculoTexto
    ? '<div class="section-card" style="background-color: ' + theme.claro + '; border: 1px solid ' + theme.borde + '; padding: ' + cardPad + '; margin-bottom: ' + cardGap + ';">' +
      '<div class="section-label" style="color: ' + theme.primario + ';">Semilla de la Palabra &bull; Mi Base Bíblica</div>' +
      '<div class="verse-pill-wrap">' +
      '<span class="verse-pill" style="background-color: ' + theme.badgeBg + '; color: ' + theme.primario + '; border: 1px solid ' + theme.acento + ';">' +
      escapeHtmlPdf_(meta.versiculoCita || 'Versículo de respaldo') +
      '</span>' +
      '</div>' +
      '<div class="verse-text">"' + escapeHtmlPdf_(meta.versiculoTexto || '') + '"</div>' +
      confesionHtml +
      '</div>'
    : '';

  return (
    '<!DOCTYPE html>' +
    '<html lang="es">' +
    '<head>' +
    '<meta charset="UTF-8" />' +
    '<style>' +
    '@page { size: A4; margin: 9mm 10mm; }' +
    'body { font-family: Arial, Helvetica, sans-serif; color: #1e293b; margin: 0; padding: 0; line-height: 1.42; font-size: 11.5px; background-color: #ffffff; }' +
    '.hero-banner { background-color: ' + theme.heroBg + '; border: 1.5px solid ' + theme.borde + '; border-top: 5px solid ' + theme.acento + '; border-radius: 12px; padding: 12px 16px; margin-bottom: ' + cardGap + '; page-break-inside: avoid; }' +
    '.hero-badges { margin-bottom: 5px; }' +
    '.badge-event { display: inline-block; background-color: #ffffff; color: ' + theme.primario + '; border: 1px solid ' + theme.borde + '; font-size: 9px; font-weight: bold; padding: 2px 9px; border-radius: 12px; text-transform: uppercase; letter-spacing: 0.4px; }' +
    '.badge-area { display: inline-block; background-color: ' + theme.badgeBg + '; color: ' + theme.primario + '; border: 1px solid ' + theme.acento + '; font-size: 9px; font-weight: bold; padding: 2px 9px; border-radius: 12px; margin-left: 6px; }' +
    '.meta-title { font-size: 20px; font-weight: bold; color: ' + theme.primario + '; margin: 5px 0 8px 0; line-height: 1.2; }' +
    '.hero-info-bar { width: 100%; border-collapse: collapse; border-top: 1px solid ' + theme.borde + '; }' +
    '.hero-info-cell { padding-top: 6px; font-size: 11px; color: #334155; }' +
    '.hero-info-right { text-align: right; }' +
    '.hero-pill { display: inline-block; background-color: #ffffff; color: #0f172a; border: 1px solid ' + theme.borde + '; border-radius: 10px; padding: 2px 9px; font-size: 10.5px; }' +
    '.vision-board-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 11px; text-align: center; page-break-inside: avoid; }' +
    '.image-single-wrap { text-align: center; }' +
    '.visual-img-single { max-width: 100%; border-radius: 9px; border: 1px solid #cbd5e1; }' +
    '.images-grid { width: 100%; border-collapse: collapse; }' +
    '.image-cell { width: 50%; padding: 0 5px; text-align: center; vertical-align: middle; }' +
    '.visual-img-pair { width: 100%; border-radius: 9px; border: 1px solid #cbd5e1; }' +
    '.vision-caption { margin-top: 5px; font-size: 9.5px; font-style: italic; color: #64748b; }' +
    '.section-card { border-radius: 10px; page-break-inside: avoid; }' +
    '.faith-card { background-color: #fffbeb; border: 1px solid #fde68a; border-left: 6px solid #f59e0b; border-radius: 10px; padding: ' + cardPad + '; margin-bottom: ' + cardGap + '; page-break-inside: avoid; }' +
    '.section-label { font-size: 9.5px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }' +
    '.faith-label { color: #b45309; }' +
    '.faith-quote { font-size: 13.5px; font-weight: bold; color: #78350f; line-height: 1.38; white-space: pre-wrap; }' +
    '.verse-pill-wrap { margin-bottom: 5px; }' +
    '.verse-pill { display: inline-block; font-size: 10.5px; font-weight: bold; padding: 2px 10px; border-radius: 12px; }' +
    '.verse-text { font-size: 11.5px; color: #1e293b; line-height: 1.42; }' +
    '.personal-confession { margin-top: 7px; padding: 7px 10px; background-color: #ffffff; border-radius: 6px; }' +
    '.confession-label { font-size: 9px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }' +
    '.confession-text { font-size: 11.5px; font-style: italic; color: #1e293b; }' +
    '.steps-container { background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px 6px 12px; margin-bottom: ' + cardGap + '; page-break-inside: avoid; }' +
    '.steps-grid { width: 100%; border-collapse: separate; border-spacing: 5px; margin: 0 -5px; }' +
    '.step-td { width: 50%; vertical-align: top; }' +
    '.step-td-empty { border: none; background: transparent; }' +
    '.step-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 7px 9px; }' +
    '.step-inner-table { width: 100%; border-collapse: collapse; }' +
    '.step-badge-col { width: 26px; vertical-align: top; padding-top: 1px; }' +
    '.step-num-badge { display: inline-block; font-size: 10px; font-weight: bold; border-radius: 6px; padding: 1px 6px; text-align: center; }' +
    '.step-body-col { vertical-align: top; padding-left: 4px; }' +
    '.step-check { font-size: 12px; font-weight: bold; }' +
    '.step-text { font-size: 11.5px; font-weight: bold; color: #0f172a; line-height: 1.35; }' +
    '.step-month { display: inline-block; border-radius: 10px; padding: 1px 7px; font-size: 9px; font-weight: bold; }' +
    '.empty-steps { font-size: 11px; color: #64748b; font-style: italic; }' +
    '.prayer-card { background-color: #f8fafc; border: 1px solid #cbd5e1; border-top: 4px solid ' + theme.acento + '; border-radius: 10px; padding: ' + cardPad + '; margin-bottom: 0; page-break-inside: avoid; }' +
    '.prayer-text { font-size: 11.5px; color: #1e293b; line-height: 1.45; white-space: pre-wrap; }' +
    '.prayer-signature { margin-top: 8px; padding-top: 6px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #475569; text-align: center; }' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<div class="hero-banner">' +
    '<div class="hero-badges">' +
    '<span class="badge-event">' + escapeHtmlPdf_(tituloEncuentro) + '</span>' +
    '<span class="badge-area">' + escapeHtmlPdf_(meta.area) + '</span>' +
    '</div>' +
    '<div class="meta-title">' + escapeHtmlPdf_(displayTitle) + '</div>' +
    '<table class="hero-info-bar" cellspacing="0" cellpadding="0"><tr>' +
    '<td class="hero-info-cell"><span class="hero-pill">Participante: <strong>' + escapeHtmlPdf_(meta.nombreParticipante) + '</strong></span></td>' +
    '<td class="hero-info-cell hero-info-right"><span class="hero-pill">Fecha límite: <strong>' + escapeHtmlPdf_(formatDateEs_(meta.fechaLimite)) + '</strong></span></td>' +
    '</tr></table>' +
    '</div>' +
    buildPdfImagesSection_(imageDataUrls, theme, compactMode) +
    '<div class="faith-card">' +
    '<div class="section-label faith-label">Mi Declaración de Fe (En Presente)</div>' +
    '<div class="faith-quote">&ldquo;' + escapeHtmlPdf_(meta.declaracion) + '&rdquo;</div>' +
    '</div>' +
    versiculoHtml +
    '<div class="steps-container">' +
    '<div class="section-label" style="color: ' + theme.primario + ';">Plan de Acción &bull; Pasos para Alcanzarla</div>' +
    buildPdfStepsHtml_(pasos, theme) +
    '</div>' +
    '<div class="prayer-card">' +
    '<div class="section-label" style="color: ' + theme.primario + ';">Mi Oración Personal a Dios</div>' +
    '<div class="prayer-text">' + escapeHtmlPdf_(meta.oracion) + '</div>' +
    '<div class="prayer-signature">Declarado y entregado a Dios por <strong>' + escapeHtmlPdf_(meta.nombreParticipante) + '</strong> &bull; Encuentro de Amistad &bull; <em>Hebreos 11:6 &mdash; Sin fe es imposible agradar a Dios</em></div>' +
    '</div>' +
    '</body>' +
    '</html>'
  );
}

/**
 * Genera el PDF en Base64 de una meta guardada (incluyendo sus imágenes desde Drive).
 * El nombre del archivo combina título de la meta y nombre del participante.
 * @param {string} metaId
 * @return {{ok: boolean, fileName: string, base64: string}}
 */
function generateMetaPdfBase64_(metaId) {
  const meta = findMetaById_(metaId);
  if (!meta) {
    throw new Error('No se encontró la meta solicitada para generar el PDF.');
  }

  const images = loadMetaImages_(meta);
  const imageDataUrls = images.map(function (img) {
    return img.dataUrl;
  });

  const titleSlug = slugifyPdfSegment_(meta.titulo, 'Mi_Meta', 36);
  const userSlug = slugifyPdfSegment_(meta.nombreParticipante, 'Participante', 24);
  const pdfFileName = 'Meta_' + titleSlug + '_-_' + userSlug + '.pdf';

  const html = buildMetaPdfHtml_(meta, imageDataUrls);
  const pdfBlob = Utilities.newBlob(html, 'text/html', titleSlug + '.html').getAs(MimeType.PDF);

  return {
    ok: true,
    fileName: pdfFileName,
    base64: Utilities.base64Encode(pdfBlob.getBytes())
  };
}
