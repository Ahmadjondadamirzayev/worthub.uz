/**
 * Full A1.1–C1.2 curriculum metadata.
 * Vocabulary for A1.1 lives in seed-data.js; every other level gets a themed
 * starter set here so lessons are usable from day one and the admin can import more.
 */

const LEVELS = [
  { slug: 'a1-1', title: 'A1.1', description: 'Boshlang‘ich nemis tili. Birinchi darslar bilan mustahkam poydevor quring.', image_query: 'german language learning notebook', sort_order: 1 },
  { slug: 'a1-2', title: 'A1.2', description: 'Kundalik hayot, oila va ish haqida erkinroq gapirishni o‘rganing.', image_query: 'street cafe europe city', sort_order: 2 },
  { slug: 'a2-1', title: 'A2.1', description: 'Sayohat, shahar va xaridlar: nemis tilida o‘zingizni erkin his qiling.', image_query: 'travel train station europe', sort_order: 3 },
  { slug: 'a2-2', title: 'A2.2', description: 'Salomatlik, xizmatlar va murakkabroq iboralar bilan so‘z boyligingizni kengaytiring.', image_query: 'doctor pharmacy health', sort_order: 4 },
  { slug: 'b1-1', title: 'B1.1', description: 'Ish, ta’lim va kelajak rejalari haqida mustaqil fikr bildiring.', image_query: 'office teamwork meeting', sort_order: 5 },
  { slug: 'b1-2', title: 'B1.2', description: 'Media, texnologiya va jamiyat mavzularida suhbatlashing.', image_query: 'media technology laptop', sort_order: 6 },
  { slug: 'b2-1', title: 'B2.1', description: 'Atrof-muhit, iqtisod va global masalalar bo‘yicha dalillar bilan gaplashing.', image_query: 'environment wind turbines', sort_order: 7 },
  { slug: 'b2-2', title: 'B2.2', description: 'Jamiyat, madaniyat va munozara: B2 darajasida erkin ifoda eting.', image_query: 'city culture discussion', sort_order: 8 },
  { slug: 'c1-1', title: 'C1.1', description: 'Akademik nemis tili, referat va ilmiy matnlar bilan ishlash.', image_query: 'university library research', sort_order: 9 },
  { slug: 'c1-2', title: 'C1.2', description: 'Murakkab abstrakt mavzular, idiomalar va professional nutq.', image_query: 'conference speaker stage', sort_order: 10 },
];

/** Six lesson themes per level (A1.1 keeps its original 12). */
const LESSON_TITLES = {
  'a1-2': ['Kundalik tartib', 'Uy va yashash', 'Oziq-ovqat', 'Sog‘liq', 'Bo‘sh vaqt', 'Takrorlash'],
  'a2-1': ['Sayohatga tayyorgarlik', 'Vokzal va aeroport', 'Mehmonxona', 'Shahar bo‘ylab', 'Xarid qilish', 'Takrorlash'],
  'a2-2': ['Shifokorda', 'Sog‘lom turmush', 'Xizmatlar', 'Telefon va internet', 'Bayram va an’analar', 'Takrorlash'],
  'b1-1': ['Ish va kasb', 'Ish suhbati', 'Ta’lim yo‘llari', 'Reja va maqsad', 'Jamoa ishi', 'Takrorlash'],
  'b1-2': ['Media', 'Raqamli hayot', 'Yangiliklar', 'Reklama', 'Jamiyat', 'Takrorlash'],
  'b2-1': ['Atrof-muhit', 'Iqlim va energiya', 'Iqtisod', 'Global savdo', 'Migratsiya', 'Takrorlash'],
  'b2-2': ['Madaniyat', 'Munozara san’ati', 'Tenglik', 'Shahar hayoti', 'Kelajak texnologiyalari', 'Takrorlash'],
  'c1-1': ['Akademik yozish', 'Ilmiy tadqiqot', 'Statistika va grafiklar', 'Referat tuzilishi', 'Prezentatsiya', 'Takrorlash'],
  'c1-2': ['Idiomalar', 'Nazariya va abstraksiya', 'Professional suhbat', 'Diplomatik til', 'Adabiy tahlil', 'Takrorlash'],
};

