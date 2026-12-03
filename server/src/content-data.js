/**
 * Graded reading, listening, exam-family and blog content.
 * Everything here is original sample material written for Worthub; no official
 * exam papers, audio or logos are copied.
 */

const READING_TEXTS = [
  {
    level: 'a1-1', slug: 'mein-tag', title: 'Mein Tag', minutes: 3,
    body: `Hallo! Ich heiße Lola und ich bin zwanzig Jahre alt. Ich komme aus Usbekistan und wohne jetzt in Leipzig. Ich lerne Deutsch an einer Sprachschule. Der Unterricht beginnt um neun Uhr und endet um zwölf Uhr. Danach esse ich mit meiner Freundin in der Mensa. Am Nachmittag lerne ich Vokabeln oder ich höre Musik. Am Abend koche ich mit meiner Mitbewohnerin. Wir sprechen oft Deutsch, aber manchmal sprechen wir auch Russisch. Um elf Uhr gehe ich schlafen.`,
    glossary: [{ de: 'die Sprachschule', uz: 'til maktabi' }, { de: 'der Unterricht', uz: 'dars' }, { de: 'die Mensa', uz: 'talabalar oshxonasi' }, { de: 'die Mitbewohnerin', uz: 'birga yashovchi' }, { de: 'manchmal', uz: 'ba’zan' }],
    questions: [
      { type: 'mcq', prompt: 'Wo wohnt Lola jetzt?', options: ['In Usbekistan', 'In Leipzig', 'In Berlin', 'In Wien'], answer: 1, explanation: 'Matnda “wohne jetzt in Leipzig” deyilgan.' },
      { type: 'true_false', prompt: 'Der Unterricht endet um zwölf Uhr.', answer: true, explanation: '“endet um zwölf Uhr”.' },
      { type: 'short_answer', prompt: 'Was macht Lola am Nachmittag?', answer: ['Vokabeln lernen', 'Sie lernt Vokabeln', 'Musik hören'], explanation: 'U so‘z yodlaydi yoki musiqa tinglaydi.' },
    ],
  },
  {
    level: 'a1-2', slug: 'im-supermarkt', title: 'Im Supermarkt', minutes: 3,
    body: `Am Samstag geht Familie Weber einkaufen. Herr Weber braucht Brot, Milch und Käse. Frau Weber möchte Tomaten, Gurken und Äpfel kaufen. Die Kinder dürfen einen Kuchen aussuchen. Im Supermarkt sind viele Menschen. An der Kasse wartet die Familie zehn Minuten. Der Kuchen kostet sechs Euro. Herr Weber bezahlt mit Karte. Zu Hause packen alle zusammen die Sachen aus. Dann trinken sie Kaffee und essen ein Stück Kuchen.`,
    glossary: [{ de: 'einkaufen', uz: 'xarid qilmoq' }, { de: 'die Kasse', uz: 'kassa' }, { de: 'bezahlen', uz: 'to‘lamoq' }, { de: 'auspacken', uz: 'ochib joylamoq' }, { de: 'das Stück', uz: 'bo‘lak' }],
    questions: [
      { type: 'mcq', prompt: 'Was möchte Frau Weber kaufen?', options: ['Brot und Milch', 'Tomaten, Gurken und Äpfel', 'Kaffee und Kuchen', 'Kleidung'], answer: 1, explanation: 'Frau Weber sabzavot va olma oladi.' },
      { type: 'true_false', prompt: 'Herr Weber bezahlt bar.', answer: false, explanation: 'U karta bilan to‘laydi: “mit Karte”.' },
      { type: 'short_answer', prompt: 'Wie lange wartet die Familie an der Kasse?', answer: ['zehn Minuten', '10 Minuten'], explanation: 'Zehn Minuten.' },
    ],
  },
  {
    level: 'a2-1', slug: 'reise-nach-berlin', title: 'Eine Reise nach Berlin', minutes: 4,
    body: `Letztes Wochenende bin ich mit dem Zug nach Berlin gefahren. Die Fahrt hat drei Stunden gedauert. Am Bahnhof habe ich ein Taxi genommen, weil mein Hotel weit vom Zentrum lag. Das Zimmer war klein, aber sauber und ruhig. Am ersten Tag habe ich den Fernsehturm besucht und bin durch den Tiergarten spaziert. Abends habe ich in einem kleinen Restaurant gegessen. Leider war das Essen etwas teuer. Am Sonntag habe ich das Museum besichtigt und danach die Stadt verlassen. Die Reise war kurz, aber sehr schön.`,
    glossary: [{ de: 'die Fahrt', uz: 'yo‘l, safar' }, { de: 'besichtigen', uz: 'tomosha qilmoq' }, { de: 'das Zentrum', uz: 'markaz' }, { de: 'leider', uz: 'afsuski' }, { de: 'verlassen', uz: 'tark etmoq' }],
    questions: [
      { type: 'mcq', prompt: 'Wie ist der Autor nach Berlin gefahren?', options: ['Mit dem Bus', 'Mit dem Zug', 'Mit dem Auto', 'Mit dem Flugzeug'], answer: 1, explanation: '“mit dem Zug”.' },
      { type: 'true_false', prompt: 'Das Hotelzimmer war groß und laut.', answer: false, explanation: 'U kichik, toza va tinch edi.' },
      { type: 'short_answer', prompt: 'Was hat der Autor am Sonntag gemacht?', answer: ['das Museum besichtigt', 'Er hat das Museum besichtigt'], explanation: 'Yakshanba kuni muzeyga borgan.' },
    ],
  },
  {
    level: 'a2-2', slug: 'beim-arzt', title: 'Beim Arzt', minutes: 4,
    body: `Seit drei Tagen hat Selma Kopfschmerzen und Husten. Heute Morgen hat sie Fieber gemessen: 38,5 Grad. Deshalb ruft sie in der Praxis an und bekommt einen Termin für elf Uhr. Die Ärztin untersucht sie und hört die Lunge ab. Zum Glück ist es keine schwere Krankheit. Selma soll viel trinken, sich ausruhen und zwei Tage zu Hause bleiben. Die Ärztin schreibt eine Krankschreibung und ein Rezept für Tabletten. In der Apotheke bezahlt Selma die Medikamente und geht direkt nach Hause.`,
    glossary: [{ de: 'die Kopfschmerzen', uz: 'bosh og‘rig‘i' }, { de: 'der Husten', uz: 'yo‘tal' }, { de: 'das Fieber', uz: 'isitma' }, { de: 'die Krankschreibung', uz: 'kasallik varaqasi' }, { de: 'das Rezept', uz: 'retsept' }],
    questions: [
      { type: 'mcq', prompt: 'Welche Beschwerden hat Selma?', options: ['Bauchschmerzen', 'Kopfschmerzen und Husten', 'Zahnschmerzen', 'Rückenschmerzen'], answer: 1, explanation: 'Kopfschmerzen va yo‘tal.' },
      { type: 'true_false', prompt: 'Selma muss im Krankenhaus bleiben.', answer: false, explanation: 'Uyda ikki kun qolishi kerak.' },
      { type: 'short_answer', prompt: 'Wo holt Selma die Medikamente?', answer: ['In der Apotheke', 'Apotheke'], explanation: 'Dorixonada.' },
    ],
  },
  {
    level: 'b1-1', slug: 'bewerbung', title: 'Ein Bewerbungsgespräch', minutes: 5,
    body: `Frau Yilmaz hat sich um eine Stelle als Projektassistentin beworben. Heute sitzt sie zum ersten Mal im Büro der Firma und spricht mit dem Personalchef. Er fragt sie nach ihrer Ausbildung, ihren Erfahrungen und ihren Stärken. Sie erklärt, dass sie zwei Jahre in einem Marketingbüro gearbeitet hat und sehr gut mit Tabellen und Präsentationen umgehen kann. Außerdem spricht sie Deutsch, Englisch und Türkisch. Der Personalchef ist beeindruckt, möchte aber auch wissen, wie sie mit Stress umgeht. Frau Yilmaz antwortet ruhig und nennt ein konkretes Beispiel. Am Ende vereinbaren sie ein zweites Gespräch nächste Woche.`,
    glossary: [{ de: 'sich bewerben', uz: 'ariza topshirmoq' }, { de: 'der Personalchef', uz: 'kadrlar bo‘limi rahbari' }, { de: 'die Stärke', uz: 'kuchli tomon' }, { de: 'beeindruckt', uz: 'taassurot qolgan' }, { de: 'vereinbaren', uz: 'kelishmoq' }],
    questions: [
      { type: 'mcq', prompt: 'Um welche Stelle bewirbt sich Frau Yilmaz?', options: ['Lehrerin', 'Projektassistentin', 'Ärztin', 'Verkäuferin'], answer: 1, explanation: 'Projektassistentin.' },
      { type: 'true_false', prompt: 'Frau Yilmaz hat noch nie in einem Büro gearbeitet.', answer: false, explanation: 'U ikki yil marketing idorasida ishlagan.' },
      { type: 'mcq', prompt: 'Was vereinbaren sie am Ende?', options: ['Einen Arbeitsvertrag', 'Ein zweites Gespräch', 'Eine Gehaltserhöhung', 'Einen Urlaub'], answer: 1, explanation: 'Ikkinchi suhbatga kelishadilar.' },
      { type: 'short_answer', prompt: 'Welche Sprachen spricht Frau Yilmaz?', answer: ['Deutsch, Englisch und Türkisch', 'Deutsch Englisch Türkisch'], explanation: 'Uch til.' },
    ],
  },
  {
    level: 'b1-2', slug: 'soziale-medien', title: 'Soziale Medien im Alltag', minutes: 5,
    body: `Soziale Medien sind aus dem Alltag vieler Menschen nicht mehr wegzudenken. Sie helfen uns, mit Freunden in Kontakt zu bleiben, Informationen zu teilen und neue Ideen zu entdecken. Gleichzeitig kritisieren Expertinnen und Experten, dass ständige Benachrichtigungen die Konzentration stören. Studien zeigen, dass besonders Jugendliche oft mehrere Stunden pro Tag online sind. Einige Schulen haben deshalb Regeln für die Handynutzung eingeführt. Entscheidend ist vermutlich nicht die Frage, ob wir soziale Medien nutzen, sondern wie bewusst wir sie nutzen. Wer klare Pausen einplant und Benachrichtigungen ausschaltet, kann die Vorteile genießen, ohne die Kontrolle zu verlieren.`,
    glossary: [{ de: 'wegzudenken', uz: 'tasavvur qilib bo‘lmaydigan' }, { de: 'die Benachrichtigung', uz: 'bildirishnoma' }, { de: 'die Konzentration', uz: 'diqqat' }, { de: 'einplanen', uz: 'rejalashtirmoq' }, { de: 'bewusst', uz: 'ongli' }],
    questions: [
      { type: 'mcq', prompt: 'Was ist laut Text ein Vorteil sozialer Medien?', options: ['Mehr Schlaf', 'Kontakt zu Freunden', 'Bessere Noten', 'Weniger Stress'], answer: 1, explanation: 'Do‘stlar bilan aloqada bo‘lishga yordam beradi.' },
      { type: 'true_false', prompt: 'Der Text empfiehlt, soziale Medien komplett zu vermeiden.', answer: false, explanation: 'Matn ongli foydalanishni tavsiya qiladi.' },
      { type: 'short_answer', prompt: 'Was kann man tun, um die Kontrolle zu behalten?', answer: ['Pausen einplanen und Benachrichtigungen ausschalten', 'klare Pausen einplanen'], explanation: 'Tanaffus rejalashtirish va bildirishnomalarni o‘chirish.' },
    ],
  },
  {
    level: 'b2-1', slug: 'klima-staedte', title: 'Städte und Klima', minutes: 6,
    body: `Städte sind für einen erheblichen Teil der globalen CO₂-Emissionen verantwortlich. Gleichzeitig bieten sie die besten Möglichkeiten, Verkehr, Gebäude und Energie effizienter zu organisieren. Viele Kommunen setzen deshalb auf dichtere Bebauung, bessere Fahrradwege und den Ausbau des öffentlichen Nahverkehrs. Kritiker wenden ein, dass solche Maßnahmen soziale Ungleichheit verstärken können, wenn steigende Mieten einkommensschwache Familien aus den Zentren verdrängen. Eine erfolgreiche Klimapolitik muss daher ökologische Ziele mit sozialer Gerechtigkeit verbinden. Entscheidend sind verlässliche Finanzierung, transparente Planung und eine Beteiligung der betroffenen Bürgerinnen und Bürger.`,
    glossary: [{ de: 'die Emission', uz: 'chiqindi, emissiya' }, { de: 'die Bebauung', uz: 'qurilish' }, { de: 'der Nahverkehr', uz: 'shahar transporti' }, { de: 'verdrängen', uz: 'siqib chiqarmoq' }, { de: 'verlässlich', uz: 'ishonchli' }],
    questions: [
      { type: 'mcq', prompt: 'Welche Maßnahme nennt der Text?', options: ['Mehr Parkplätze', 'Ausbau des Nahverkehrs', 'Höhere Mieten', 'Weniger Fahrradwege'], answer: 1, explanation: 'Jamoat transportini rivojlantirish.' },
      { type: 'true_false', prompt: 'Der Text sagt, Klimapolitik müsse auch soziale Fragen berücksichtigen.', answer: true, explanation: 'Ijtimoiy adolat bilan bog‘lanishi kerak.' },
      { type: 'short_answer', prompt: 'Was wird Kritikern zufolge durch steigende Mieten verstärkt?', answer: ['soziale Ungleichheit', 'Ungleichheit'], explanation: 'Ijtimoiy tengsizlik.' },
    ],
  },
  {
    level: 'b2-2', slug: 'homeoffice', title: 'Homeoffice: Fluch oder Segen?', minutes: 6,
    body: `Homeoffice hat viele Vorteile: Es spart Pendelzeit, ermöglicht flexible Arbeitszeiten und kann die Vereinbarkeit von Beruf und Familie erleichtern. Allerdings zeigen Untersuchungen, dass die Grenze zwischen Arbeit und Freizeit verschwimmt, wenn der Schreibtisch im Wohnzimmer steht. Manche Beschäftigte fühlen sich isoliert, weil der informelle Austausch mit Kolleginnen und Kollegen fehlt. Unternehmen wiederum müssen in digitale Infrastruktur investieren und klare Regeln für Erreichbarkeit vereinbaren. Eine pauschale Antwort gibt es nicht. Entscheidend ist, ob Arbeitgeber und Beschäftigte gemeinsam ein Modell entwickeln, das sowohl Produktivität als auch Gesundheit berücksichtigt.`,
    glossary: [{ de: 'die Pendelzeit', uz: 'yo‘lga ketadigan vaqt' }, { de: 'verschwimmen', uz: 'chegarasi yo‘qolmoq' }, { de: 'isoliert', uz: 'yakkalangan' }, { de: 'die Erreichbarkeit', uz: 'aloqada bo‘lish' }, { de: 'pauschal', uz: 'umumiy, biryoqlamа' }],
    questions: [
      { type: 'mcq', prompt: 'Welcher Vorteil wird genannt?', options: ['Höheres Gehalt', 'Weniger Pendelzeit', 'Mehr Meetings', 'Kürzere Arbeitswoche'], answer: 1, explanation: 'Yo‘lga ketadigan vaqt tejaladi.' },
      { type: 'true_false', prompt: 'Der Text empfiehlt eine pauschale Lösung für alle.', answer: false, explanation: '“Eine pauschale Antwort gibt es nicht”.' },
      { type: 'short_answer', prompt: 'Was fehlt manchen Beschäftigten im Homeoffice?', answer: ['der informelle Austausch', 'Kontakt zu Kollegen', 'der Austausch mit Kollegen'], explanation: 'Hamkasblar bilan norasmiy muloqot.' },
    ],
  },
  {
    level: 'c1-1', slug: 'forschung-und-gesellschaft', title: 'Wissenschaft und Gesellschaft', minutes: 7,
    body: `Wissenschaftliche Erkenntnisse entstehen selten in einem luftleeren Raum. Sie sind eingebettet in institutionelle Strukturen, politische Prioritäten und kulturelle Erwartungen. Wer Forschung fördert, beeinflusst zugleich, welche Fragen überhaupt gestellt werden. Dieser Zusammenhang wird häufig übersehen, wenn von der vermeintlichen Neutralität der Wissenschaft die Rede ist. Eine reflektierte Wissenschaftspolitik sollte daher nicht nur Exzellenz messen, sondern auch transparent machen, welche Interessen in Forschungsagenden einfließen. Zugleich bleibt die methodische Kontrolle unverzichtbar: Ergebnisse müssen reproduzierbar, Daten nachvollziehbar und Schlussfolgerungen anfechtbar sein. Nur so kann Wissenschaft ihr Vertrauen rechtfertigen, ohne den Anspruch auf Kritik aufzugeben.`,
    glossary: [{ de: 'eingebettet', uz: 'singdirilgan' }, { de: 'vermeintlich', uz: 'go‘yoki' }, { de: 'die Forschungsagenda', uz: 'tadqiqot kun tartibi' }, { de: 'reproduzierbar', uz: 'takrorlanadigan' }, { de: 'anfechtbar', uz: 'e’tiroz bildirsa bo‘ladigan' }],
    questions: [
      { type: 'mcq', prompt: 'Was betont der Text?', options: ['Forschung ist völlig neutral.', 'Forschung ist von Institutionen und Interessen geprägt.', 'Forschung braucht keine Kontrolle.', 'Forschung ist nur Politik.'], answer: 1, explanation: 'Tadqiqot institutlar va manfaatlar ta’sirida.' },
      { type: 'true_false', prompt: 'Laut Text müssen Ergebnisse reproduzierbar sein.', answer: true, explanation: 'Metodik nazorat zarur.' },
      { type: 'short_answer', prompt: 'Was sollte eine reflektierte Wissenschaftspolitik transparent machen?', answer: ['welche Interessen in Forschungsagenden einfließen', 'Interessen'], explanation: 'Tadqiqot kun tartibiga ta’sir qiluvchi manfaatlar.' },
    ],
  },
  {
    level: 'c1-2', slug: 'fortschritt', title: 'Fortschritt als Ambivalenz', minutes: 8,
    body: `Der Begriff des Fortschritts verspricht Bewegung in eine bessere Zukunft. Doch jede technische Errungenschaft erzeugt neue Abhängigkeiten und verdrängt bestehende Praktiken. Das Smartphone erweitert unsere Kommunikation und bindet zugleich unsere Aufmerksamkeit. Medizinische Innovationen verlängern Leben, werfen aber Fragen nach Gerechtigkeit und Zugang auf. Fortschritt ist deshalb kein eindimensionaler Prozess, sondern ein Geflecht von Gewinnen und Verlusten, das je nach Perspektive anders bewertet wird. Wer ihn gestalten will, muss nicht nur fragen, was möglich ist, sondern auch, wem es nützt und wer die Kosten trägt. Eine solche Politik benötigt Urteilskraft statt blinder Beschleunigung.`,
    glossary: [{ de: 'die Errungenschaft', uz: 'yutuq' }, { de: 'verdrängen', uz: 'siqib chiqarmoq' }, { de: 'eindimensional', uz: 'bir o‘lchovli' }, { de: 'das Geflecht', uz: 'to‘qima, bog‘lanish' }, { de: 'die Urteilskraft', uz: 'muhokama qilish qobiliyati' }],
    questions: [
      { type: 'mcq', prompt: 'Was sagt der Text über Fortschritt?', options: ['Er ist immer positiv.', 'Er hat Gewinne und Verluste.', 'Er ist nur technisch.', 'Er ist beendet.'], answer: 1, explanation: 'Yutuq va yo‘qotishlar birga.' },
      { type: 'true_false', prompt: 'Der Text fordert blinde Beschleunigung.', answer: false, explanation: '“Urteilskraft statt blinder Beschleunigung”.' },
      { type: 'short_answer', prompt: 'Welche zwei Fragen sollte eine gestaltende Politik stellen?', answer: ['was möglich ist und wem es nützt', 'was möglich ist, wem es nützt und wer die Kosten trägt'], explanation: 'Nima mumkin va kimga foyda.' },
    ],
  },
];

