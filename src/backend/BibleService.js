/**
 * Buscador bíblico en Reina-Valera 1960 (RVR1960) con normalización en español y caché.
 */
const BIBLE_BOOKS_DATA = [
  [1, 'Génesis', ['genesis', 'gn', 'gen']],
  [2, 'Éxodo', ['exodo', 'ex']],
  [3, 'Levítico', ['levitico', 'lv', 'lev']],
  [4, 'Números', ['numeros', 'nm', 'num']],
  [5, 'Deuteronomio', ['deuteronomio', 'dt', 'deut']],
  [6, 'Josué', ['josue', 'jos']],
  [7, 'Jueces', ['jueces', 'jue']],
  [8, 'Rut', ['rut', 'rt']],
  [9, '1 Samuel', ['1 samuel', '1samuel', '1 sm', '1sm', '1 s', '1s']],
  [10, '2 Samuel', ['2 samuel', '2samuel', '2 sm', '2sm', '2 s', '2s']],
  [11, '1 Reyes', ['1 reyes', '1reyes', '1 r', '1r', '1 re', '1re']],
  [12, '2 Reyes', ['2 reyes', '2reyes', '2 r', '2r', '2 re', '2re']],
  [13, '1 Crónicas', ['1 cronicas', '1cronicas', '1 cr', '1cr']],
  [14, '2 Crónicas', ['2 cronicas', '2cronicas', '2 cr', '2cr']],
  [15, 'Esdras', ['esdras', 'esd']],
  [16, 'Nehemías', ['nehemias', 'neh']],
  [17, 'Ester', ['ester', 'est']],
  [18, 'Job', ['job']],
  [19, 'Salmos', ['salmos', 'salmo', 'sal']],
  [20, 'Proverbios', ['proverbios', 'proverbio', 'prov', 'pr']],
  [21, 'Eclesiastés', ['eclesiastes', 'ec', 'ecl']],
  [22, 'Cantares', ['cantares', 'cantar de los cantares', 'cnt', 'ct']],
  [23, 'Isaías', ['isaias', 'is', 'isa']],
  [24, 'Jeremías', ['jeremias', 'jer']],
  [25, 'Lamentaciones', ['lamentaciones', 'lm', 'lam']],
  [26, 'Ezequiel', ['ezequiel', 'ez', 'eze']],
  [27, 'Daniel', ['daniel', 'dn', 'dan']],
  [28, 'Oseas', ['oseas', 'os']],
  [29, 'Joel', ['joel', 'jl']],
  [30, 'Amós', ['amos', 'am']],
  [31, 'Abdías', ['abdias', 'abd']],
  [32, 'Jonás', ['jonas', 'jon']],
  [33, 'Miqueas', ['miqueas', 'mi', 'miq']],
  [34, 'Nahúm', ['nahum', 'nah', 'na']],
  [35, 'Habacuc', ['habacuc', 'hab']],
  [36, 'Sofonías', ['sofonias', 'sof']],
  [37, 'Hageo', ['hageo', 'hag']],
  [38, 'Zacarías', ['zacarias', 'zac']],
  [39, 'Malaquías', ['malaquias', 'mal']],
  [40, 'Mateo', ['mateo', 'mt', 'mat']],
  [41, 'Marcos', ['marcos', 'mr', 'mc', 'mar']],
  [42, 'Lucas', ['lucas', 'lc', 'luc']],
  [43, 'Juan', ['juan', 'jn']],
  [44, 'Hechos', ['hechos', 'hechos de los apostoles', 'hch', 'hec']],
  [45, 'Romanos', ['romanos', 'rom', 'ro']],
  [46, '1 Corintios', ['1 corintios', '1corintios', '1 cor', '1cor', '1 co', '1co']],
  [47, '2 Corintios', ['2 corintios', '2corintios', '2 cor', '2cor', '2 co', '2co']],
  [48, 'Gálatas', ['galatas', 'gal']],
  [49, 'Efesios', ['efesios', 'ef']],
  [50, 'Filipenses', ['filipenses', 'fil', 'flp']],
  [51, 'Colosenses', ['colosenses', 'col']],
  [52, '1 Tesalonicenses', ['1 tesalonicenses', '1tesalonicenses', '1 ts', '1ts', '1 tes', '1tes']],
  [53, '2 Tesalonicenses', ['2 tesalonicenses', '2tesalonicenses', '2 ts', '2ts', '2 tes', '2tes']],
  [54, '1 Timoteo', ['1 timoteo', '1timoteo', '1 tim', '1tim', '1 ti', '1ti']],
  [55, '2 Timoteo', ['2 timoteo', '2timoteo', '2 tim', '2tim', '2 ti', '2ti']],
  [56, 'Tito', ['tito', 'tit']],
  [57, 'Filemón', ['filemon', 'flm']],
  [58, 'Hebreos', ['hebreos', 'heb']],
  [59, 'Santiago', ['santiago', 'stg', 'st']],
  [60, '1 Pedro', ['1 pedro', '1pedro', '1 pe', '1pe', '1 p', '1p']],
  [61, '2 Pedro', ['2 pedro', '2pedro', '2 pe', '2pe', '2 p', '2p']],
  [62, '1 Juan', ['1 juan', '1juan', '1 jn', '1jn']],
  [63, '2 Juan', ['2 juan', '2juan', '2 jn', '2jn']],
  [64, '3 Juan', ['3 juan', '3juan', '3 jn', '3jn']],
  [65, 'Judas', ['judas', 'jud']],
  [66, 'Apocalipsis', ['apocalipsis', 'ap', 'apoc']]
];

