/**
 * German vocabulary utilities: parse the original dictionary cell into
 * article / plural / lemma / word type, and fold text for tolerant search.
 * Shared by the seeder, the admin importer and the public search endpoint.
 */

const ARTICLE_RE = /^(der|die|das)\s+/i;

const ADJECTIVES = new Set([
  'alt', 'verheiratet', 'richtig', 'falsch', 'allein', 'beruflich', 'geschrieben', 'groß',
  'schön', 'teuer', 'hässlich', 'günstig', 'modern', 'praktisch', 'klein', 'weiß', 'gelb',
  'orange', 'rot', 'grün', 'blau', 'braun', 'schwarz', 'dunkel', 'hell', 'gut', 'sehr',
  'neu', 'geschieden', 'viel', 'viele', 'wenig', 'kurz', 'lang', 'leicht', 'schwer',
  'kalt', 'warm', 'schnell', 'langsam', 'frei', 'sicher', 'möglich', 'wichtig', 'einfach',
]);

// Words that should never trigger an Unsplash lookup on the detail page.
const ABSTRACT = new Set([
  'musik', 'information', 'gespräch', 'herkunft', 'alter', 'familienstand', 'studium',
  'zeit', 'million', 'preis', 'punkt', 'zahl', 'glück', 'problem', 'menge', 'farbe',
  'sprache', 'arbeit', 'hunger', 'traum', 'albtraum', 'nachricht', 'termin', 'beruf',
  'ausbildung', 'moment', 'bedeutung', 'beispiel', 'regel', 'grammatik', 'wissen',
  'erinnerung', 'gefühl', 'gedanke', 'möglichkeit', 'qualität', 'anzahl', 'dauer',
  'entwicklung', 'erfahrung', 'gesundheit', 'kultur', 'gesellschaft', 'wirtschaft',
  'wissenschaft', 'technik', 'verkehr', 'umwelt', 'einheit', 'stellung', 'stelle',
  'verwandte', 'ehefrau', 'ehemann', 'familie', 'eltern', 'geschwister', 'grosseltern',
]);

const VERB_OVERRIDES = new Set([
  'schau', 'bitte', 'schon', 'werden', 'wissen', 'möchten', 'mussen', 'dürfen', 'können',
  'sollen', 'wollen', 'geben', 'nehmen', 'bringen', 'halten', 'legen', 'stellen', 'setzen',
]);

/** Fold for search: umlauts become their base letter, apostrophes disappear. */
function fold(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02bd`´‘’]/g, '')
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Alternative fold where umlauts become ae/oe/ue (how Germans type them). */
function foldAe(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02bd`´‘’]/g, '')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanLemma(value) {
  return String(value || '')
    .replace(/\((?:Pl\.|Sg\.|LG)\)/gi, '')
    .replace(/[()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse a German dictionary cell such as `der Arzt, ¨-e` or `heißt (heißen)`.
 * The original cell is always preserved in `german`.
 */
function parseGerman(raw) {
  const german = String(raw || '').trim();
  let article = null;
  let rest = german;

  const articleMatch = german.match(ARTICLE_RE);
  if (articleMatch) {
    article = articleMatch[1].toLowerCase();
    rest = german.slice(articleMatch[0].length);
  }

  let pluralEnding = null;
  const commaIndex = rest.indexOf(',');
  const candidate = commaIndex > -1 ? rest.slice(commaIndex + 1).split('/')[0].trim() : '';
  const looksLikePlural = /^[¨-]?-{1,2}[a-zäöüß]*$|^[A-Za-zäöüß]+(?:n|en|er|s|ien|nen)$/.test(candidate);
  if (article && commaIndex > -1 && looksLikePlural) {
    pluralEnding = candidate || null;
    rest = rest.slice(0, commaIndex).trim();
  }

  const infinitive = rest.match(/\(([a-zA-ZäöüÄÖÜß]+(?:en|ern|eln|sein|rt))\)\s*$/);
  let kind = 'other';
  let lemma = cleanLemma(rest);
  const isPhraseLike = /[?!…]/.test(lemma);

  if (isPhraseLike && !infinitive) {
    kind = 'phrase';
  } else if (infinitive) {
    kind = 'verb';
    lemma = infinitive[1].toLowerCase();
  } else if (article) {
    kind = 'noun';
  } else {
    const bare = lemma.toLowerCase();
    const conjugated = /^(ich|du|er|sie|es|wir|ihr|man)\b/.test(bare) || /\b(ist|sind|bin|bist|hat|hast)\b/.test(bare);
    const infinitiveLike = /^(?!kein|dein|mein|ein|sein)[a-zäöüß]+(?:en|ern|eln)$/.test(bare);
    if (conjugated || infinitiveLike || VERB_OVERRIDES.has(bare)) {
      kind = 'verb';
    } else if (ADJECTIVES.has(bare) || bare.endsWith('-') && !/\s/.test(bare)) {
      kind = 'adjective';
    } else if (/\s/.test(lemma) || /[?!…]/.test(lemma)) {
      kind = 'phrase';
    }
  }

  const imageQuery = kind === 'noun' && !ABSTRACT.has(fold(lemma)) ? cleanLemma(lemma) : null;

  return {
    german,
    article,
    pluralEnding,
    lemma,
    kind,
    imageQuery,
    germanFold: fold(german.replace(ARTICLE_RE, '').split(',')[0]),
    germanFoldAe: foldAe(german.replace(ARTICLE_RE, '').split(',')[0]),
  };
}

/** Parse the full seed text into [{lessonNumber, words:[...]}] with dedupe. */
function parseSeed(text) {
  const result = [];
  let current = null;
  const seen = new Set();

  String(text || '').split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('###')) {
      const match = trimmed.match(/Lektion\s+(\d+)/i);
      current = { lessonNumber: match ? Number(match[1]) : result.length + 1, lines: [] };
      result.push(current);
      return;
    }
    if (!current) return;
    const eq = trimmed.indexOf('=');
    if (eq < 1) return;
    const german = trimmed.slice(0, eq).trim();
    const uzbek = trimmed.slice(eq + 1).trim();
    if (!german || !uzbek) return;
    const key = `${fold(german)}`;
    if (seen.has(key)) return;
    seen.add(key);
    current.lines.push({ german, uzbek, ...parseGerman(german), uzbekFold: fold(uzbek) });
  });

  return result;
}

module.exports = { fold, foldAe, parseGerman, parseSeed, cleanLemma };