/** Curated starter vocabulary per level (12 entries each). */
const EXTRA_WORDS = {
  'a1-2': [
    ['aufstehen', 'turmoq (o‘rindan)'], ['frühstücken', 'nonushta qilmoq'], ['die Arbeit, -en', 'ish'],
    ['der Termin, -e', 'uchrashuv vaqti'], ['die Wohnung, -en', 'kvartira'], ['die Küche, -n', 'oshxona'],
    ['einkaufen', 'xarid qilmoq'], ['das Gemüse, -', 'sabzavot'], ['der Schmerz, -en', 'og‘riq'],
    ['sich fühlen', 'o‘zini his qilmoq'], ['das Hobby, -s', 'sevimli mashg‘ulot'], ['verabreden', 'uchrashuv belgilamoq'],
  ],
  'a2-1': [
    ['die Reise, -n', 'sayohat'], ['der Koffer, -', 'jomadon'], ['buchen', 'bron qilmoq'],
    ['der Bahnhof, ¨-e', 'vokzal'], ['die Fahrkarte, -n', 'yo‘l chiptasi'], ['umsteigen', 'peresadka qilmoq'],
    ['die Übernachtung, -en', 'tunash'], ['die Sehenswürdigkeit, -en', 'diqqatga sazovor joy'], ['die Apotheke, -n', 'dorixona'],
    ['der Rabatt, -e', 'chegirma'], ['die Größe, -n', 'o‘lcham'], ['die Rechnung, -en', 'hisob-kitob'],
  ],
  'a2-2': [
    ['die Gesundheit', 'salomatlik'], ['die Erkältung, -en', 'shamollash'], ['das Rezept, -e', 'retsept'],
    ['der Notdienst, -e', 'tez yordam xizmati'], ['sich bewegen', 'harakat qilmoq'], ['die Ernährung', 'ovqatlanish'],
    ['der Kundendienst, -e', 'mijozlar xizmati'], ['die Beschwerde, -n', 'shikoyat'], ['der Vertrag, ¨-e', 'shartnoma'],
    ['die Verbindung, -en', 'aloqa'], ['die Tradition, -en', 'an’ana'], ['feiern', 'nishonlamoq'],
  ],
  'b1-1': [
    ['die Bewerbung, -en', 'ishga ariza'], ['der Lebenslauf, ¨-e', 'rezyume'], ['die Erfahrung, -en', 'tajriba'],
    ['die Qualifikation, -en', 'malaka'], ['die Weiterbildung, -en', 'malaka oshirish'], ['das Gehalt, ¨-er', 'maosh'],
    ['die Kollegin, -nen', 'hamkasba (ayol)'], ['die Aufgabe, -n', 'vazifa'], ['die Verantwortung, -en', 'mas’uliyat'],
    ['erreichen', 'erishmoq'], ['sich bewerben', 'ariza topshirmoq'], ['zuverlässig', 'ishonchli'],
  ],
  'b1-2': [
    ['die Medien (Pl.)', 'ommaviy axborot vositalari'], ['die Nachricht, -en', 'yangilik'], ['der Beitrag, ¨-e', 'maqola, post'],
    ['die Werbung, -en', 'reklama'], ['das Netzwerk, -e', 'tarmoq'], ['die Sicherheit', 'xavfsizlik'],
    ['der Einfluss, ¨-e', 'ta’sir'], ['die Meinung, -en', 'fikr'], ['die Gesellschaft, -en', 'jamiyat'],
    ['veröffentlichen', 'e’lon qilmoq'], ['kritisch', 'tanqidiy'], ['informieren', 'xabardor qilmoq'],
  ],
  'b2-1': [
    ['die Umwelt', 'atrof-muhit'], ['der Klimawandel', 'iqlim o‘zgarishi'], ['die Energie, -n', 'energiya'],
    ['die Ressource, -n', 'resurs'], ['die Wirtschaft', 'iqtisodiyot'], ['der Handel', 'savdo'],
    ['die Migration', 'migratsiya'], ['die Entwicklung, -en', 'rivojlanish'], ['nachhaltig', 'barqaror'],
    ['verursachen', 'keltirib chiqarmoq'], ['reduzieren', 'kamaytirmoq'], ['der Zusammenhang, ¨-e', 'aloqa, bog‘liqlik'],
  ],
  'b2-2': [
    ['die Vielfalt', 'xilma-xillik'], ['die Gleichberechtigung', 'teng huquqlilik'], ['der Zusammenhalt', 'jipslik'],
    ['die Debatte, -n', 'munozara'], ['der Standpunkt, -e', 'nuqtai nazar'], ['die Herausforderung, -en'],
    ['die Infrastruktur', 'infratuzilma'], ['die Innovation, -en', 'innovatsiya'], ['die Verantwortung', 'mas’uliyat'],
    ['kulturell', 'madaniy'], ['argumentieren', 'dalil keltirmoq'], ['überzeugen', 'ishontirmoq'],
  ],
  'c1-1': [
    ['die Forschung, -en', 'tadqiqot'], ['die Hypothese, -n', 'gipoteza'], ['die Quelle, -n', 'manba'],
    ['die Auswertung, -en', 'tahlil'], ['der Forschungsstand', 'tadqiqot holati'], ['die Methodik', 'metodika'],
    ['das Ergebnis, -se', 'natija'], ['die Grafik, -en', 'grafik'], ['der Anteil, -e', 'ulush'],
    ['wissenschaftlich', 'ilmiy'], ['auswerten', 'tahlil qilmoq'], ['belegen', 'dalillamoq'],
  ],
  'c1-2': [
    ['die Abstraktion, -en', 'abstraksiya'], ['die Ambivalenz, -en', 'ikkilanish'], ['die Nuance, -n', 'nozik farq'],
    ['die Rhetorik', 'ritorika'], ['die Metapher, -n', 'metafora'], ['der Diskurs, -e', 'diskurs'],
    ['die Legitimation', 'qonuniylashtirish'], ['die Kongruenz', 'muvofiqlik'], ['die Implikation, -en', 'yashirin ma’no'],
    ['differenziert', 'nozik farqlangan'], ['plausibel', 'ishonarli'], ['erörtern', 'atroflicha muhokama qilmoq'],
  ],
};

