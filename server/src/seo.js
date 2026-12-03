/**
 * Server-side SEO: real HTML for crawlers, JSON-LD, multi-sitemap and robots.
 * Everything here is public-only; auth, games, profile and the secret admin
 * path are never included in a sitemap or prerendered with indexable metadata.
 */
const config = require('./config');
const { all, get, getSettings } = require('./db');

const SITE = config.siteUrl;
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const text = (value, max = 160) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const strip = (value) => String(value || '').replace(/```[\s\S]*?```/g, ' ').replace(/[#*_>`]/g, ' ').replace(/\s+/g, ' ').trim();
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const path = (value) => `/${String(value || '').replace(/^\/+|\/+$/g, '')}`;

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/ß/g, 'ss').replace(/ä/gi, 'ae').replace(/ö/gi, 'oe').replace(/ü/gi, 'ue')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 70) || 'soz';
}
const wordSlug = (row) => `${slugify(row.lemma || row.german)}-${row.id}`;
const wordIdFromSlug = (slug) => {
  const match = String(slug || '').match(/-(\d+)$/);
  return match ? Number(match[1]) : 0;
};

const STATIC_PAGES = [
  ['/', '1.0', 'home'], ['/darslar', '0.9', 'daily'], ['/lugat', '0.9', 'daily'],
  ['/darajalar', '0.9', 'weekly'], ['/grammatika', '0.8', 'weekly'],
  ['/oqish', '0.8', 'weekly'], ['/tinglash', '0.8', 'weekly'],
  ['/imtihon', '0.9', 'weekly'], ['/yol-xaritasi', '0.7', 'weekly'],
  ['/ai-suhbat', '0.7', 'weekly'], ['/ai-yozish', '0.7', 'weekly'],
  ['/sertifikatlar', '0.6', 'weekly'], ['/sertifikat-namunasi', '0.5', 'monthly'], ['/blog', '0.7', 'weekly'],
  ['/biz-haqimizda', '0.6', 'monthly'], ['/aloga', '0.6', 'monthly'],
  ['/maxfiylik', '0.4', 'monthly'], ['/shartlar', '0.4', 'monthly'],
];

const indexFile = () => {
  try {
    const fs = require('node:fs');
    const nodePath = require('node:path');
    const candidates = [
      nodePath.resolve(__dirname, '../../client/dist/index.html'),
      nodePath.resolve(__dirname, '../client/dist/index.html'),
      nodePath.resolve(process.cwd(), 'client/dist/index.html'),
    ];
    const file = candidates.find((candidate) => fs.existsSync(candidate));
    return file ? fs.readFileSync(file, 'utf8') : '';
  } catch { return ''; }
};
let cachedIndex = null;
const baseHtml = () => {
  if (cachedIndex === null) cachedIndex = indexFile();
  return cachedIndex;
};

function breadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item.name, item: `${SITE}${item.path}`,
    })),
  };
}

