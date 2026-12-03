import { useState } from 'react';
import { Instagram, Mail, Phone, Send, Youtube } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

const SUBJECTS = [
  { value: 'Savol', label: 'Umumiy savol' },
  { value: 'Texnik yordam', label: 'Texnik yordam' },
  { value: 'Hamkorlik', label: 'Hamkorlik taklifi' },
  { value: 'Boshqa', label: 'Boshqa' },
];

/** Contact form that stores the message through /api/contact. */
export default function Contact() {
  const { settings, notify } = useApp();
  const [form, setForm] = useState({ name: '', email: '', subject: 'Savol', message: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function change(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Ism, email va xabar maydonlarini to‘ldiring.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('To‘g‘ri email manzilini kiriting.');
      return;
    }
    setBusy(true);
    try {
      const result = await api.post('/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      });
      notify(result?.message || 'Xabaringiz yuborildi. Tez orada javob beramiz.');
      setForm({ name: '', email: '', subject: 'Savol', message: '' });
    } catch (err) {
      setError(err.message || t('states.error'));
      notify(err.message || t('states.error'), 'error');
    } finally {
      setBusy(false);
    }
  }

  const email = settings?.contact_email || 'assalom@worthub.uz';
  const socials = settings?.socials || {};

  return (
    <>
      <SEOHead title={t('nav.contact')} description="Worthub jamoasi bilan bog‘laning: savol, taklif yoki texnik yordam." />
      <section className="section">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>Aloqa</span>
          <h1>Bizga yozing</h1>
          <p className="muted" style={{ maxWidth: '58ch' }}>
            Savolingiz, taklifingiz yoki muammoingiz bormi? Xabar qoldiring — biz uni diqqat bilan o‘qib, javob beramiz.
          </p>

          <div className="grid grid-2" style={{ marginTop: 32, alignItems: 'start' }}>
            <form className="card stack" onSubmit={submit} noValidate>
              <h2 style={{ fontSize: '1.5rem' }}>Xabar yuborish</h2>
              {error && (
                <div role="alert" style={{ color: 'var(--die)', fontWeight: 700, fontSize: '.9rem' }}>{error}</div>
              )}
              <div className="field">
                <label htmlFor="contact-name">{t('auth.name')}</label>
                <input id="contact-name" type="text" value={form.name} onChange={change('name')} placeholder="Ismingiz" autoComplete="name" required />
              </div>
              <div className="field">
                <label htmlFor="contact-email">{t('auth.email')}</label>
                <input id="contact-email" type="email" value={form.email} onChange={change('email')} placeholder="pochta@manzil.uz" autoComplete="email" required />
              </div>
              <div className="field">
                <label htmlFor="contact-subject">Mavzu</label>
                <select id="contact-subject" value={form.subject} onChange={change('subject')}>
                  {SUBJECTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="contact-message">Xabar</label>
                <textarea id="contact-message" rows="6" value={form.message} onChange={change('message')} placeholder="Xabaringizni yozing…" required />
              </div>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                <Send size={17} /> {busy ? 'Yuborilmoqda…' : 'Xabarni yuborish'}
              </button>
              <p className="small muted" style={{ marginBottom: 0 }}>
                Xabaringiz faqat ushbu sahifadagi ma’lumotlar bilan birga yuboriladi.
              </p>
            </form>

            <div className="stack">
              <div className="card">
                <h3>Bog‘lanish ma’lumotlari</h3>
                <div className="stack" style={{ gap: 12 }}>
                  <div className="row"><Mail size={18} /> <a href={`mailto:${email}`} style={{ fontWeight: 700 }}>{email}</a></div>
                  {settings?.contact_phone && (
                    <div className="row"><Phone size={18} /> <a href={`tel:${settings.contact_phone}`} style={{ fontWeight: 700 }}>{settings.contact_phone}</a></div>
                  )}
                </div>
                <p className="small muted" style={{ marginTop: 16, marginBottom: 0 }}>
                  Ish kunlari javob vaqti odatda 1–2 kun. Hafta oxirida javob biroz kechikishi mumkin.
                </p>
              </div>
              <div className="card">
                <h3>Ijtimoiy tarmoqlar</h3>
                <div className="row row-wrap">
                  {socials.telegram && <a className="btn btn-sm" href={socials.telegram} target="_blank" rel="noopener noreferrer"><Send size={16} /> Telegram</a>}
                  {socials.instagram && <a className="btn btn-sm" href={socials.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> Instagram</a>}
                  {socials.youtube && <a className="btn btn-sm" href={socials.youtube} target="_blank" rel="noopener noreferrer"><Youtube size={16} /> YouTube</a>}
                  {!socials.telegram && !socials.instagram && !socials.youtube && (
                    <p className="muted small" style={{ marginBottom: 0 }}>Ijtimoiy sahifalarimiz tez orada e’lon qilinadi.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
