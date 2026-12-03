import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Gamepad2, Sparkles } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

/** Sign in with a username or email; returns the visitor to the previous page. */
export default function Login() {
  const { login } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const nextParam = new URLSearchParams(location.search).get('next');
  const fromState = location.state?.from?.pathname;
  const target = nextParam?.startsWith('/') && !nextParam.startsWith('//')
    ? nextParam
    : (fromState || '/profil');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Login yoki email va parolni kiriting.');
      return;
    }
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || t('states.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SEOHead title={t('nav.login')} description="Worthub hisobingizga kiring va so‘z o‘rganishni davom eting." />
      <div className="auth-layout">
        <div className="auth-art">
          <div>
            <span className="upper" style={{ color: 'var(--yellow)' }}>Worthub</span>
            <h2 style={{ marginTop: 18, maxWidth: '14ch' }}>Har kuni bir so‘z — har kuni bir qadam</h2>
            <p style={{ maxWidth: '44ch', opacity: .78 }}>
              Lug‘at, o‘yinlar va aqlli takrorlash yoningizda. Natijalaringiz hisobingizda saqlanadi.
            </p>
          </div>
          <div className="grid" style={{ gap: 14, maxWidth: 380 }}>
            <div className="row"><BookOpen size={20} /> 385+ nemis so‘zi va ikki tomonlama tarjima</div>
            <div className="row"><Gamepad2 size={20} /> O‘ynab o‘rganadigan 10 ta o‘yin</div>
            <div className="row"><Sparkles size={20} /> Sizga mos takrorlash jadvali</div>
          </div>
        </div>

        <div className="auth-panel">
          <form className="auth-form" onSubmit={submit} noValidate>
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Xush kelibsiz</span>
              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginTop: 8 }}>{t('auth.loginTitle')}</h1>
              <p className="muted">{t('auth.loginSubtitle')}</p>
            </div>

            {error && (
              <div className="card" role="alert" style={{ borderColor: 'var(--die)', padding: 12, color: 'var(--die)', fontWeight: 700 }}>
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="login-identifier">{t('auth.identifier')}</label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                placeholder="foydalanuvchi yoki pochta@manzil.uz"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">{t('auth.password')}</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
            </div>

            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
              {busy ? 'Kirilmoqda…' : t('auth.submitLogin')} <ArrowRight size={17} />
            </button>

            <p className="small muted center" style={{ marginBottom: 0 }}>
              {t('auth.noAccount')} <Link to="/royxatdan-otish" style={{ color: 'var(--teal)', fontWeight: 800 }}>{t('nav.register')}</Link>
            </p>
            <p className="small muted center" style={{ marginBottom: 0 }}>{t('auth.guestNote')}</p>
          </form>
        </div>
      </div>
    </>
  );
}