function faq(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question', name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

function layout({ heading, lead, sections = [], links = [] }) {
  return `<div class="container" style="padding:28px 0 56px">
    <nav aria-label="Yo‘l" style="font-size:13px;color:#5b605b;margin-bottom:18px">Worthub / ${escape(heading)}</nav>
    <h1 style="font-family:Unbounded,Manrope,sans-serif;font-size:clamp(28px,4vw,46px);line-height:1.1;margin:0 0 14px">${escape(heading)}</h1>
    ${lead ? `<p style="max-width:72ch;font-size:18px;line-height:1.6;color:#3d423e">${escape(lead)}</p>` : ''}
    ${sections.map((section) => `<section style="margin-top:28px">
      ${section.heading ? `<h2 style="font-family:Unbounded,Manrope,sans-serif;font-size:24px;margin:0 0 10px">${escape(section.heading)}</h2>` : ''}
      ${(section.paragraphs || []).map((paragraph) => `<p style="max-width:72ch;line-height:1.7;color:#3d423e">${escape(paragraph)}</p>`).join('')}
      ${section.items?.length ? `<ul style="line-height:1.9;max-width:72ch">${section.items.map((item) => `<li>${item.href ? `<a href="${escape(item.href)}">${escape(item.label)}</a>` : escape(item)}</li>`).join('')}</ul>` : ''}
    </section>`).join('')}
    ${links.length ? `<nav aria-label="Ichki havolalar" style="margin-top:30px;display:flex;gap:10px;flex-wrap:wrap">${links.map((link) => `<a href="${escape(link.href)}" style="border:1px solid #dcd8cb;border-radius:999px;padding:8px 14px;color:#171a17;text-decoration:none">${escape(link.label)}</a>`).join('')}</nav>` : ''}
  </div>`;
}

/** Build title/description/body/JSON-LD for a public path. */
async function metadata(reqPath) {
  const settings = await getSettings();
  const clean = path(decodeURIComponent(reqPath.split('?')[0]));
  const siteTitle = settings.seo_title || 'Worthub — Nemis–o‘zbek lug‘ati';
  const siteDescription = settings.seo_description || 'Nemis tilini o‘zbeklar uchun lug‘at, darslar va mashqlar bilan o‘rganing.';
  const canonical = `${SITE}${clean === '/' ? '/' : clean}`;
  let override = null;
  try { override = await get('SELECT * FROM seo_overrides WHERE path = ?', clean); } catch { override = null; }
  const meta = (title, description, body, jsonLd = [], type = 'website') => ({
    title: override?.title ? override.title : (title ? `${title} — Worthub` : siteTitle),
    description: text(override?.description || description || siteDescription),
    canonical, body, jsonLd, type,
    noindex: Boolean(override?.noindex),
    ogImage: override?.og_image || '',
  });

  if (clean === '/') {
    const [levels, words, grammar, tests] = await Promise.all([
      all('SELECT slug, title, description FROM levels ORDER BY sort_order LIMIT 12'),
      get('SELECT COUNT(*) AS total FROM words'),
      get("SELECT COUNT(*) AS total FROM grammar_lessons WHERE status = 'published'"),
      get("SELECT COUNT(*) AS total FROM tests WHERE status = 'published'"),
    ]);
    return meta(settings.seo_title || siteTitle, siteDescription, layout({
      heading: 'Nemis tilini o‘zbek tilida o‘rganing',
      lead: `${Number(words?.total || 0)} ta so‘z, ${Number(grammar?.total || 0)} ta grammatika darsi, ${Number(tests?.total || 0)} ta namuna test va AI suhbat — A1.1 dan C1.2 gacha.`,
      sections: [{ heading: 'Darajalar', items: levels.map((level) => ({ label: `${level.title} — ${level.description}`, href: `/darajalar/${level.slug}` })) }],
      links: [{ href: '/darslar', label: 'Darslar' }, { href: '/imtihon', label: 'Imtihon' }, { href: '/ai-suhbat', label: 'AI Suhbat' }],
    }), [{
      '@context': 'https://schema.org', '@type': 'WebSite', name: 'Worthub', url: `${SITE}/`, inLanguage: 'uz',
      potentialAction: { '@type': 'SearchAction', target: `${SITE}/lugat?search={search_term_string}`, 'query-input': 'required name=search_term_string' },
    }, {
      '@context': 'https://schema.org', '@type': 'Organization', name: 'Worthub', url: `${SITE}/`,
      logo: `${SITE}/icon-192.png`, email: settings.contact_email || 'assalom@worthub.uz',
    }]);
  }

  if (clean === '/lugat') {
    const words = await all('SELECT id, german, lemma, article, uzbek FROM words ORDER BY id LIMIT 30');
    return meta('Nemis–o‘zbek lug‘ati', 'Nemis va o‘zbek tillari bo‘yicha izohli lug‘at: tarjima, artikl, misollar va talaffuz.',
      layout({ heading: 'Nemis–o‘zbek lug‘ati', lead: 'So‘zlarni nemischa yoki o‘zbekcha qidiring. Har bir so‘zda artikl, tarjima va misol bor.', sections: [{ heading: 'Ommabop so‘zlar', items: words.map((word) => ({ label: `${word.german} — ${word.uzbek}`, href: `/lugat/${wordSlug(word)}` })) }] }));
  }

  const wordMatch = clean.match(/^\/lugat\/([^/]+)$/);
  if (wordMatch) {
    const id = wordIdFromSlug(wordMatch[1]);
    const word = id ? await get('SELECT * FROM words WHERE id = ?', id) : null;
    if (!word) return null;
    const title = `${word.german} — ${word.uzbek}`;
    return meta(title, `${word.german} nemis tilida: ${word.uzbek}. Artikl, talaffuz va misollar bilan.`, layout({
      heading: `${word.german} — ${word.uzbek}`,
      lead: word.example_de || `${word.german} so‘zining o‘zbekcha tarjimasi.`,
      sections: [
        { heading: 'Ma’nosi', paragraphs: [`${word.german} — ${word.uzbek}.`, word.example_de ? `Misol: ${word.example_de}` : '', word.example_uz ? `Tarjima: ${word.example_uz}` : ''].filter(Boolean) },
        { heading: 'Yana o‘rganing', items: [{ label: 'Barcha so‘zlar', href: '/lugat' }, { label: 'Grammatika darslari', href: '/grammatika' }] },
      ],
    }), [{
      '@context': 'https://schema.org', '@type': 'DefinedTerm', name: word.german, description: word.uzbek,
      inLanguage: 'de', url: canonical,
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Lug‘at', path: '/lugat' }, { name: word.german, path: clean }])]);
  }

  if (clean === '/darajalar' || clean === '/darslar') {
    const levels = await all(`SELECT l.*, (SELECT COUNT(*) FROM lessons ls WHERE ls.level_id = l.id) AS lesson_count,
      (SELECT COUNT(*) FROM grammar_lessons g WHERE g.level_id = l.id AND g.status='published') AS grammar_count
      FROM levels l ORDER BY l.sort_order`);
    return meta(clean === '/darslar' ? 'Darslar: A1.1–C1.2' : 'Nemis tili darajalari', 'A1.1 dan C1.2 gacha bosqichma-bosqich nemis tili kursi: so‘zlar, grammatika, o‘qish va tinglash.',
      layout({ heading: clean === '/darslar' ? 'Darslar: A1.1–C1.2' : 'Nemis tili darajalari', lead: 'Har bir daraja so‘z boyligi, grammatika, o‘qish va tinglash mashqlarini birlashtiradi.', sections: [{ heading: 'Bosqichlar', items: levels.map((level) => ({ label: `${level.title}: ${level.lesson_count} ta so‘z darsi, ${level.grammar_count} ta grammatika darsi`, href: `/darajalar/${level.slug}` })) }] }));
  }

  const levelMatch = clean.match(/^\/darajalar\/([^/]+)$/);
  if (levelMatch) {
    const level = await get('SELECT * FROM levels WHERE slug = ?', levelMatch[1].slice(0, 40));
    if (!level) return null;
    const [lessons, grammar, reading, listening] = await Promise.all([
      all('SELECT id, number, title FROM lessons WHERE level_id = ? ORDER BY sort_order, number', level.id),
      all("SELECT slug, title, summary FROM grammar_lessons WHERE level_id = ? AND status = 'published' ORDER BY sort_order", level.id),
      all("SELECT slug, title FROM reading_texts WHERE level_id = ? AND status = 'published' ORDER BY id", level.id),
      all("SELECT slug, title FROM listening_items WHERE level_id = ? AND status = 'published' ORDER BY id", level.id),
    ]);
    return meta(`${level.title} — nemis tili`, level.description, layout({
      heading: `${level.title} darajasi`,
      lead: level.description,
      sections: [
        { heading: 'So‘z darslari', items: lessons.map((lesson) => ({ label: `${lesson.number}-dars: ${lesson.title}`, href: `/dars/${lesson.id}` })) },
        { heading: 'Grammatika', items: grammar.map((lesson) => ({ label: lesson.title, href: `/grammatika/${lesson.slug}` })) },
        { heading: 'O‘qish va tinglash', items: [...reading.map((item) => ({ label: `O‘qish: ${item.title}`, href: `/oqish/${item.slug}` })), ...listening.map((item) => ({ label: `Tinglash: ${item.title}`, href: `/tinglash/${item.slug}` }))] },
      ],
      links: [{ href: '/imtihon', label: 'Imtihon va testlar' }, { href: '/yol-xaritasi', label: 'O‘quv yo‘li' }],
    }), [{
      '@context': 'https://schema.org', '@type': 'Course', name: `${level.title} nemis tili kursi`, description: level.description,
      provider: { '@type': 'Organization', name: 'Worthub', sameAs: `${SITE}/` }, inLanguage: 'de', educationalLevel: level.title, url: canonical,
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Darajalar', path: '/darajalar' }, { name: level.title, path: clean }])]);
  }

  const lessonMatch = clean.match(/^\/dars\/(\d+)$/);
  if (lessonMatch) {
    const lesson = await get(`SELECT ls.*, l.slug AS level_slug, l.title AS level_title FROM lessons ls
      JOIN levels l ON l.id = ls.level_id WHERE ls.id = ?`, Number(lessonMatch[1]));
    if (!lesson) return null;
    const words = await all('SELECT id, german, uzbek, lemma FROM words WHERE lesson_id = ? ORDER BY id LIMIT 40', lesson.id);
    return meta(`${lesson.title} — ${lesson.level_title}`, `${lesson.title}: ${words.length} ta nemischa so‘z, tarjima va misollar.`, layout({
      heading: `${lesson.number ? `${lesson.number}-dars. ` : ''}${lesson.title}`,
      lead: `${lesson.level_title} darajasidagi so‘z darsi.`,
      sections: [{ heading: 'Dars so‘zlari', items: words.map((word) => ({ label: `${word.german} — ${word.uzbek}`, href: `/lugat/${wordSlug(word)}` })) }],
      links: [{ href: `/darajalar/${lesson.level_slug}`, label: `${lesson.level_title} darajasi` }, { href: '/grammatika', label: 'Grammatika' }],
    }), [breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Darajalar', path: '/darajalar' }, { name: lesson.level_title, path: `/darajalar/${lesson.level_slug}` }, { name: lesson.title, path: clean }])]);
  }

  if (clean === '/grammatika') {
    const lessons = await all(`SELECT g.slug, g.title, g.summary, l.title AS level_title FROM grammar_lessons g
      JOIN levels l ON l.id = g.level_id WHERE g.status='published' ORDER BY l.sort_order, g.sort_order`);
    return meta('Nemis tili grammatikasi — o‘zbekcha tushuntirishlar', 'A1.1–C1.2 grammatika darslari: jadvallar, “Diqqat!” maslahatlari, o‘zbeklar tez-tez qiladigan xatolar va mashqlar.',
      layout({ heading: 'Nemis tili grammatikasi', lead: 'Har bir mavzu o‘zbekcha tushuntiriladi va avtomatik tekshiriladigan mashqlar bilan mustahkamlanadi.', sections: [{ heading: 'Mavzular', items: lessons.map((lesson) => ({ label: `${lesson.level_title}: ${lesson.title}`, href: `/grammatika/${lesson.slug}` })) }] }));
  }

  const grammarMatch = clean.match(/^\/grammatika\/([^/]+)$/);
  if (grammarMatch) {
    const lesson = await get(`SELECT g.*, l.slug AS level_slug, l.title AS level_title FROM grammar_lessons g
      JOIN levels l ON l.id = g.level_id WHERE g.slug = ? AND g.status='published'`, grammarMatch[1].slice(0, 80));
    if (!lesson) return null;
    let sections = [];
    try { sections = JSON.parse(lesson.sections_json); } catch { sections = []; }
    return meta(`${lesson.title} — nemis grammatikasi`, lesson.summary, layout({
      heading: lesson.title,
      lead: `${lesson.level_title} · ${lesson.summary}`,
      sections: sections.map((section) => ({ heading: section.heading, paragraphs: [section.body, ...(section.examples || []).map((example) => `${example.de} — ${example.uz}`)] })),
      links: [{ href: `/darajalar/${lesson.level_slug}`, label: lesson.level_title }, { href: '/grammatika', label: 'Barcha grammatika' }],
    }), [{
      '@context': 'https://schema.org', '@type': 'LearningResource', name: lesson.title, description: lesson.summary,
      inLanguage: 'uz', learningResourceType: 'Grammar lesson', educationalLevel: lesson.level_title, url: canonical,
      provider: { '@type': 'Organization', name: 'Worthub', sameAs: `${SITE}/` },
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Grammatika', path: '/grammatika' }, { name: lesson.title, path: clean }])]);
  }

  if (clean === '/oqish' || clean === '/tinglash') {
    const isReading = clean === '/oqish';
    const rows = isReading
      ? await all(`SELECT r.slug, r.title, r.minutes, l.title AS level_title FROM reading_texts r LEFT JOIN levels l ON l.id=r.level_id WHERE r.status='published' ORDER BY l.sort_order`)
      : await all(`SELECT i.slug, i.title, i.voice, l.title AS level_title FROM listening_items i LEFT JOIN levels l ON l.id=i.level_id WHERE i.status='published' ORDER BY l.sort_order`);
    return meta(isReading ? 'Nemis tilida o‘qish mashqlari' : 'Nemis tilida tinglash mashqlari', isReading ? 'Darajaga mos nemischa matnlar, lug‘at va tushunish savollari.' : 'Ovozli nemischa dialoglar va monologlar, sekinlashtirish va savollar.',
      layout({ heading: isReading ? 'O‘qish mashqlari' : 'Tinglash mashqlari', lead: 'A1.1–C1.2 darajalari uchun original o‘quv materiallari.', sections: [{ heading: 'Materiallar', items: rows.map((row) => ({ label: `${row.level_title}: ${row.title}`, href: `${clean}/${row.slug}` })) }] }));
  }

  const readMatch = clean.match(/^\/(oqish|tinglash)\/([^/]+)$/);
  if (readMatch) {
    const isReading = readMatch[1] === 'oqish';
    const table = isReading ? 'reading_texts' : 'listening_items';
    const row = await get(`SELECT x.*, l.title AS level_title FROM ${table} x LEFT JOIN levels l ON l.id=x.level_id
      WHERE x.slug = ? AND x.status='published'`, readMatch[2].slice(0, 100));
    if (!row) return null;
    const body = isReading ? row.body_de : row.script_de;
    return meta(`${row.title} — ${row.level_title}`, isReading ? strip(body).slice(0, 155) : `Tinglash: ${row.title}. ${row.level_title} darajasi.`, layout({
      heading: row.title,
      lead: `${row.level_title} · ${isReading ? 'o‘qish matni' : 'tinglash mashqi'}`,
      sections: [{ heading: isReading ? 'Matn' : 'Transkript', paragraphs: [body] }],
      links: [{ href: isReading ? '/oqish' : '/tinglash', label: isReading ? 'Barcha matnlar' : 'Barcha tinglashlar' }],
    }), [{
      '@context': 'https://schema.org', '@type': 'LearningResource', name: row.title, description: strip(body).slice(0, 180),
      inLanguage: 'de', educationalLevel: row.level_title, learningResourceType: isReading ? 'Reading text' : 'Listening exercise', url: canonical,
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: isReading ? 'O‘qish' : 'Tinglash', path: clean.split('/').slice(0, 2).join('/') }, { name: row.title, path: clean }])]);
  }

  if (clean === '/imtihon') {
    const [families, tests] = await Promise.all([
      all("SELECT slug, name, description FROM exam_families WHERE status='published' ORDER BY sort_order"),
      all(`SELECT t.slug, t.title, t.kind, l.title AS level_title FROM tests t LEFT JOIN levels l ON l.id=t.level_id
        WHERE t.status='published' ORDER BY t.kind DESC, l.sort_order LIMIT 40`),
    ]);
    return meta('Goethe, telc va TestDaF imtihoniga tayyorlanish', 'Imtihon tuzilishi, bepul rasmiy namunalar va Worthubning original mashq testlari. Rasmiy imtihon emas.',
      layout({ heading: 'Imtihonga tayyorlanish', lead: 'Goethe, telc va TestDaF formatlarini o‘rganing. Worthub mustaqil platforma; rasmiy imtihon markazi emas.', sections: [
        { heading: 'Imtihon turlari', items: families.map((family) => ({ label: `${family.name} — ${family.description}`, href: `/imtihon/${family.slug}` })) },
        { heading: 'Namuna testlar', items: tests.slice(0, 24).map((test) => ({ label: `${test.level_title || ''} ${test.title}`, href: `/imtihon/test/${test.slug}` })) },
      ] }));
  }

  const familyMatch = clean.match(/^\/imtihon\/([^/]+)$/);
  if (familyMatch) {
    const family = await get("SELECT * FROM exam_families WHERE slug = ? AND status='published'", familyMatch[1].slice(0, 40));
    if (!family) return null;
    const tests = await all(`SELECT t.slug, t.title, t.kind, l.title AS level_title FROM tests t LEFT JOIN levels l ON l.id=t.level_id
      WHERE t.family_id = ? AND t.status='published' ORDER BY l.sort_order`, family.id);
    return meta(`${family.name} imtihoni — tuzilishi va namunalar`, family.description, layout({
      heading: family.name, lead: family.description,
      sections: [{ heading: 'Bo‘limlar', items: (() => { try { return JSON.parse(family.parts_json).map((part) => `${part.title || part.skill} — ${part.minutes || 0} daqiqa`); } catch { return []; } })() },
        { heading: 'Worthub namuna testlari', items: tests.map((test) => ({ label: `${test.level_title}: ${test.title}`, href: `/imtihon/test/${test.slug}` })) }],
      links: [{ href: family.website, label: 'Rasmiy sayt' }, { href: family.sample_url, label: 'Bepul rasmiy namunalar' }],
    }), [faq([
      { q: `${family.name} imtihoni rasmiymi?`, a: `${family.name} — mustaqil imtihon tashkiloti. Worthub u bilan bog‘liq emas va rasmiy imtihon o‘tkazmaydi.` },
      { q: 'Worthub testlari rasmiy imtihon savollarimi?', a: 'Yo‘q. Barcha testlar Worthub tomonidan tuzilgan original mashqlar.' },
    ]), breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Imtihon', path: '/imtihon' }, { name: family.name, path: clean }])]);
  }

  const testMatch = clean.match(/^\/imtihon\/test\/([^/]+)$/);
  if (testMatch) {
    const test = await get(`SELECT t.*, l.title AS level_title, f.name AS family_name, f.disclaimer FROM tests t
      LEFT JOIN levels l ON l.id=t.level_id LEFT JOIN exam_families f ON f.id=t.family_id
      WHERE t.slug = ? AND t.status='published'`, testMatch[1].slice(0, 100));
    if (!test) return null;
    const parts = await all('SELECT skill, title, minutes, instructions FROM test_parts WHERE test_id = ? ORDER BY sort_order', test.id);
    return meta(`${test.title} — namuna test`, test.description, layout({
      heading: test.title, lead: `${test.level_title || ''} · ${test.duration_minutes} daqiqa · ${test.kind === 'level' ? 'daraja testi' : 'mashq testi'}`,
      sections: [{ heading: 'Bo‘limlar', items: parts.map((part) => `${part.title} (${part.skill}) — ${part.minutes} daqiqa`) }],
      links: [{ href: '/imtihon', label: 'Barcha imtihonlar' }],
    }), [{
      '@context': 'https://schema.org', '@type': 'Quiz', name: test.title, description: test.description,
      educationalLevel: test.level_title || '', timeRequired: `PT${test.duration_minutes}M`, url: canonical,
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Imtihon', path: '/imtihon' }, { name: test.title, path: clean }])]);
  }

  if (clean === '/sertifikatlar') {
    return meta('Worthub o‘quv sertifikatlari', 'Daraja testini 70% dan yuqori topshirib, Worthub o‘quv sertifikatiga ega bo‘ling. Bu rasmiy Goethe/telc/TestDaF sertifikati emas.',
      layout({ heading: 'Worthub o‘quv sertifikatlari', lead: 'Daraja testi natijangiz asosida PDF sertifikat oling. Sertifikat rasmiy xalqaro imtihon hujjati hisoblanmaydi.', sections: [{ heading: 'Qanday olinadi?', paragraphs: ['Daraja testini kamida 70% bilan yakunlang.', 'Sertifikatlar bo‘limidan PDF yuklab oling.', 'QR kod orqali haqiqiyligini tekshirish mumkin.'] }] }));
  }

  if (clean === '/sertifikat-namunasi') {
    return meta('Sertifikat namunasi (A1.1 va C1.2)', 'Worthub o‘quv sertifikati qanday ko‘rinadi? A1.1 va C1.2 namunalari, QR tekshiruv va rasmiy bo‘lmaganligi haqida izoh.',
      layout({ heading: 'Sertifikat namunasi', lead: 'A1.1 va C1.2 uchun Worthub o‘quv sertifikati dizayni. Bu rasmiy Goethe/telc/TestDaF sertifikati emas.', links: [{ href: '/sertifikatlar', label: 'Sertifikatlarim' }, { href: '/imtihon', label: 'Daraja testlari' }] }));
  }

  const certMatch = clean.match(/^\/sertifikat\/tekshirish\/([^/]+)$/);
  if (certMatch) {
    const cert = await get(`SELECT c.*, l.title AS level_title FROM certificates c JOIN levels l ON l.id=c.level_id WHERE c.code = ?`, certMatch[1].slice(0, 40));
    return meta(cert ? `${cert.code} — sertifikat tekshiruvi` : 'Sertifikat topilmadi', cert ? `${cert.name} — ${cert.level_title}, ${cert.score}%. Worthub o‘quv sertifikati.` : 'Bunday sertifikat topilmadi.', layout({
      heading: cert ? (cert.revoked ? 'Sertifikat bekor qilingan' : 'Sertifikat haqiqiy') : 'Sertifikat topilmadi',
      lead: cert ? `${cert.name} · ${cert.level_title} · ${cert.score}% · ${String(cert.issued_at).slice(0, 10)}` : 'Kodni tekshiring yoki sertifikat egasidan aniq havolani so‘rang.',
      sections: [{ heading: 'Muhim', paragraphs: ['Worthub o‘quv sertifikati rasmiy Goethe, telc yoki TestDaF sertifikati emas.'] }],
    }), [], 'website');
  }

  if (clean === '/blog') {
    const posts = await all("SELECT slug, title, description, created_at FROM blog_posts WHERE status='published' ORDER BY created_at DESC");
    return meta('Nemis tili blogi', 'O‘zbek tilida nemis tili bo‘yicha maslahatlar, imtihon tayyorlash va o‘rganish strategiyalari.',
      layout({ heading: 'Nemis tili blogi', lead: 'Amaliy maslahatlar va o‘quv strategiyalari.', sections: [{ heading: 'Maqolalar', items: posts.map((post) => ({ label: post.title, href: `/blog/${post.slug}` })) }] }));
  }

  const blogMatch = clean.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const post = await get("SELECT * FROM blog_posts WHERE slug = ? AND status='published'", blogMatch[1].slice(0, 100));
    if (!post) return null;
    return meta(post.title, post.description, layout({ heading: post.title, lead: post.description, sections: [{ paragraphs: String(post.body || '').split(/\n{2,}/).map(strip).filter(Boolean) }] }), [{
      '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.description,
      datePublished: post.created_at, dateModified: post.updated_at, inLanguage: 'uz', author: { '@type': 'Organization', name: 'Worthub' },
      mainEntityOfPage: canonical,
    }, breadcrumb([{ name: 'Bosh sahifa', path: '/' }, { name: 'Blog', path: '/blog' }, { name: post.title, path: clean }])]);
  }

  if (clean === '/yol-xaritasi') {
    const levels = await all('SELECT slug, title, description FROM levels ORDER BY sort_order');
    return meta('Nemis tili o‘quv yo‘li: A1.1 → C1.2', 'Har bir darajada nima o‘rganishingiz va keyingi qadam qanday bo‘lishi — Worthub yo‘l xaritasi.',
      layout({ heading: 'O‘quv yo‘li: A1.1 → C1.2', lead: 'Bosqichma-bosqich nemis tili: so‘z boyligi, grammatika, o‘qish, tinglash va imtihon.', sections: [{ heading: 'Bosqichlar', items: levels.map((level) => ({ label: `${level.title} — ${level.description}`, href: `/darajalar/${level.slug}` })) }] }));
  }

  if (clean === '/ai-suhbat') {
    return meta('AI Suhbat — nemis tilida mashq', 'Nemis tilida matn va ovozli suhbat: daraja, vaziyat va imtihon rejimi. Har bir xabar uchun o‘zbekcha tushuntirish.', layout({ heading: 'AI Suhbat', lead: 'Nemis tilida suhbatlashing, xatolaringizni o‘zbekcha tushuntirish bilan ko‘ring. AI xato qilishi mumkin.', links: [{ href: '/ai-yozish', label: 'AI Yozish' }, { href: '/imtihon', label: 'Imtihon' }] }));
  }
  if (clean === '/ai-yozish') {
    return meta('AI Yozish — nemis tilida yozma mashq', 'Imtihon uslubidagi yozma topshiriqlar, shaffof rubrika, tuzatilgan matn va o‘zbekcha izohlar.', layout({ heading: 'AI Yozish', lead: 'Yozma ishingizni yuboring: vazifa bajarilishi, izchillik, lug‘at va grammatika bo‘yicha baho oling.', links: [{ href: '/ai-suhbat', label: 'AI Suhbat' }, { href: '/grammatika', label: 'Grammatika' }] }));
  }

  return null;
}

/** Inject unique metadata, social tags and JSON-LD into the built SPA shell. */
async function renderPage(reqPath) {
  const html = baseHtml();
  if (!html) return '';
  const data = await metadata(reqPath);
  if (!data) return html;
  const meta = data;
  const image = data.ogImage || `${SITE}/og-image.svg`;
  const jsonLd = (meta.jsonLd || []).map((item) => `<script type="application/ld+json">${json(item)}</script>`).join('\n');
  let output = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escape(meta.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/i, `$1${escape(meta.description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/i, `$1${escape(meta.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/i, `$1${escape(meta.description)}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*(")/i, `$1${escape(image)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/i, `$1${escape(meta.canonical)}$2`);
  if (!/property="og:url"/i.test(output)) {
    output = output.replace('</head>', `<meta property="og:url" content="${escape(meta.canonical)}" />\n</head>`);
  }
  const verification = [
    config.seo.googleVerification && `<meta name="google-site-verification" content="${escape(config.seo.googleVerification)}" />`,
    config.seo.yandexVerification && `<meta name="yandex-verification" content="${escape(config.seo.yandexVerification)}" />`,
    config.seo.bingVerification && `<meta name="msvalidate.01" content="${escape(config.seo.bingVerification)}" />`,
  ].filter(Boolean);
  output = output.replace('</head>', [
    `<meta property="og:type" content="${escape(meta.type || 'website')}" />`,
    ...verification,
    `<meta name="twitter:title" content="${escape(meta.title)}" />`,
    `<meta name="twitter:description" content="${escape(meta.description)}" />`,
    `<meta name="twitter:image" content="${escape(image)}" />`,
    meta.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    `<link rel="alternate" hreflang="uz" href="${escape(meta.canonical)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escape(meta.canonical)}" />`,
    jsonLd,
    '</head>',
  ].join('\n'));
  // Real text for crawlers that do not execute JavaScript. React replaces this
  // node on mount, so humans see the normal interactive app.
  output = output.replace('<div id="root"></div>', `<div id="root">${meta.body || ''}</div>`);
  return output;
}

function urlNode(loc, lastmod, changefreq, priority) {
  return `<url><loc>${escape(loc)}</loc>${lastmod ? `<lastmod>${escape(String(lastmod).slice(0, 10))}</lastmod>` : ''}${changefreq ? `<changefreq>${changefreq}</changefreq>` : ''}${priority ? `<priority>${priority}</priority>` : ''}</url>`;
}

async function sitemapIndex() {
  const names = ['pages', 'lugat', 'darslar', 'grammatika', 'imtihon', 'blog'];
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${names.map((name) => `  <sitemap><loc>${SITE}/sitemap-${name}.xml</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`;
}

async function sitemap(name) {
  let rows = [];
  if (name === 'pages') {
    rows = STATIC_PAGES.map(([route, priority, changefreq]) => urlNode(`${SITE}${route}`, new Date().toISOString(), changefreq, priority));
  } else if (name === 'lugat') {
    const words = await all('SELECT id, lemma, german, created_at AS updated_at FROM words ORDER BY id');
    rows = words.map((word) => urlNode(`${SITE}/lugat/${wordSlug(word)}`, word.updated_at, 'monthly', '0.5'));
  } else if (name === 'darslar') {
    const [levels, lessons] = await Promise.all([
      all('SELECT slug FROM levels ORDER BY sort_order'),
      all('SELECT id FROM lessons ORDER BY id'),
    ]);
    rows = [
      ...levels.map((level) => urlNode(`${SITE}/darajalar/${level.slug}`, null, 'weekly', '0.8')),
      ...lessons.map((lesson) => urlNode(`${SITE}/dars/${lesson.id}`, null, 'monthly', '0.6')),
    ];
  } else if (name === 'grammatika') {
    const lessons = await all("SELECT slug, updated_at FROM grammar_lessons WHERE status='published' ORDER BY id");
    rows = lessons.map((lesson) => urlNode(`${SITE}/grammatika/${lesson.slug}`, lesson.updated_at, 'monthly', '0.7'));
  } else if (name === 'imtihon') {
    const [families, tests, reading, listening] = await Promise.all([
      all("SELECT slug FROM exam_families WHERE status='published'"),
      all("SELECT slug, updated_at FROM tests WHERE status='published'"),
      all("SELECT slug, updated_at FROM reading_texts WHERE status='published'"),
      all("SELECT slug, updated_at FROM listening_items WHERE status='published'"),
    ]);
    rows = [
      ...families.map((family) => urlNode(`${SITE}/imtihon/${family.slug}`, null, 'monthly', '0.7')),
      ...tests.map((test) => urlNode(`${SITE}/imtihon/test/${test.slug}`, test.updated_at, 'monthly', '0.7')),
      ...reading.map((item) => urlNode(`${SITE}/oqish/${item.slug}`, item.updated_at, 'monthly', '0.6')),
      ...listening.map((item) => urlNode(`${SITE}/tinglash/${item.slug}`, item.updated_at, 'monthly', '0.6')),
    ];
  } else if (name === 'blog') {
    const posts = await all("SELECT slug, updated_at FROM blog_posts WHERE status='published'");
    rows = posts.map((post) => urlNode(`${SITE}/blog/${post.slug}`, post.updated_at, 'monthly', '0.6'));
  } else {
    return null;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>`;
}

function robots() {
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: ${config.adminPath}
Disallow: /profil
Disallow: /takrorlash
Disallow: /oyinlar
Disallow: /kirish
Disallow: /royxatdan-otish

Sitemap: ${SITE}/sitemap.xml
Host: ${SITE.replace(/^https?:\/\//, '')}
`;
}

module.exports = {
  metadata, renderPage, sitemapIndex, sitemap, robots, wordSlug, wordIdFromSlug, slugify, escape,
};