/** Writing tasks used by AI Yozish and exam parts. */
const WRITING_TASKS = {
  'a1-1': { title: 'O‘zingiz haqida yozing', prompt: 'Schreiben Sie 5–6 Sätze über sich: Name, Alter, Wohnort, Beruf/Schule und Hobby.', min_words: 30, max_words: 60, minutes: 15 },
  'a1-2': { title: 'Kun tartibingiz', prompt: 'Beschreiben Sie Ihren Tagesablauf in 6–8 Sätzen. Benutzen Sie Uhrzeiten und trennbare Verben.', min_words: 40, max_words: 70, minutes: 20 },
  'a2-1': { title: 'Sayohat rejasi', prompt: 'Schreiben Sie eine E-Mail an ein Hotel: Reisedaten, Zimmer, Ankunftszeit und eine Frage.', min_words: 60, max_words: 90, minutes: 25 },
  'a2-2': { title: 'Shikoyat xati', prompt: 'Sie haben ein defektes Produkt gekauft. Schreiben Sie eine höfliche Beschwerde mit Lösungswunsch.', min_words: 70, max_words: 100, minutes: 25 },
  'b1-1': { title: 'Ishga ariza', prompt: 'Bewerben Sie sich auf eine Stelle. Nennen Sie Erfahrung, Stärken und Verfügbarkeit.', min_words: 100, max_words: 150, minutes: 35 },
  'b1-2': { title: 'Media haqida fikr', prompt: 'Schreiben Sie einen Forumsbeitrag: Wie nutzen Sie soziale Medien und welche Risiken sehen Sie?', min_words: 110, max_words: 160, minutes: 35 },
  'b2-1': { title: 'Ekologik chora', prompt: 'Erörtern Sie: Sollte der Staat umweltfreundliche Mobilität stärker subventionieren? Nennen Sie Argumente und ein Beispiel.', min_words: 150, max_words: 220, minutes: 45 },
  'b2-2': { title: 'Munozarali mavzu', prompt: '„Homeoffice ist besser als Büro.“ Diskutieren Sie Vor- und Nachteile und nehmen Sie Stellung.', min_words: 160, max_words: 240, minutes: 50 },
  'c1-1': { title: 'Ilmiy annotatsiya', prompt: 'Fassen Sie eine fiktive Studie zusammen: Forschungsfrage, Methode, zentrale Ergebnisse und Grenzen.', min_words: 200, max_words: 300, minutes: 60 },
  'c1-2': { title: 'Abstrakt esse', prompt: 'Erörtern Sie den Satz: „Fortschritt ist nicht immer Verbesserung.“ Argumentieren Sie differenziert.', min_words: 220, max_words: 320, minutes: 60 },
};

/** Scenarios for AI Suhbat. */
const SPEAKING_SCENARIOS = {
  'a1-1': ['Tanishuv', 'Kafe buyurtmasi', 'Oila haqida'],
  'a1-2': ['Kundalik tartib', 'Do‘konda xarid', 'Shifokorda'],
  'a2-1': ['Vokzalda chipta', 'Mehmonxonada', 'Shahar bo‘ylab yo‘l so‘rash'],
  'a2-2': ['Shifokor qabulida', 'Xizmatga shikoyat', 'Bayram taklifi'],
  'b1-1': ['Ish suhbati', 'Loyiha rejasi', 'Kurs tanlash'],
  'b1-2': ['Media haqida suhbat', 'Onlayn xavfsizlik', 'Yangilik muhokamasi'],
  'b2-1': ['Ekologik loyiha', 'Iqtisodiy munozara', 'Shahar transporti'],
  'b2-2': ['Jamiyat haqida debat', 'Madaniy farqlar', 'Ish va hayot balansi'],
  'c1-1': ['Ilmiy taqdimot', 'Tadqiqot intervyusi', 'Konferensiya savollari'],
  'c1-2': ['Abstrakt mavzu', 'Diplomatik uchrashuv', 'Professional munozara'],
};

module.exports = {
  LEVELS, LESSON_TITLES, EXTRA_WORDS, WRITING_TASKS, SPEAKING_SCENARIOS,
};
