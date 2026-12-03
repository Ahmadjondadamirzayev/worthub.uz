import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Gamepad2, Sparkles } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

function strengthOf(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/i.test(password) && /\d/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

function strengthLabel(score) {
  if (score <= 1) return t('auth.weak');
  if (score >= 4) return t('auth.strong');
  return t('auth.medium');
}

/** Create a free account with live password-strength feedback. */
export default function Register() {
  const { register } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const nextParam = new URLSearchParams(location.search).get('next');
  const target = nextParam?.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/profil';
  const score = strengthOf(form.password);

  function change(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.name.trim() || !form.username.trim() || !form.email.trim()) {
      setError('Ism, foydalanuvchi nomi va emailni to‘ldiring.');
      return;
    }
    if (form.username.trim().length < 3) {
      setError('Foydalanuvchi nomi kamida 3 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('To‘g‘ri email manzilini kiriting.');
      return;
    }
    if (form.password.length < 8) {
      setError('Parol kamida 8 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Parollar mos kelmadi.');
      return;
    }
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || t('states.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SEOHead title={t('nav.register')} description="Worthubda bepul hisob yarating va o‘rganish natijalaringizni saqlang." />
      <div className="auth-layout">
        <div className="auth-art">
          <div>
            <span className="upper" style={{ color: 'var(--yellow)' }}>Bepul hisob</span>
            <h2 style={{ marginTop: 18, maxWidth: '15ch' }}>Bilimingiz siz bilan qolsin</h2>
            <p style={{ maxWidth: '44ch', opacity: .78 }}>
              Hisob yaratib, o‘rganilgan so‘zlar, yutuqlar va kunlik seriyangizni hech qayerda yo‘qotmayasiz.
            </p>
          </div>
          <div className="grid" style={{ gap: 14, maxWidth: 380 }}>
            <div className="row"><BookOpen size={20} /> Sevimli so‘zlar saqlanadi</div>
            <div className="row"><Gamepad2 size={20} /> O‘yin natijalari saqlanadi</div>
            <div className="row"><Sparkles size={20} /> Kunlik maqsad va XP</div>
          </div>
        </div>

        <div className="auth-panel">
          <form className="auth-form" onSubmit={submit} noValidate>
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Boshlaymiz</span>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginTop: 8 }}>{t('auth.registerTitle')}</h1>
              <p className="muted">{t('auth.registerSubtitle')}</p>
            </div>

            {error && (
              <div className="card" role="alert" style={{ borderColor: 'var(--die)', padding: 12, color: 'var(--die)', fontWeight: 700 }}>
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="reg-name">{t('auth.name')}</label>
              <input id="reg-name" type="text" value={form.name} onChange={change('name')} autoComplete="name" placeholder="Ismingiz" required />
            </div>
            <div className="field">
              <label htmlFor="reg-username">{t('auth.username')}</label>
              <input id="reg-username" type="text" value={form.username} onChange={change('username')} autoComplete="username" placeholder="Masalan: aziza_2026" required />
            </div>
            <div className="field">
              <label htmlFor="reg-email">{t('auth.email')}</label>
              <input id="reg-email" type="email" value={form.email} onChange={change('email')} autoComplete="email" placeholder="pochta@manzil.uz" required />
            </div>
            <div className="field">
              <label htmlFor="reg-password">{t('auth.password')}</label>
              <input id="reg-password" type="password" value={form.password} onChange={change('password')} autoComplete="new-password" placeholder="Kamida 8 ta belgi" required />
              <div className="strength-bar" aria-hidden="true">
                {[0, 1, 2, 3].map((step) => (
                  <span key={step} className={score > step ? `on${score >= 4 ? ' good' : score >= 2 ? ' mid' : ''}` : ''} />
                ))}
              </div>
              <span className="small muted">
                {t('auth.strength')}: <strong>{form.password ? strengthLabel(score) : '—'}</strong>
              </span>
            </div>
            <div className="field">
              <label htmlFor="reg-confirm">{t('auth.passwordConfirm')}</label>
              <input
                id="reg-confirm"
                type="password"
                value={form.confirm}
                onChange={change('confirm')}
                autoComplete="new-password"
                placeholder="Parolni qayta kiriting"
                aria-invalid={Boolean(form.confirm && form.password !== form.confirm)}
                required
              />
              {form.confirm && form.password !== form.confirm && (
                <span className="small" style={{ color: 'var(--die)' }}>Parollar mos kelmadi.</span>
              )}
            </div>

            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
              {busy ? 'Yaratilmoqda…' : t('auth.submitRegister')} <ArrowRight size={17} />
            </button>

            <p className="small muted center" style={{ marginBottom: 0 }}>
              {t('auth.hasAccount')} <Link to="/kirish" style={{ color: 'var(--teal)', fontWeight: 800 }}>{t('nav.login')}</Link>
            </p>
          </form>
        </div>
      </div>
    </>
  );
}
