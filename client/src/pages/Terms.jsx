import { Link } from 'react-router-dom';
import { FileText, Mail } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

const SECTIONS = [
  {
    title: '1. Shartlarning qabul qilinishi',
    paragraphs: [
      'Worthub (worthub.uz) sayti va ilovasidan foydalanish orqali siz ushbu foydalanish shartlariga rozilik bildirasiz. Agar shartlar bilan rozi bo‘lmasangiz, xizmatdan foydalanishni to‘xtatishingiz kerak.',
      'Shartlar joriy versiyasi 2026-yilga tegishli bo‘lib, zarur hollarda yangilanishi mumkin. Muhim o‘zgarishlar saytda e’lon qilinadi.',
    ],
  },
  {
    title: '2. Hisob va uning xavfsizligi',
    paragraphs: [
      'Ro‘yxatdan o‘tish bepul. Hisob yaratishda to‘g‘ri ism, foydalanuvchi nomi va email manzili ko‘rsatishingiz shart. Parolingizni boshqalar bilan ulashmang.',
      'Hisobingiz ostida amalga oshirilgan barcha harakatlar siz tomonidan qilingan deb hisoblanadi. Agar hisobingizga ruxsatsiz kirilganligini sezsangiz, darhol bizga xabar bering.',
      'Biz hisobni suiiste’mol, firibgarlik yoki xavfsizlikka tahdid aniqlanganda vaqtincha yoki butunlay bloklash huquqini saqlaymiz.',
    ],
  },
  {
    title: '3. Adolatli foydalanish',
    paragraphs: [
      'Xizmat shaxsiy, ta’limiy maqsadlar uchun mo‘ljallangan. Lug‘at, darslar va o‘yinlardan odatdagi inson tezligida foydalanishingiz kutiladi.',
      'Avtomatlashtirilgan skriptlar, botlar yoki XP, seriya va natijalarni sun’iy oshirishga qaratilgan usullardan foydalanish taqiqlanadi. Bunday harakatlar aniqlanganda natijalar bekor qilinishi va hisob cheklanishi mumkin.',
      'Server va ma’lumotlar bazasiga ortiqcha yuklama yaratadigan ommaviy so‘rovlar (masalan, tezlik cheklovini chetlab o‘tish) adolatli foydalanish qoidasini buzish hisoblanadi.',
    ],
  },
  {
    title: '4. Kontentga bo‘lgan huquq',
    paragraphs: [
      'So‘zlar, tarjimalar, misollar, darslar, dizayn va dastur kodi Worthubga tegishli. Ushbu materiallarni tijoriy maqsadda nusxalash, tarqatish yoki qayta sotish taqiqlanadi.',
      'Ba’zi rasmlar Unsplash API orqali olinadi va muallif ma’lumoti ilovada ko‘rsatiladi. Ushbu rasmlardan foydalanish Unsplash litsenziyasi shartlariga bo‘ysunadi.',
      'Siz yuborgan xabarlar va shaxsiy ma’lumotlar sizga tegishli bo‘lib qoladi; ularni qayta ishlash faqat xizmat ko‘rsatish va javob berish maqsadida amalga oshiriladi.',
    ],
  },
  {
    title: '5. Taqiqlangan harakatlar',
    paragraphs: [
      'Boshqa foydalanuvchilarga haqorat qilish, tahdid qilish, kamsitish, spam yuborish va zararli dasturlar tarqatish mumkin emas.',
      'Sayt xavfsizligini buzishga urinish, boshqa hisoblarga ruxsatsiz kirish, API va ma’lumotlar bazasiga noqonuniy aralashish qat’iyan man qilinadi.',
      'Aloqa shaklidan reklama yoki zararli havolalar yuborish ham taqiqlanadi; bunday xabarlar ko‘rib chiqilmay o‘chirilishi mumkin.',
    ],
  },
  {
    title: '6. Natijalar va XP',
    paragraphs: [
      'XP, darajalar, yutuqlar va kunlik seriya o‘rganish motivatsiyasi uchun mo‘ljallangan raqamli ko‘rsatkichlardir. Ular pul qiymatiga ega emas va almashtirilmaydi.',
      'Biz xizmatni yaxshilash maqsadida natijalar hisoblash qoidalarini o‘zgartirish huquqini saqlaymiz.',
    ],
  },
  {
    title: '7. Xizmatning mavjudligi',
    paragraphs: [
      'Ish texnik xizmat ko‘rsatish, yangilash yoki bizga bog‘liq bo‘lmagan sabablar tufayli vaqtincha to‘xtab qolishi mumkin. Ma’lumotlaringiz saqlanib qoladi.',
      'Biz xizmatning uzluksiz ishlashini kafolatlamaymiz, lekin mumkin bo‘lganicha tez tiklashga harakat qilamiz.',
    ],
  },
  {
    title: '8. Javobgarlik',
    paragraphs: [
      'Worthub ta’limiy yordam vositasi bo‘lib, rasmiy til sertifikati yoki tarjima xizmati emas. Tarjima va misollarda xatolik bo‘lishi mumkin; ular haqida bizga xabar bersangiz, tuzatamiz.',
      'Foydalanuvchi xizmatdan noto‘g‘ri foydalanishi natijasida yuzaga kelgan zarar uchun javobgarlikni o‘z zimmasiga oladi.',
    ],
  },
  {
    title: '9. Shartlarga o‘zgartirish',
    paragraphs: [
      'Yangilangan shartlar saytda e’lon qilingan kundan kuchga kiradi. Davomiy foydalanish sizning yangi shartlarga roziligingiz deb hisoblanadi.',
      'Rozi bo‘lmasangiz, hisobingizni o‘chirishni va xizmatdan foydalanishni to‘xtatishingiz mumkin.',
    ],
  },
  {
    title: '10. Aloqa',
    paragraphs: [
      'Shartlar bo‘yicha savollar, takliflar va shikoyatlar uchun aloqa sahifasidan yoki elektron pochtadan foydalaning.',
    ],
  },
];

/** Terms of service in Uzbek, including fair-use and content clauses. */
export default function Terms() {
  const { settings } = useApp();
  const email = settings?.contact_email || 'assalom@worthub.uz';

  return (
    <>
      <SEOHead title={t('nav.terms')} description="Worthub foydalanish shartlari: hisoblar, adolatli foydalanish, kontent huquqi va xavfsizlik." />
      <section className="section">
        <div className="container" style={{ maxWidth: 900 }}>
          <span className="upper" style={{ color: 'var(--coral)' }}>Huquqiy ma’lumot</span>
          <h1>Foydalanish shartlari</h1>
          <p className="muted">Joriy versiya: 2026-yil</p>
          <div className="card" style={{ marginTop: 26, marginBottom: 26 }}>
            <div className="row">
              <FileText size={26} style={{ color: 'var(--teal)' }} />
              <p style={{ marginBottom: 0 }}>
                Worthub’dan foydalanish sizning ushbu shartlarga roziligingizni anglatadi. Iltimos, ularni diqqat bilan o‘qing.
              </p>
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
              <Mail size={24} />
              <div>
                <strong>Biz bilan bog‘laning</strong>
                <p className="small muted" style={{ marginBottom: 4 }}>
                  <a href={`mailto:${email}`} style={{ fontWeight: 700 }}>{email}</a>
                </p>
                <div className="row row-wrap">
                  <Link className="small" style={{ color: 'var(--teal)', fontWeight: 800 }} to="/aloga">Aloqa sahifasi →</Link>
                  <Link className="small" style={{ color: 'var(--teal)', fontWeight: 800 }} to="/maxfiylik">Maxfiylik siyosati →</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
