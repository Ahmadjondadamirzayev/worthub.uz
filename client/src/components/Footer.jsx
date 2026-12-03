import { Link } from 'react-router-dom';
import { Github, Instagram, Send, Youtube } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

export default function Footer() {
  const { settings } = useApp();
  const socials = settings?.socials || {};
  const links = [
    { label: 'Telegram', url: socials.telegram, Icon: Send },
    { label: 'Instagram', url: socials.instagram, Icon: Instagram },
    { label: 'YouTube', url: socials.youtube, Icon: Youtube },
  ].filter((item) => item.url);
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="logo"><span className="logo-mark">W</span><span>Worth<em>ub</em></span></Link>
            <p style={{ marginTop: 16, maxWidth: '38ch', color: 'color-mix(in srgb, var(--paper) 70%, transparent)' }}>
              {settings?.footer_blurb || t('footer.about')}
            </p>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: 14 }}>O‘rganish</h3>
            <div className="stack small">
              <Link to="/darslar">{t('nav.levels')}</Link>
              <Link to="/yol-xaritasi">O‘quv yo‘li</Link>
              <Link to="/grammatika">Grammatika</Link>
              <Link to="/oqish">O‘qish</Link>
              <Link to="/tinglash">Tinglash</Link>
              <Link to="/lugat">{t('nav.dictionary')}</Link>
              <Link to="/oyinlar">{t('nav.games')}</Link>
              <Link to="/takrorlash">{t('nav.review')}</Link>
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: 14 }}>Imtihon va AI</h3>
            <div className="stack small">
              <Link to="/imtihon">Imtihon markazi</Link>
              <Link to="/ai-suhbat">AI Suhbat</Link>
              <Link to="/ai-yozish">AI Yozish</Link>
              <Link to="/sertifikatlar">Sertifikatlar</Link>
              <Link to="/sertifikat-namunasi">Sertifikat namunasi</Link>
              <Link to="/blog">Blog</Link>
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: 14 }}>Worthub</h3>
            <div className="stack small">
              <Link to="/biz-haqimizda">{t('nav.about')}</Link>
              <Link to="/ilova">{t('nav.app')}</Link>
              <Link to="/aloga">{t('nav.contact')}</Link>
              <Link to="/maxfiylik">{t('nav.privacy')}</Link>
              <Link to="/shartlar">{t('nav.terms')}</Link>
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: 14 }}>Aloqa</h3>
            <div className="stack small">
              <a href={`mailto:${settings?.contact_email || 'assalom@worthub.uz'}`}>{settings?.contact_email || 'assalom@worthub.uz'}</a>
              {settings?.contact_phone && <a href={`tel:${settings.contact_phone}`}>{settings.contact_phone}</a>}
              {links.map(({ label, url, Icon }) => (
                <a key={label} href={url} target="_blank" rel="noreferrer" className="row"><Icon size={15} /> {label}</a>
              ))}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Worthub. {t('footer.rights')}</span>
          <span className="row"><Github size={14} /> worthub.uz</span>
        </div>
      </div>
    </footer>
  );
}
