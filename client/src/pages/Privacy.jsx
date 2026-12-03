import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, LockKeyhole, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

const SECTIONS = [
  {
    title: '1. Umumiy ma’lumot',
    paragraphs: [
      'Ushbu maxfiylik siyosati Worthub (worthub.uz) tomonidan foydalanuvchi ma’lumotlarining qanday yig‘ilishi, saqlanishi va himoyalanishini tushuntiradi. Saytdan foydalanish orqali siz ushbu qoidalarga rozilik bildirasiz.',
      'Oxirgi yangilanish: 2026-yil. Biz ma’lumotlaringizni faqat xizmatni yaxshilash, hisobingizni himoya qilish va o‘rganish natijalarini saqlash maqsadida ishlatamiz.',
    ],
  },
  {
    title: '2. Qanday ma’lumotlar to‘playmiz',
    paragraphs: [
      'Ro‘yxatdan o‘tganingizda ismingiz, foydalanuvchi nomingiz va elektron pochta manzilingizni so‘raymiz. Parolingiz faqat shifrlangan ko‘rinishda saqlanadi va biz uni hech qachon ochiq ko‘rinishda ko‘rmaymiz.',
      'O‘rganish jarayonida qaysi so‘zlarni bilganingiz, xatolaringiz soni, o‘yin natijalaringiz, kunlik maqsadingiz va sevimli so‘zlaringiz saqlanadi. Bu ma’lumotlar sizning shaxsiy profilingizni tashkil qiladi.',
      'Aloqa shakli orqali yuborgan xabaringiz, mavzu va email manzilingiz javob berish uchun saqlanadi.',
    ],
  },
  {
    title: '3. Hisob xavfsizligi: parol va sessiya',
    paragraphs: [
      'Parollar bcrypt algoritmi yordamida shifrlanadi (hash qilinadi) va ma’lumotlar bazasida faqat shifrlangan nusxasi turadi. Parolni tiklash yoki tasdiqlash uchun uni ochiq ko‘rinishda qaytarib bo‘lmaydi.',
      'Tizimga kirgandan keyin sessiya JWT tokeni bilan tasdiqlanadi. Token JavaScript tomonidan o‘qib bo‘lmaydigan httpOnly cookie sifatida yuboriladi; bu boshqa saytlarning tokenni o‘g‘irlab, siz nomingizdan harakat qilishining oldini oladi.',
      'Barcha o‘zgartiruvchi so‘rovlar (masalan, natija saqlash yoki xabar yuborish) CSRF tokenlari bilan himoyalangan. Sayt bu tokenni har bir so‘rovda tekshiradi.',
    ],
  },
  {
    title: '4. Kirish jurnali va IP manzillar',
    paragraphs: [
      'Xavfsizlik uchun muvaffaqiyatli va muvaffaqiyatsiz kirish urinishlari qayd etiladi. Kirish logida to‘liq IP manzillar saqlanmaydi: ular hashlanadi va qisqartiriladi (truncated). Shuning uchun jurnal sizning aniq manzilingizni oshkor qilmaydi, lekin takroriy urinishlarni aniqlashga yordam beradi.',
      'Noto‘g‘ri parol bilan ko‘p marta urinish hisob vaqtincha bloklanadi. Bu chora tezlik cheklovi (rate limiting) bilan birgalikda ishlaydi.',
    ],
  },
  {
    title: '5. Tezlik cheklovi va suiiste’molga qarshi himoya',
    paragraphs: [
      'Kirish va xabar yuborish so‘rovlariga tezlik cheklovi qo‘llanadi: qisqa vaqt ichida juda ko‘p so‘rov yuborgan manzil yoki hisob vaqtincha cheklanadi. Bu avtomatlashtirilgan hujumlar va spamning oldini oladi.',
      'Shubhali harakatlar aniqlanganda hisob bloklanishi yoki ma’lum so‘rovlar rad etilishi mumkin. Bularning barchasi xizmatning barcha foydalanuvchilar uchun barqaror ishlashini ta’minlash uchun qilingan.',
    ],
  },
  {
    title: '6. Hozir onlayn holati',
    paragraphs: [
      'Sahifa ochiq bo‘lgan vaqtda brauzer har 60 soniyada kichik «mavjudlik» (presence heartbeat) so‘rovi yuboradi. Bu faqat hisobingiz hozir faol ekanligini ko‘rsatadi va administratorlarga hozir kim onlayn ekanligini ko‘rish imkonini beradi.',
      'Varaqni yopganingizdan so‘ng so‘rovlar to‘xtaydi va holatingiz qisqa vaqt ichida «offline» ga o‘zgaradi. Bu ma’lumot so‘zlaringiz yoki natijalaringiz bilan bog‘liq emas.',
    ],
  },
  {
    title: '7. Ma’lumotlar qayerda saqlanadi',
    paragraphs: [
      'Worthub ma’lumotlari Turso bulutli ma’lumotlar bazasida saqlanadi. Hisoblar, so‘zlar, natijalar, sevimlilar, AI suhbat matnlari va sertifikatlar shu bazada turadi.',
      'AI suhbatda ovoz yozib olinmaydi: brauzer nutqni matnga aylantiradi va faqat matn serverga yuboriladi. AI so‘rovlari xarajat va xavfsizlik uchun qisqa muddatli jurnalga yoziladi.',
      'Ma’lumotlarga faqat xizmatni ishlatish uchun zarur bo‘lgan server tomonlari kiradi. Biz shaxsiy ma’lumotlaringizni uchinchi shaxslarga sotmaymiz.',
    ],
  },
  {
    title: '8. AI xizmatlari va uchinchi tomon provayderi',
    paragraphs: [
      'AI Suhbat, AI Yozish, “Tushuntir” va so‘z izohi kabi funksiyalar server orqali AI provayderiga yuboriladi. Xabar matni javob yaratish uchun ishlatiladi; API kaliti faqat serverda saqlanadi va brauzerga hech qachon chiqmaydi.',
      'AI javoblari xato bo‘lishi mumkin. AI bahosi rasmiy imtihon bahosi emas va Goethe, telc yoki TestDaF tomonidan tan olinmaydi.',
      'Kunlik foydalanish limitlari va umumiy byudjet cheklovi suiiste’moldan himoya qiladi. AI o‘chirilgan bo‘lsa, sayt avtomatik mashq rejimida ishlashda davom etadi.',
    ],
  },
  {
    title: '9. Rasmlar va Unsplash',
    paragraphs: [
      'Ba’zi so‘z va daraja rasmlari Unsplash API orqali olinadi. Rasm manzili va unga oid muallif ma’lumoti ilovada ko‘rsatiladi; biz Unsplash litsenziyasi talablariga rioya qilamiz va mualliflarga tegishli raqam beramiz.',
      'Rasm so‘rovi brauzeringizdan server orqali amalga oshiriladi, shuning uchun Unsplash sizning shaxsiy ma’lumotlaringizni olmaydi. Agar mualliflik ma’lumoti noto‘g‘ri ko‘rinse, bizga xabar bering.',
    ],
  },
  {
    title: '10. Cookie fayllari va analitika',
    paragraphs: [
      'Biz zaruriy cookie fayllaridan foydalanamiz: sessiya tokeni (httpOnly), CSRF tokeni va interfeys afzalliklari (masalan, yorug‘/qorong‘u mavzu). Ushbu fayllarsiz sayt to‘g‘ri ishlay olmaydi.',
      'Analitika faqat siz rozilik bildirganingizdan keyin yoqiladi. Rozilikni cookie bannerida boshqarishingiz mumkin. Reklama maqsadidagi kuzatuv cookie fayllaridan foydalanmaymiz.',
    ],
  },
  {
    title: '11. Sizning huquqlaringiz',
    paragraphs: [
      'Hisobingizdagi ma’lumotlarni ko‘rish, tahrirlash yoki o‘chirishni so‘rashingiz mumkin. Quyidagi tugmalar orqali o‘quv natijalari, AI suhbatlari va sertifikatlarni darhol o‘chirish yoki hisobni butunlay yopish mumkin.',
      'Agar saytda shaxsiy ma’lumotlaringiz noto‘g‘ri saqlangan deb hisoblasangiz, darhol xabar berishingizni so‘raymiz.',
    ],
  },
  {
    title: '12. Bolalar ma’lumotlari',
    paragraphs: [
      'Xizmat 13 yoshga to‘lmagan bolalar uchun mo‘ljallanmagan. Agar bunday foydalanuvchi ma’lumotlari aniqlansa, ular o‘chirib tashlanadi.',
    ],
  },
  {
    title: '13. O‘zgarishlar va aloqa',
    paragraphs: [
      'Siyosat yangilanishi mumkin; muhim o‘zgarishlar saytda e’lon qilinadi. Joriy versiya 2026-yilga tegishli.',
      'Savollaringiz bo‘lsa, aloqa sahifasi yoki elektron pochta orqali bizga murojaat qiling.',
    ],
  },
];