const LISTENING_ITEMS = [
  {
    level: 'a1-1', slug: 'am-telefon', title: 'Am Telefon', voice: 'de-DE', speed: 1,
    script: `Guten Tag, hier ist Anna Schmidt. Ich möchte einen Termin beim Arzt machen. Geht es am Montag um zehn Uhr? Nein? Dann am Dienstag um vierzehn Uhr. Ja, das passt gut. Vielen Dank. Auf Wiederhören.`,
    questions: [
      { type: 'mcq', prompt: 'Wer ruft an?', options: ['Anna Schmidt', 'Ein Arzt', 'Eine Lehrerin', 'Ein Taxifahrer'], answer: 0, explanation: 'U o‘zini Anna Schmidt deb tanishtiradi.' },
      { type: 'true_false', prompt: 'Der Termin ist am Montag um zehn Uhr.', answer: false, explanation: 'Dushanba vaqti mos kelmaydi, seshanba 14:00.' },
    ],
  },
  {
    level: 'a1-2', slug: 'wochenende', title: 'Mein Wochenende', voice: 'de-DE', speed: 1,
    script: `Am Samstag fahre ich mit dem Fahrrad an den See. Das Wetter ist schön und ich nehme ein Picknick mit. Am Abend besuche ich meine Freundin. Wir kochen zusammen und sehen einen Film. Am Sonntag bleibe ich zu Hause und lerne für die Prüfung.`,
    questions: [
      { type: 'mcq', prompt: 'Wohin fährt die Person am Samstag?', options: ['In die Stadt', 'An den See', 'Ins Kino', 'Zur Schule'], answer: 1, explanation: 'Velosipedda ko‘lga boradi.' },
      { type: 'true_false', prompt: 'Am Sonntag lernt die Person.', answer: true, explanation: 'Imtihonga tayyorlanadi.' },
    ],
  },
  {
    level: 'a2-1', slug: 'durchsage-bahnhof', title: 'Durchsage am Bahnhof', voice: 'de-DE', speed: 1,
    script: `Achtung, eine Durchsage: Der Zug nach München fährt heute nicht von Gleis acht, sondern von Gleis zwölf. Der Zug hat leider zwanzig Minuten Verspätung. Reisende nach München werden gebeten, sich zum Gleis zwölf zu begeben. Wir entschuldigen uns für die Unannehmlichkeiten.`,
    questions: [
      { type: 'mcq', prompt: 'Von welchem Gleis fährt der Zug nach München?', options: ['Gleis 8', 'Gleis 12', 'Gleis 20', 'Gleis 2'], answer: 1, explanation: 'Gleis zwölf.' },
      { type: 'true_false', prompt: 'Der Zug hat keine Verspätung.', answer: false, explanation: 'Yigirma daqiqa kechikish bor.' },
    ],
  },
  {
    level: 'a2-2', slug: 'im-restaurant', title: 'Im Restaurant', voice: 'de-DE', speed: 1,
    script: `Guten Abend, haben Sie einen Tisch für zwei Personen? Ja, am Fenster ist noch frei. Ich hätte gern die Tomatensuppe und danach das Hähnchen mit Reis. Und ich nehme einen Apfelsaft. Zum Dessert möchten wir bitte einen Kuchen teilen. Die Rechnung, bitte. Zusammen oder getrennt? Zusammen, danke.`,
    questions: [
      { type: 'mcq', prompt: 'Was bestellt die erste Person als Hauptgericht?', options: ['Tomatensuppe', 'Hähnchen mit Reis', 'Kuchen', 'Apfelsaft'], answer: 1, explanation: 'Asosiy taom — tovuq va guruch.' },
      { type: 'true_false', prompt: 'Die Gäste zahlen getrennt.', answer: false, explanation: '“Zusammen” — birga to‘lashadi.' },
    ],
  },
  {
    level: 'b1-1', slug: 'stellenangebot', title: 'Stellenangebot', voice: 'de-DE', speed: 1,
    script: `Bei der Firma Nordlicht suchen wir ab September eine Mitarbeiterin oder einen Mitarbeiter für unser Kundenteam. Die Stelle ist in Teilzeit, zwanzig Stunden pro Woche. Wir erwarten gute Deutschkenntnisse, Freundlichkeit und Erfahrung im Umgang mit Kunden. Wir bieten eine gründliche Einarbeitung, flexible Arbeitszeiten und die Möglichkeit, teilweise im Homeoffice zu arbeiten. Bewerbungen senden Sie bitte bis zum fünfzehnten August per E-Mail an personal@nordlicht.de.`,
    questions: [
      { type: 'mcq', prompt: 'Wie viele Stunden pro Woche umfasst die Stelle?', options: ['Zehn', 'Zwanzig', 'Dreißig', 'Vierzig'], answer: 1, explanation: 'Zwanzig Stunden.' },
      { type: 'true_false', prompt: 'Homeoffice ist teilweise möglich.', answer: true, explanation: '“teilweise im Homeoffice”.' },
      { type: 'short_answer', prompt: 'Bis wann soll man sich bewerben?', answer: ['bis zum fünfzehnten August', '15. August'], explanation: '15-avgustgacha.' },
    ],
  },
  {
    level: 'b1-2', slug: 'podcast-medien', title: 'Podcast: Mediennutzung', voice: 'de-DE', speed: 1,
    script: `In unserem heutigen Podcast sprechen wir über Mediennutzung. Viele Menschen lesen Nachrichten nur noch auf dem Handy. Das ist bequem, aber es hat auch Nachteile. Algorithmen entscheiden, welche Informationen wir sehen. Dadurch entstehen manchmal sogenannte Filterblasen. Wer sich umfassend informieren möchte, sollte verschiedene Quellen vergleichen und nicht nur Überschriften lesen. Unsere Empfehlung: Prüfen Sie, wer den Artikel geschrieben hat und welche Interessen dahinterstehen könnten.`,
    questions: [
      { type: 'mcq', prompt: 'Was entscheidet, welche Informationen wir sehen?', options: ['Der Lehrer', 'Algorithmen', 'Die Polizei', 'Der Verlag'], answer: 1, explanation: 'Algoritmlar.' },
      { type: 'true_false', prompt: 'Der Podcast empfiehlt, nur eine Quelle zu nutzen.', answer: false, explanation: 'Turli manbalarni solishtirish kerak.' },
    ],
  },
  {
    level: 'b2-1', slug: 'radiobeitrag-energie', title: 'Radiobeitrag: Energie', voice: 'de-DE', speed: 1,
    script: `Die Bundesregierung will den Anteil erneuerbarer Energien bis 2035 deutlich erhöhen. Dafür sollen Windparks ausgebaut und neue Speichertechnologien gefördert werden. Kritik kommt von Anwohnern, die Lärm und Veränderungen der Landschaft befürchten. Befürworter betonen, dass die Abhängigkeit von fossilen Brennstoffen langfristig teurer sei. Experten fordern klare Regeln für die Beteiligung der betroffenen Gemeinden und eine bessere finanzielle Unterstützung für ländliche Regionen.`,
    questions: [
      { type: 'mcq', prompt: 'Was will die Regierung erhöhen?', options: ['Den Anteil erneuerbarer Energien', 'Die Zahl der Autos', 'Die Kohleförderung', 'Die Mieten'], answer: 0, explanation: 'Qayta tiklanuvchi energiya ulushi.' },
      { type: 'true_false', prompt: 'Anwohner äußern Kritik wegen Lärm und Landschaft.', answer: true, explanation: 'Shovqin va landshaft o‘zgarishi.' },
      { type: 'short_answer', prompt: 'Was fordern Experten?', answer: ['klare Regeln für Beteiligung und finanzielle Unterstützung', 'Beteiligung der Gemeinden'], explanation: 'Jamoalar ishtiroki va moliyaviy yordam.' },
    ],
  },
  {
    level: 'b2-2', slug: 'interview-politik', title: 'Interview: Politische Beteiligung', voice: 'de-DE', speed: 1,
    script: `Journalistin: Viele junge Menschen sagen, Politik interessiere sie nicht. Was beobachten Sie? Fachmann: Ich glaube, das ist ein Missverständnis. Junge Menschen engagieren sich durchaus, aber oft außerhalb traditioneller Parteien, etwa in Initiativen oder online. Journalistin: Was müsste sich ändern? Fachmann: Politik müsste verständlicher kommunizieren und echte Mitentscheidung ermöglichen. Wer das Gefühl hat, ohnehin nichts bewirken zu können, zieht sich zurück. Journalistin: Und was können Schulen tun? Fachmann: Sie sollten nicht nur Wissen vermitteln, sondern auch konkrete Erfahrungen mit demokratischen Prozessen ermöglichen.`,
    questions: [
      { type: 'mcq', prompt: 'Was beobachtet der Fachmann?', options: ['Junge Menschen interessieren sich gar nicht.', 'Junge Menschen engagieren sich oft außerhalb traditioneller Parteien.', 'Parteien sind beliebter als früher.', 'Schulen sind unwichtig.'], answer: 1, explanation: 'Ular an’anaviy partiyalardan tashqarida faol.' },
      { type: 'true_false', prompt: 'Der Fachmann will, dass Schulen nur Wissen vermitteln.', answer: false, explanation: 'Amaliy tajriba ham kerak.' },
    ],
  },
  {
    level: 'c1-1', slug: 'vortrag-forschung', title: 'Vortrag: Forschungsmethoden', voice: 'de-DE', speed: 1,
    script: `Meine Damen und Herren, im Folgenden möchte ich die methodischen Grundlagen unserer Studie erläutern. Wir haben zwischen März und Juni eine quantitative Befragung mit zweihundert Teilnehmenden durchgeführt. Die Stichprobe wurde nach Alter und Bildungsabschluss geschichtet, um Verzerrungen zu reduzieren. Selbstverständlich bleibt die Aussagekraft begrenzt: Eine Gelegenheitsstichprobe dieser Größe erlaubt keine repräsentativen Schlüsse. Dennoch lassen sich Tendenzen erkennen, die wir anschließend in qualitativen Interviews vertiefen werden.`,
    questions: [
      { type: 'mcq', prompt: 'Welche Methode wurde verwendet?', options: ['Qualitative Interviews', 'Quantitative Befragung', 'Laborversuch', 'Beobachtung'], answer: 1, explanation: 'Miqdoriy so‘rov.' },
      { type: 'true_false', prompt: 'Die Ergebnisse sind repräsentativ für die gesamte Bevölkerung.', answer: false, explanation: 'Muallif cheklovni tan oladi.' },
      { type: 'short_answer', prompt: 'Warum wurde die Stichprobe geschichtet?', answer: ['um Verzerrungen zu reduzieren', 'Verzerrungen zu reduzieren'], explanation: 'Xatolikni kamaytirish uchun.' },
    ],
  },
  {
    level: 'c1-2', slug: 'debatte-fortschritt', title: 'Debatte: Fortschritt', voice: 'de-DE', speed: 1,
    script: `Moderatorin: Ist Fortschritt per se wünschenswert? Gast: Diese Frage setzt voraus, dass Fortschritt ein einheitliches Phänomen sei. Tatsächlich handelt es sich um ein Bündel von Entwicklungen, die unterschiedliche Gruppen unterschiedlich betreffen. Moderatorin: Können Sie das konkretisieren? Gast: Nehmen Sie die Digitalisierung der Arbeitswelt. Sie schafft flexible Modelle, zugleich aber neue Formen der Überwachung. Ob wir das als Fortschritt bezeichnen, hängt von unseren Bewertungsmaßstäben ab. Moderatorin: Brauchen wir also eine Ethik des Fortschritts? Gast: Unbedingt. Nicht jede technische Möglichkeit ist auch gesellschaftlich wünschenswert.`,
    questions: [
      { type: 'mcq', prompt: 'Was kritisiert der Gast an der Frage der Moderatorin?', options: ['Sie sei zu lang.', 'Sie setze einen einheitlichen Fortschrittsbegriff voraus.', 'Sie sei unhöflich.', 'Sie sei zu konkret.'], answer: 1, explanation: 'Savol yagona tushunchani nazarda tutadi.' },
      { type: 'true_false', prompt: 'Der Gast hält eine Ethik des Fortschritts für nötig.', answer: true, explanation: '“Unbedingt”.' },
    ],
  },
];

