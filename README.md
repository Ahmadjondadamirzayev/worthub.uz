# Worthub — nemis–o‘zbek ta’lim platformasi

**worthub.uz** — nemis tilini A1.1 dan C1.2 gacha o‘qitish uchun to‘liq o‘zbekcha interfeysli platforma: lug‘at, darslar, grammatika, o‘qish/tinglash, AI suhbat va yozish, imtihonga tayyorlanish, sertifikatlar va o‘yinlar.

## Texnologiya

| Qism | Texnologiya |
| --- | --- |
| Frontend | React 18 + Vite + React Router + framer-motion + lucide-react |
| Backend | Node.js + Express (bir xil kod locally va Vercel serverless) |
| Ma’lumotlar bazasi | Turso (libSQL), mahalliy `server/data/worthub.db` fallback |
| Fayllar | Vercel Blob (mahalliy `server/uploads/`) |
| AI | Server tomonidagi Anthropic klient; kalit faqat serverda |
| Xavfsizlik | httpOnly JWT cookie, bcrypt, CSRF, DBda saqlanadigan rate limit, helmet |
| SEO | Server-rendered HTML, JSON-LD, ko‘p tilli sitemap, robots.txt |

## Boshlash (mahalliy)

```bash
npm install
cp .env.example .env      # ADMIN_PATH va admin parolini o‘zgartiring
npm run seed              # 10 daraja, 66 dars, 492 so‘z, 30 grammatika darsi
npm run dev               # web: http://localhost:5173, api: http://localhost:5000
```

`npm run build` ishlab chiqarish bundle’ini `client/dist/` ga yig‘adi. `npm start` esa Express orqali tayyor saytni ko‘rsatadi.

Kontent A1.1–C1.2 darajalari bo‘yicha `server/src/curriculum.js`, `grammar-data.js`, `content-data.js` va `seed-data.js` dan yig‘iladi. `CONTENT_VERSION` eski foydalanuvchi ma’lumotlarini o‘chirmasdan yangi kontentni qo‘shadi.

## AI xizmatlari

- **AI Suhbat** — nemischa matn va ovozli suhbat (brauzerning `de-DE` nutq tanish/sintez qilishi). Daraja, vaziyat va imtihon rejimi tanlanadi. Har bir xabarda yig‘iladigan o‘zbekcha tahlil, suhbat xulosasi va saqlangan tarix bor. Ovoz yozib olinmaydi.
- **AI Yozish** — imtihon uslubidagi topshiriqlar, shaffof rubrika (vazifa, izchillik, lug‘at, grammatika), tuzatilgan matn, o‘zbekcha izohlar va namuna javob.
- **Tushuntir** — dars va mashqlarda xato javob uchun qisqa o‘zbekcha izoh.
- **AI kontent** — o‘qish matnlari va tinglash skriptlari; admin avtomatik chop etishni yoqmasa, tekshiruv navbatiga tushadi.

Sozlash:

```env
ANTHROPIC_API_KEY=sk-ant-...
AI_MODEL=claude-sonnet-4-5
```

Kalit bo‘lmasa yoki AI limiti tugasa, sayt “AI hozir band” xabari bilan deterministik mashq rejimiga o‘tadi — hech qanday sahifa buzilmaydi. Xarajat uchun kunlik foydalanuvchi limiti, kunlik byudjet, umumiy byudjet va favqulodda o‘chirish (kill switch) admin panelida boshqariladi. AI javoblari xato bo‘lishi mumkin va rasmiy imtihon bahosi emas.

## Imtihon va sertifikatlar

- Goethe A1–C1, telc A1–C1 va TestDaF B2–C1 tuzilmalari, o‘zbekcha ma’lumot sahifalari, rasmiy sayt va bepul namuna havolalari.
- Barcha “Namuna testlar” Worthub tomonidan tuzilgan original mashqlar. Copyright bilan himoyalangan rasmiy savollar, audio yoki logotiplar ishlatilmaydi. Platforma Goethe, telc yoki TestDaF bilan bog‘liq emas.
- Mashq va Imtihon rejimi: taymer, savol navigatori, belgilash, avtomatik saqlash, xatolar tahlili, ko‘nikma bo‘yicha ball va taxminiy CEFR. Har bir urinishda savollar tartibi aralashtiriladi va urinish davomida o‘zgarmaydi.
- Har bir daraja uchun daraja testi. Standart o‘tish chegarasi 70% (admin panelida o‘zgartiriladi). Natijadan PDF sertifikat yaratiladi; QR kod `/sertifikat/tekshirish/<id>` sahifasiga olib boradi. Sertifikatda “Worthub o‘quv sertifikati (rasmiy Goethe/telc/TestDaF sertifikati emas)” yozuvi bor.

## SEO

- `/lugat/<slug>`, `/darslar`, `/darajalar/<slug>`, `/grammatika/<slug>`, `/oqish/<slug>`, `/tinglash/<slug>`, `/imtihon/...`, `/blog/<slug>` kabi ommaviy sahifalar crawler’larga tayyor HTML bilan beriladi.
- Har sahifada noyob o‘zbekcha `title`, `description`, canonical, breadcrumb, hreflang `uz` va JSON-LD (WebSite, Organization, Course, DefinedTerm, FAQPage, Article) mavjud.
- `sitemap.xml` indeks + `sitemap-pages`, `sitemap-lugat`, `sitemap-darslar`, `sitemap-grammatika`, `sitemap-imtihon`, `sitemap-blog`. `robots.txt` admin, profil, o‘yinlar va auth sahifalarini yashiradi.
- Admin panelidagi **SEO boshqaruvi** orqali sahifa sarlavhasi, tavsifi, OG rasmi va `noindex` holati bekor qilinadi.
- Google Search Console va Yandex Webmaster tasdiqlash kodlari (Vercel muhit o‘zgaruvchilari sifatida ham qo‘shing):