/** Privacy policy with explicit security and data-processing disclosures. */
export default function Privacy() {
  const { settings, auth, notify } = useApp();
  const [working, setWorking] = useState('');
  const email = settings?.contact_email || 'assalom@worthub.uz';

  async function clearData() {
    if (!window.confirm('O‘quv natijalari, AI suhbatlar, sertifikatlar va o‘yin natijalari o‘chiriladi. Davom etasizmi?')) return;
    setWorking('data');
    try {
      const result = await api.post('/me/delete-data', {});
      notify(result.message || 'Ma’lumotlar o‘chirildi.');
    } catch (error) { notify(error.message, 'error'); }
    finally { setWorking(''); }
  }

  async function deleteAccount() {
    if (!window.confirm('Hisob butunlay o‘chiriladi. Buni bekor qilib bo‘lmaydi. Davom etasizmi?')) return;
    setWorking('account');
    try {
      await api.delete('/me/account');
      notify('Hisob o‘chirildi.');
      window.setTimeout(() => { window.location.href = '/'; }, 600);
    } catch (error) { notify(error.message, 'error'); }
    finally { setWorking(''); }
  }

  return (
    <>
      <SEOHead title={t('nav.privacy')} description="Worthub maxfiylik siyosati: ma’lumotlar xavfsizligi, cookie, Unsplash va Turso." />
      <section className="section">
        <div className="container" style={{ maxWidth: 900 }}>
          <span className="upper" style={{ color: 'var(--coral)' }}>Huquqiy ma’lumot</span>
          <h1>Maxfiylik siyosati</h1>
          <p className="muted">Oxirgi yangilanish: 2026-yil</p>
          <div className="card" style={{ marginTop: 26, marginBottom: 26 }}>
            <div className="row">
              <ShieldCheck size={26} style={{ color: 'var(--teal)' }} />
              <p style={{ marginBottom: 0 }}><strong>Worthub</strong> sizning ishonchingizni qadrlaydi. Ma’lumotlaringiz himoyalangan va faqat o‘rganish jarayonini yaxshilash uchun ishlatiladi.</p>
            </div>
          </div>
          <div className="stack" style={{ gap: 22 }}>
            {SECTIONS.map((section) => (
              <section key={section.title}>
                <h2 style={{ fontSize: '1.45rem' }}>{section.title}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph} className="muted">{paragraph}</p>)}
              </section>
            ))}
          </div>
          <div className="card" style={{ marginTop: 30 }}>
            <div className="row">
              <LockKeyhole size={24} />
              <div>
                <strong>Aloqa</strong>
                <p className="small muted" style={{ marginBottom: 4 }}>
                  Maxfiylik bilan bog‘liq savollar: <a href={`mailto:${email}`} style={{ fontWeight: 700 }}>{email}</a>
                </p>
                <Link className="small" style={{ color: 'var(--teal)', fontWeight: 800 }} to="/aloga">Aloqa sahifasi →</Link>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 18, borderColor: 'var(--coral)' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.35rem' }}>Ma’lumotlarimni o‘chirish</h2>
            {!auth?.user ? (
              <p className="muted" style={{ margin: 0 }}>
                Ma’lumotlarni boshqarish uchun <Link to="/kirish" style={{ color: 'var(--teal)', fontWeight: 800 }}>tizimga kiring</Link>.
              </p>
            ) : (
              <>
                <p className="muted">
                  “O‘quv ma’lumotlarini o‘chirish” natijalar, AI suhbatlar, sertifikatlar, sevimlilar va takrorlash
                  tarixini o‘chiradi. Hisobingiz saqlanadi. “Hisobni o‘chirish” barcha ma’lumotlarni butunlay o‘chiradi.
                </p>
                <div className="row row-wrap">
                  <button type="button" className="btn" onClick={clearData} disabled={Boolean(working)}>
                    {working === 'data' ? <Loader2 size={15} className="spin" /> : <Trash2 size={15} />} O‘quv ma’lumotlarini o‘chirish
                  </button>
                  <button type="button" className="btn btn-primary" onClick={deleteAccount} disabled={Boolean(working)}>
                    {working === 'account' ? <Loader2 size={15} className="spin" /> : <Trash2 size={15} />} Hisobni o‘chirish
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