const BIBLE_BOOKS_MAP = (function () {
  const map = {};
  for (let i = 0; i < BIBLE_BOOKS_DATA.length; i++) {
    const id = BIBLE_BOOKS_DATA[i][0];
    const name = BIBLE_BOOKS_DATA[i][1];
    const aliases = BIBLE_BOOKS_DATA[i][2];
    for (let j = 0; j < aliases.length; j++) {
      map[aliases[j]] = { id: id, name: name };
    }
  }
  return map;
})();

/**
 * Normaliza texto para búsqueda de libro bíblico (sin tildes, minúsculas, espacios simples).
 * @param {string} str
 * @return {string}
 */
function normalizeBibleKey_(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Parsea una referencia bíblica en español (ej. "Filipenses 4:13", "Sal 23:1-3", "1 Juan 5.14").
 * @param {string} query
 * @return {Object}
 */
function parseBibleReference_(query) {
  const normalized = normalizeBibleKey_(query);
  if (!normalized) {
    return { ok: false, error: 'Escribe una cita bíblica, por ejemplo "Filipenses 4:13".' };
  }

  const match = normalized.match(/^([1-3]?\s*[a-z ]+?)\s+(\d+)\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!match) {
    return {
      ok: false,
      error: 'Formato no reconocido. Prueba con "Libro Capítulo:Versículo", por ejemplo "Filipenses 4:13" o "Salmos 23:1-3".'
    };
  }

  const rawBook = match[1].trim();
  const book = BIBLE_BOOKS_MAP[rawBook];
  if (!book) {
    return {
      ok: false,
      error: 'No encontramos el libro "' + match[1].trim() + '". Verifica el nombre o escríbelo manualmente.'
    };
  }

  const chapter = parseInt(match[2], 10);
  const verseStart = parseInt(match[3], 10);
  const verseEnd = match[4] ? parseInt(match[4], 10) : verseStart;

  if (isNaN(chapter) || chapter < 1 || isNaN(verseStart) || verseStart < 1 || verseEnd < verseStart) {
    return {
      ok: false,
      error: 'El número de capítulo o versículo no es válido.'
    };
  }

  const verseRangeLabel = verseEnd > verseStart ? verseStart + '-' + verseEnd : String(verseStart);
  return {
    ok: true,
    bookId: book.id,
    bookName: book.name,
    chapter: chapter,
    verseStart: verseStart,
    verseEnd: verseEnd,
    canonicalRef: book.name + ' ' + chapter + ':' + verseRangeLabel
  };
}

/**
 * Consulta una cita bíblica en Reina-Valera 1960 usando caché de 6 horas.
 * Nunca lanza excepción al usuario final: ante fallo devuelve ok:false con mensaje amable.
 *
 * @param {string} query
 * @return {Object}
 */
function searchVerseRVR1960_(query) {
  const parsed = parseBibleReference_(query);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const cache = CacheService.getScriptCache();
  const cacheKey = 'rvr1960_' + parsed.bookId + '_' + parsed.chapter;
  let chapterVerses = null;

  try {
    const cachedRaw = cache.get(cacheKey);
    if (cachedRaw) {
      chapterVerses = JSON.parse(cachedRaw);
    }
  } catch (err) {
    chapterVerses = null;
  }

  if (!Array.isArray(chapterVerses)) {
    try {
      const url = 'https://bolls.life/get-text/RV1960/' + parsed.bookId + '/' + parsed.chapter + '/';
      const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      if (response.getResponseCode() !== 200) {
        return {
          ok: false,
          message: 'No pudimos descargar esa cita automáticamente. Puedes verificar la cita o escribir el texto manualmente.'
        };
      }
      chapterVerses = JSON.parse(response.getContentText());
      if (Array.isArray(chapterVerses) && chapterVerses.length > 0) {
        try {
          cache.put(cacheKey, JSON.stringify(chapterVerses), 21600);
        } catch (cacheErr) {
          // Ignorar si supera el tamaño máximo de caché
        }
      }
    } catch (fetchErr) {
      return {
        ok: false,
        message: 'No pudimos descargar esa cita automáticamente. Puedes verificar la cita o escribir el texto manualmente.'
      };
    }
  }

  if (!Array.isArray(chapterVerses)) {
    return {
      ok: false,
      message: 'No pudimos descargar esa cita automáticamente. Puedes verificar la cita o escribir el texto manualmente.'
    };
  }

  const selectedTexts = [];
  for (let i = 0; i < chapterVerses.length; i++) {
    const item = chapterVerses[i];
    const vNum = parseInt(item && item.verse, 10);
    if (vNum >= parsed.verseStart && vNum <= parsed.verseEnd && item.text) {
      const cleanText = String(item.text)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleanText) {
        selectedTexts.push(cleanText);
      }
    }
  }

  if (selectedTexts.length === 0) {
    return {
      ok: false,
      message: 'Esa cita no aparece en el capítulo indicado. Verifica los versículos o escribe el texto manualmente.'
    };
  }

  return {
    ok: true,
    cita: parsed.canonicalRef,
    texto: selectedTexts.join(' '),
    version: 'RVR1960'
  };
}