```env
SEARCH_CONSOLE_VERIFICATION=
YANDEX_VERIFICATION=
BING_SITE_VERIFICATION=
```

### Domainni qidiruv tizimlariga qo‘shish (bosqichma-bosqich)

1. `SITE_URL` ni haqiqiy domen bilan to‘ldiring (masalan `https://worthub.uz`) va `.env`/Vercel **Environment Variables** ga `SEARCH_CONSOLE_VERIFICATION`, `YANDEX_VERIFICATION`, `BING_SITE_VERIFICATION` kodlarini qo‘ying. Deploy qilingandan so‘ng bosh sahifaning HTML kodida `<meta name="google-site-verification">` va `<meta name="yandex-verification">` teglari borligini tekshiring (`curl https://worthub.uz/`).
2. **Google Search Console** → *Add property* → *URL prefix* → domenni kiriting → *HTML tag* usulini tanlang. Sayt ustasidagi kod bilan bir xil qiymatni qo‘yib *Verify* bosing. (Agar DNS usulini tanlasangiz, TXT yozuvini qo‘shing va `SEARCH_CONSOLE_VERIFICATION` bo‘sh qoldirish mumkin.)
3. **Yandex Webmaster** → *Add site* → *HTML meta tag* → tasdiqlash kodini `YANDEX_VERIFICATION` ga qo‘ying va *Check* bosing. **Bing Webmaster Tools** da ham *Add site* → *HTML meta tag* orqali tasdiqlang.
4. Tasdiqlangandan keyin Search Console → **Sitemaps** → `sitemap.xml` ni kiriting → *Submit*. Yandex va Bingda ham `https://worthub.uz/sitemap.xml` manzilini qo‘shing. `sitemap.xml` ichida faqat ommaviy sahifalar borligini, `ADMIN_PATH` yo‘qligini tekshiring.
5. **URL Inspection** (`/lugat/<slug>`, `/grammatika/<slug>`, `/imtihon/...` kabi bir nechta sahifa uchun) → *Test live URL* → *Request indexing*. Yangi so‘zlar va darslar keyingi sitemap yangilanishida o‘z-o‘zidan qo‘shiladi (`lastmod` bazadan olinadi).
6. **Pages** hisobotida “Excluded by ‘noindex’ tag” va “Crawled – currently not indexed” holatlarini kuzating. Admin, profil, o‘yinlar va kirish sahifalari atayin `noindex`/`Disallow` qilingan — bu xato emas.
7. Har oyda *Core Web Vitals* hisobotini tekshiring; Rasmlar va fontlar allaqachon optimallashtirilgan. Hech qanday reyting va’da qilinmaydi — bu faqat indekslanishni osonlashtiradi.

Analitika faqat cookie bannerida rozilik berilgandan keyin yoqiladi. Reklama kuzatuvi ishlatilmaydi.

## Yashirin admin panel

- Panel faqat `ADMIN_PATH` dagi maxfiy manzil bilan ochiladi; saytda havola yo‘q, sitemap’da yo‘q, `/admin`, `/panel`, `/wp-admin` kabi yo‘llar 404 qaytaradi. Admin javoblari `X-Robots-Tag: noindex, nofollow` bilan yuboriladi.
- Bo‘limlar: dashboard, so‘zlar (CRUD + bulk), PDF import, darslar/darajalar, grammatika, o‘qish/tinglash, **Test Builder**, **AI tekshiruv navbati**, **sertifikatlar**, **AI foydalanish + kill switch**, **SEO boshqaruvi**, foydalanuvchilar, kirish jurnali, sozlamalar va parol.
- Kontentni faqat admin tahrirlaydi. AI yaratgan kontent avtomatik chop etilmaydi (sozlama yoqilmagan bo‘lsa).

## Maxfiylik

Parollar bcrypt bilan xeshlanadi; kirish hodisalarida IP faqat xesh shaklida saqlanadi; onlayn heartbeat har 60 soniyada yuboriladi. Foydalanuvchi `/maxfiylik` sahifasidan o‘quv natijalari, AI suhbatlari va sertifikatlarni o‘chirishi yoki hisobni butunlay yopishi mumkin. Batafsil `/maxfiylik` sahifasida.

## O‘yinlar

Kartochkalar, Juftlikni top, Test, Der–Die–Das, So‘z yig‘ish, Osilgan odam, So‘z yomg‘iri, Tinglab top, Tezkor yozuv, Kunlik chaqiriq + leaderboard. Barchasi XP beradi, natijalar tizimga kirgan foydalanuvchilar uchun saqlanadi.

## Loyiha tuzilishi

```
api/index.js                 Vercel serverless entry (Express app)
server/src/db.js             Schema, settings, seed/ensureContent
server/src/curriculum.js     A1.1–C1.2 dastur ma’lumotlari
server/src/grammar-data.js   30 grammatika darsi va mashqlar
server/src/content-data.js   O‘qish, tinglash, imtihon, blog
server/src/ai.js             AI wrapper, limitlar, kesh, fallback
server/src/seo.js            Meta, prerender, sitemap, robots
server/src/routes/           Public, content, practice, AI, certificates, user, admin
client/src/pages/            Ommaviy sahifalar va AI/imtihon markazi
client/src/games/            10 ta o‘yin
client/src/admin/            Yashirin admin panel (lazy chunk)
client/public/               PWA manifest, ikonlar, service worker, OG rasm
```
