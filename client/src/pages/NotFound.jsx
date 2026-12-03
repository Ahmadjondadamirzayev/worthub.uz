import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Home } from 'lucide-react';
import SEOHead from '../components/SEOHead';

/** Friendly 404 page with quick ways back into the app. */
export default function NotFound() {
  return (
    <>
      <SEOHead title="Sahifa topilmadi" description="Worthubda izlagan sahifangiz topilmadi. Bosh sahifa yoki lug‘atga qayting." />
      <section className="section">
        <div className="container center" style={{ maxWidth: 760 }}>
          <div className="card" style={{ padding: 'clamp(28px, 6vw, 64px)', position: 'relative', overflow: 'hidden' }}>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute', width: 320, height: 320, border: '2px dashed var(--line)',
                borderRadius: '50%', right: -140, top: -150, pointerEvents: 'none',
              }}
            />
            <span className="card-icon float" style={{ margin: '0 auto 18px', background: 'var(--yellow)' }}>
              <Compass size={26} />
            </span>
            <div
              aria-hidden="true"
              style={{
                fontFamily: "'Unbounded', sans-serif", fontWeight: 900,
                fontSize: 'clamp(6rem, 20vw, 13rem)', lineHeight: .9,
                letterSpacing: '-.08em', color: 'var(--coral)', textShadow: '5px 5px 0 var(--ink)',
              }}
            >
              404
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', marginTop: 24 }}>Bu sahifa yo‘qolib qolganga o‘xshaydi</h1>
            <p className="muted" style={{ maxWidth: '48ch', margin: '0 auto 26px' }}>
              Manzil noto‘g‘ri yozilgan yoki sahifa ko‘chirilgan bo‘lishi mumkin. Xavotir olmang — bosh sahifadan yoki
              lug‘atdan o‘rganishni davom ettiring.
            </p>
            <div className="row row-wrap" style={{ justifyContent: 'center' }}>
              <Link className="btn btn-primary btn-lg" to="/">
                <Home size={18} /> Bosh sahifa
              </Link>
              <Link className="btn btn-ghost btn-lg" to="/lugat">
                <BookOpen size={18} /> Lug‘at <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
