import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  BellRing, Check, Download, Laptop, MonitorSmartphone, Share2, Smartphone, WifiOff, Zap,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

const BENEFITS = [
  { icon: WifiOff, title: t('app.benefit1'), text: 'So‘zlar telefoningizda saqlanadi — internet bo‘lmasa ham lug‘at ishlaydi.' },
  { icon: Zap, title: t('app.benefit2'), text: 'Nemischa yoki o‘zbekcha so‘zni bir teginishda toping, talaffuzini eshiting.' },
  { icon: BellRing, title: t('app.benefit3'), text: 'Kunlik eslatmalar seriyangizni uzilishga yo‘l qo‘ymaydi.' },
];

/** PWA installation guide with QR code, device instructions and phone mock-ups. */
export default function AppDownload() {
  const { settings, installEvent, installApp, notify } = useApp();
  const [qr, setQr] = useState('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(window.location.origin, {
      width: 220,
      margin: 1,
      color: { dark: '#171a17', light: '#fffdf7' },
    })
      .then((url) => { if (active) setQr(url); })
      .catch(() => { if (active) setQr(''); });
    return () => { active = false; };
  }, []);

  async function handleInstall() {
    if (!installEvent) {
      notify('Brauzeringiz avtomatik o‘rnatishni taklif qilmayapti. Pastdagi ko‘rsatmalarga amal qiling.', 'error');
      return;
    }
    try {
      await installApp();
      notify('Ilova bosh ekranga qo‘shildi.');
    } catch {
      notify('O‘rnatish bekor qilindi. Ko‘rsatmalar yordamida qayta urining.', 'error');
    }
  }

  return (
    <>
      <SEOHead
        title={t('app.title')}
        description="Worthub ilovasini telefoningizga o‘rnating: offline lug‘at, tezkor qidiruv va kunlik bildirishnomalar."
      />
      <section className="section">
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Har doim yoningizda</span>
              <h1>{t('app.subtitle')}</h1>
              <p className="muted" style={{ maxWidth: '52ch' }}>
                Worthub progressiv veb-ilovasi oddiy sayt kabi ishlaydi, lekin bosh ekranda o‘z ikonkasi bilan turadi.
                Bir marta oching — keyin internetsiz ham o‘rganishni davom eting.
              </p>
              <div className="row row-wrap" style={{ marginTop: 24 }}>
                <button className="btn btn-primary btn-lg" type="button" onClick={handleInstall} disabled={!installEvent}>
                  <Download size={18} /> {t('app.install')}
                </button>
                <Link className="btn btn-ghost btn-lg" to="/lugat">Lug‘atni ochish</Link>
              </div>
              {!installEvent && (
                <p className="small muted" style={{ marginTop: 12 }}>
                  Avtomatik o‘rnatish tugmasi bu brauzerda ko‘rinmaydi — quyidagi qo‘llanma siz uchun.
                </p>
              )}
              {(settings?.play_store_url || settings?.app_store_url) && (
                <div className="row row-wrap" style={{ marginTop: 16 }}>
                  {settings?.play_store_url && (
                    <a className="btn btn-sm" href={settings.play_store_url} target="_blank" rel="noopener noreferrer">
                      <Smartphone size={16} /> Google Play’dan olish
                    </a>
                  )}
                  {settings?.app_store_url && (
                    <a className="btn btn-sm" href={settings.app_store_url} target="_blank" rel="noopener noreferrer">
                      <Laptop size={16} /> App Store’dan olish
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="grid" style={{ justifyItems: 'center', gap: 26 }}>
              <div className="card center" style={{ borderWidth: 10, borderRadius: 36, padding: 16, maxWidth: 290, width: '100%', background: 'var(--paper)' }}>
                <div style={{ height: 18, width: 90, borderRadius: 12, background: 'var(--ink)', margin: '0 auto 14px' }} />
                <div className="spread"><strong className="upper" style={{ fontSize: '.68rem' }}>Worthub</strong><span className="pill">15 / 15</span></div>
                <div className="progress-track" style={{ margin: '12px 0' }}>
                  <div className="progress-fill" style={{ width: '86%' }} />
                </div>
                <div className="word-grid-item" style={{ padding: 12, textAlign: 'left' }}>
                  <span className="kind-chip">Ot</span>
                  <div className="word-de"><span className="article article-der">der</span><strong>Tisch</strong></div>
                  <div className="word-uz">stol</div>
                </div>
                <div className="word-grid-item" style={{ padding: 12, textAlign: 'left' }}>
                  <span className="kind-chip">Fe’l</span>
                  <div className="word-de"><strong>gehen</strong></div>
                  <div className="word-uz">bormoq, yurmoq</div>
                </div>
              </div>
              <div className="card center" style={{ padding: 18 }}>
                {qr ? (
                  <img src={qr} alt="Sayt manzilining QR kodi" style={{ width: 150, height: 150, margin: '0 auto' }} />
                ) : (
                  <div className="skeleton" style={{ width: 150, height: 150, margin: '0 auto' }} />
                )}
                <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>Telefoningiz bilan skanerlang</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="grid grid-3">
            <div className="card">
              <span className="card-icon"><Share2 size={24} /></span>
              <h3>{t('app.iOS')}</h3>
              <p className="muted small">{t('app.iOSText')}</p>
              <p className="bold small" style={{ color: 'var(--teal)' }}>Ulashish → Bosh ekranga qo‘shish</p>
            </div>
            <div className="card">
              <span className="card-icon"><Smartphone size={24} /></span>
              <h3>{t('app.android')}</h3>
              <p className="muted small">{t('app.androidText')}</p>
            </div>
            <div className="card">
              <span className="card-icon"><MonitorSmartphone size={24} /></span>
              <h3>{t('app.desktop')}</h3>
              <p className="muted small">{t('app.desktopText')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <h2 className="center">Nega ilovani o‘rnatish kerak?</h2>
          <div className="grid grid-3" style={{ marginTop: 28 }}>
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div className="card" key={title}>
                <span className="card-icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p className="muted small" style={{ marginBottom: 0 }}>{text}</p>
              </div>
            ))}
          </div>
          <div className="center" style={{ marginTop: 30 }}>
            <Link className="btn btn-primary btn-lg" to="/takrorlash">
              <Check size={18} /> Bugungi takrorlashni boshlash
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