const EXAM_FAMILIES = [
  {
    slug: 'goethe', name: 'Goethe-Zertifikat', levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
    website: 'https://www.goethe.de/de/prf.html', sample_url: 'https://www.goethe.de/de/spr/prf/ub.html',
    description: 'Goethe-Institut tomonidan o‘tkaziladigan nemis tili imtihonlari. A1–C1 darajalarida Lesen, Hören, Schreiben va Sprechen bo‘limlari bor.',
    parts: [
      { skill: 'lesen', title: 'Lesen', minutes: 25, note: 'Qisqa matnlar va e’lonlar bo‘yicha savollar.' },
      { skill: 'hoeren', title: 'Hören', minutes: 20, note: 'Dialoglar va e’lonlarni tinglab savollarga javob berish.' },
      { skill: 'schreiben', title: 'Schreiben', minutes: 20, note: 'Qisqa xabar yoki email yozish.' },
      { skill: 'sprechen', title: 'Sprechen', minutes: 15, note: 'O‘zini tanishtirish, savol-javob va suhbat.' },
    ],
  },
  {
    slug: 'telc', name: 'telc Deutsch', levels: ['A1', 'A2', 'B1', 'B2', 'C1'],
    website: 'https://www.telc.net/', sample_url: 'https://www.telc.net/pruefungsteilnehmende/pruefungen/',
    description: 'telc — Yevropa bo‘ylab tan olingan sertifikat tizimi. Imtihon tuzilishi darajaga qarab farq qiladi.',
    parts: [
      { skill: 'lesen', title: 'Leseverstehen', minutes: 30, note: 'Matn va e’lonlarni tushunish.' },
      { skill: 'hoeren', title: 'Hörverstehen', minutes: 20, note: 'Audio matnlarni tinglash.' },
      { skill: 'schreiben', title: 'Schriftlicher Ausdruck', minutes: 30, note: 'Xat yoki email yozish.' },
      { skill: 'sprechen', title: 'Mündlicher Ausdruck', minutes: 15, note: 'Juftlik yoki guruh suhbati.' },
    ],
  },
  {
    slug: 'testdaf', name: 'TestDaF', levels: ['B2', 'C1'],
    website: 'https://www.testdaf.de/', sample_url: 'https://www.testdaf.de/de/vorbereitung/modelltests/',
    description: 'TestDaF — Germaniyada universitetga kirish uchun keng qo‘llanadigan imtihon. To‘rt qism: Leseverstehen, Hörverstehen, Schriftlicher Ausdruck, Mündlicher Ausdruck.',
    parts: [
      { skill: 'lesen', title: 'Leseverstehen', minutes: 60, note: 'Akademik matnlar va savollar.' },
      { skill: 'hoeren', title: 'Hörverstehen', minutes: 40, note: 'Ma’ruza va suhbatlar.' },
      { skill: 'schreiben', title: 'Schriftlicher Ausdruck', minutes: 60, note: 'Grafik tavsifi va argumentativ matn.' },
      { skill: 'sprechen', title: 'Mündlicher Ausdruck', minutes: 35, note: 'Kompyuterda yozib olinadigan topshiriqlar.' },
    ],
  },
];

