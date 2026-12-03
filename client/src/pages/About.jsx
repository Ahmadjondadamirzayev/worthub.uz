import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, Brain, Download, Gamepad2, Globe2, Heart, Layers3, Sparkles, Target,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

const FEATURES = [
  { icon: BookOpen, title: 'Ikki tomonlama lug‘at', text: 'Nemis so‘zini o‘zbekchaga, o‘zbek so‘zini nemischaga qidirings. Umlaut va apostroflar xalaqit bermaydi.' },
  { icon: Layers3, title: 'Daraja va darslar', text: 'So‘zlar A1 dan boshlab bosqichma-bosqich tartiblanadi. Har bir darsda misol jumlalar va artikllar bor.' },
  { icon: Brain, title: 'Aqlli takrorlash', text: 'Leitner usuli asosida qiyin so‘zlar tez-tez, yaxshi biladiganlari kamdan-kam chiqadi. Vaqtingizga tasir qilmaydi.' },
  { icon: Gamepad2, title: 'O‘ynab o‘rganish', text: 'Moslik, artikl, tarjima, xotira va yana besh xil o‘yin bilan zerikishni unuting.' },
  { icon: Heart, title: 'Shaxsiy natijalar', text: 'Sevimli so‘zlar, XP, kunlik seriya va yutuqlar hisobingizda saqlanadi.' },
  { icon: Globe2, title: 'Har joyda ishlaydi', text: 'Telefon, planshet yoki kompyuter — progressiv veb-ilova barcha qurilmalarda bir xil ishlaydi.' },
];

/** Marketing page describing Worthub's mission and product. */
export default function About() {
  const { settings } = useApp();

  return (
    <>
      <SEOHead
        title={t('nav.about')}
        description="Worthub — nemis va o‘zbek tillari o‘rtasidagi ko‘prik. 385+ so‘z, darajalar, o‘yinlar va aqlli takrorlash."
      />
      <section className="section">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>Biz haqimizda</span>
          <h1>Til o‘rganishni oddiy odatga aylantiramiz</h1>
          <p className="hero-lead" style={{ maxWidth: '62ch' }}>
            {settings?.about_text || 'Worthub nemis tilini o‘zbekcha tushunadigan odamlar uchun yaratilgan. Biz yodlashni emas, tushunishni va har kuni kichik qadam tashlashni maqsad qilganmiz.'}
          </p>
          <div className="row row-wrap" style={{ marginTop: 26 }}>
            <Link className="btn btn-primary btn-lg" to="/lugat">Lug‘atdan boshlash <ArrowRight size={17} /></Link>
            <Link className="btn btn-ghost btn-lg" to="/ilova">Ilovani o‘rnatish <Download size={17} /></Link>
          </div>
          <div className="grid grid-3" style={{ marginTop: 44 }}>
            <div className="stat-card"><strong>385+</strong><span className="muted">tanlangan nemis so‘zi</span></div>
            <div className="stat-card"><strong>10</strong><span className="muted">qiziqarli o‘yin</span></div>
            <div className="stat-card"><strong>15 daqiqa</strong><span className="muted">kunlik mashg‘ulot</span></div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: 'start' }}>
            <div className="card">
              <span className="card-icon"><Target size={24} /></span>
              <h2>Bizning vazifamiz</h2>
              <p>
                Nemis tilini o‘rganish ko‘pincha qalin darsliklar, murakkab grammatika va uzoq yodlash bilan bog‘liq.
                Worthub buning aksini isbotlaydi: so‘zlar kichik bo‘laklarga bo‘linadi, misollar bilan mustahkamlanadi
                va sizga mos vaqtda qayta chiqadi.
              </p>
              <p className="muted" style={{ marginBottom: 0 }}>
                Biz har bir o‘rganuvchiga o‘z tezligida harakat qilish imkonini beramiz — natija esa o‘yin, seriya va XP
                ko‘rinishida ko‘z oldida namoyon bo‘ladi.
              </p>
            </div>
            <div className="card">
              <span className="card-icon"><Sparkles size={24} /></span>
              <h2>Qanday ishlaydi?</h2>
              <p>
                Avval darajangizni tanlaysiz, so‘ng darslardagi so‘zlarni lug‘atda ko‘rib chiqasiz. Har bir so‘zda
                artikl, talaffuz, ko‘plik shakli va ikki tildagi misol bor. Keyin o‘yinlar bilan mustahkamlaysiz.
              </p>
              <p style={{ marginBottom: 0 }}>
                Ertasi kuni aqlli takrorlash tizimi esingizda qolmagan so‘zlarni yana chiqaradi. Shu tarzda lug‘at
                asta-sekin sizning faol so‘z boyligingizga aylanadi.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Imkoniyatlar</span>
              <h2>Worthub sizga nima beradi?</h2>
            </div>
            <p>Bir platforma ichida lug‘at, mashq, o‘yin va shaxsiy natijalar.</p>
          </div>
          <div className="grid grid-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article className="card card-hover" key={title}>
                <span className="card-icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p className="muted small" style={{ marginBottom: 0 }}>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="card center" style={{ padding: 'clamp(28px, 5vw, 56px)' }}>
            <span className="card-icon" style={{ margin: '0 auto 16px', background: 'var(--yellow)' }}><Gamepad2 size={26} /></span>
            <h2>Bugundan boshlang</h2>
            <p className="muted" style={{ maxWidth: '58ch', marginInline: 'auto' }}>
              Hisob yaratish shart emas — lug‘at va o‘yinlar mehmon sifatida ham ochiq. Natijalarni saqlash uchun
              esa bepul hisob yetarli.
            </p>
            <div className="row row-wrap" style={{ justifyContent: 'center' }}>
              <Link className="btn btn-primary btn-lg" to="/royxatdan-otish">Bepul hisob yaratish <ArrowRight size={17} /></Link>
              <Link className="btn btn-ghost btn-lg" to="/aloga">Aloqa sahifasiga o‘tish</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