const BLOG_POSTS = [
  {
    slug: 'nemis-tilini-oyinlar-bilan-organish', title: 'Nemis tilini o‘yinlar bilan o‘rganish: 5 ta amaliy usul', description: 'O‘yinlar orqali so‘z boyligini oshirishning samarali usullari va Worthub mashqlari.',
    tags: ['o‘rganish', 'o‘yinlar'], body: `Nemis tilini yodlash zerikarli bo‘lishi shart emas. Tadqiqotlar shuni ko‘rsatadiki, faol eslash va takrorlash oddiy o‘qishdan ko‘ra samaraliroq.\n\nBirinchi usul — “Der-Die-Das” o‘yini. Har bir otni artikli bilan yodlang va xatoni darhol tuzating. Ikkinchi usul — vaqt chegarasi qo‘yish: 60 soniyada 10 ta so‘zni tarjima qilish miyani faol ushlab turadi.\n\nUchinchi usul — kontekst. So‘zni yolg‘iz emas, qisqa gap ichida o‘rganing. To‘rtinchi usul — takrorlash jadvali: 1, 3, 7 va 15-kunlarda qayta ko‘ring. Beshinchi usul — ovoz chiqarib gapirish.\n\nWorthub’dagi o‘yinlar aynan shu tamoyillarga asoslangan: har bir to‘g‘ri javob XP beradi, xato esa takrorlash ro‘yxatiga tushadi.`,
  },
  {
    slug: 'goethe-a1-imtihoniga-tayyorlanish', title: 'Goethe A1 imtihoniga qanday tayyorlanish kerak?', description: 'A1 imtihoni tuzilishi, vaqt taqsimoti va uy sharoitida mashq qilish rejasi.',
    tags: ['imtihon', 'goethe'], body: `Goethe A1 — nemis tilidagi birinchi rasmiy imtihon. U to‘rt qismdan iborat: Lesen, Hören, Schreiben va Sprechen.\n\nLesen qismida e’lonlar, xabarlar va qisqa matnlar beriladi. Asosiy strategiya — savolni avval o‘qish, keyin matndan kalit so‘zni izlash. Hören qismida raqamlar, vaqt va joy nomlariga e’tibor bering.\n\nSchreiben qismida odatda qisqa xabar yoki forma to‘ldirish so‘raladi. Shablon iboralarni yodlang: “Liebe …”, “Ich komme am …”, “Viele Grüße”. Sprechen qismida o‘zingizni tanishtirish, savol berish va javob berish kerak bo‘ladi.\n\nKuniga 20 daqiqa: 5 daqiqa tinglash, 5 daqiqa o‘qish, 5 daqiqa yozish va 5 daqiqa ovoz chiqarib gapirish. Worthub’dagi A1 daraja testi va AI Suhbat bilan mashq qiling.`,
  },
  {
    slug: 'telc-va-goethe-farqi', title: 'telc va Goethe: qaysi sertifikatni tanlash kerak?', description: 'Ikki tizimning tuzilishi, tan olinishi va tanlash mezonlari haqida qisqa qo‘llanma.',
    tags: ['imtihon', 'telc'], body: `Goethe va telc — Germaniyada eng keng tarqalgan ikki sertifikat tizimi. Ikkalasi ham CEFR darajalariga mos keladi, lekin tuzilishi va topshirish shakli farq qiladi.\n\nGoethe imtihonlari ko‘proq kommunikativ topshiriqlarga urg‘u beradi. telc ko‘pincha aniqroq format va vaqt chegaralariga ega. TestDaF esa akademik maqsadlar uchun mo‘ljallangan.\n\nTanlashda maqsadingizni aniqlang: universitetga kirish uchun TestDaF yoki Goethe C1, ish uchun B1/B2 sertifikati kerak bo‘lishi mumkin. Har bir muassasaning talabini oldindan tekshiring.\n\nWorthub hech bir tashkilot bilan bog‘liq emas va rasmiy sertifikat bermaydi. Bizning testlarimiz faqat mashq uchun.`,
  },
  {
    slug: 'soz-boyligini-kengaytirish', title: 'So‘z boyligini 30 kunda kengaytirish rejasi', description: 'Kuniga 10 ta so‘z, kontekst va takrorlash: amalga oshirish mumkin bo‘lgan reja.',
    tags: ['o‘rganish', 'lug‘at'], body: `Bir oyda 300 ta faol so‘zni o‘zlashtirish real maqsad. Buning uchun kuniga 10 ta yangi so‘z yetarli, lekin ularni faqat yodlash yetmaydi.\n\nHar kuni: 10 ta yangi so‘zni artikli va misol gapi bilan yozing. 5 daqiqa davomida ularni ovoz chiqarib takrorlang. Kun oxirida 10 ta so‘zdan 5 tasini qisqa hikoyada ishlating.\n\nHar hafta: 70 ta so‘zni takrorlang, xato qilganlarini alohida ro‘yxatga oling. Worthub’dagi “Takrorlash” bo‘limi buni avtomatik bajaradi.\n\nMuhim qoida: passiv tanilish emas, faol ishlatish muhim. Har bir so‘zni kamida uch marta o‘zingiz gapda qo‘llang.`,
  },
  {
    slug: 'ai-bilan-nemis-tilini-organish', title: 'AI bilan nemis tilini o‘rganish: imkoniyat va chegaralar', description: 'AI suhbatdosh, yozuv tekshiruvi va tushuntirishlardan oqilona foydalanish.',
    tags: ['ai', 'o‘rganish'], body: `Sun’iy intellekt til o‘rganishda foydali yordamchi bo‘lishi mumkin, lekin u o‘qituvchini to‘liq almashtirmaydi.\n\nAI Suhbat bilan siz istalgan vaqtda nemis tilida gaplashishingiz mumkin. Har bir xabardan keyin tuzatish, qoida va yaxshiroq variantni ko‘rsatamiz. AI Yozish esa insho va xatlaringizni rubrika bo‘yicha baholaydi.\n\nChegaralar: AI xato qilishi mumkin, rasmiy imtihon baholovchisi emas va ba’zi madaniy nozikliklarni tushunmasligi mumkin. Muhim qarorlar uchun o‘qituvchi yoki rasmiy manbalarga murojaat qiling.\n\nWorthub’da AI javoblari server orqali ishlaydi, kalit brauzerga chiqmaydi va kunlik limitlar qo‘llanadi.`,
  },
  {
    slug: 'b1-darajasidan-b2-ga-otish', title: 'B1 dan B2 ga o‘tish: nimaga e’tibor berish kerak?', description: 'B2 darajaga xos matn tuzilishi, argumentatsiya va lug‘at strategiyalari.',
    tags: ['daraja', 'b2'], body: `B1 dan B2 ga o‘tishda asosiy farq — fikrni dalillash va murakkab matnlarni tushunish qobiliyati.\n\nB2 da sizdan nafaqat to‘g‘ri gap tuzish, balki fikrni izchil bayon qilish talab qilinadi. “Zunächst”, “darüber hinaus”, “im Gegensatz dazu” kabi bog‘lovchilarni o‘rganing.\n\nLug‘at boyligini mavzular bo‘yicha guruhlang: atrof-muhit, iqtisod, ta’lim, texnologiya. Har bir mavzuda 30–40 ta faol so‘z yetarli.\n\nYozma mashq: har hafta bitta argumentativ insho yozing va rubrika bo‘yicha o‘zingizni baholang. Tinglash: podcast va yangiliklarni 1x tezlikda, keyin transkript bilan tekshiring.`,
  },
];

module.exports = {
  READING_TEXTS, LISTENING_ITEMS, EXAM_FAMILIES, BLOG_POSTS,
};
