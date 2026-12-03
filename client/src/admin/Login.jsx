/** Private administrator sign-in. No public link points here. */
import { useState } from 'react';
import { LockKeyhole, UserRound } from 'lucide-react';
import { api } from '../api';
import { Field } from './AdminUI';

export default function Login({ onSuccess }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Login (yoki email) va parolni kiriting.');
      return;
    }
    setBusy(true);
    try {
      const admin = await api.post('/admin/login', { identifier: identifier.trim(), password });
      onSuccess(admin);
    } catch (requestError) {
      setError(requestError.message || 'Kirish amalga oshmadi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login-card card stack">
        <div>
          <div className="logo"><span className="logo-mark">W</span> Worthub</div>
          <h2 style={{ marginTop: 18 }}>Boshqaruv paneli</h2>
          <p className="muted small" style={{ margin: 0 }}>Faqat administratorlar uchun maxfiy kirish.</p>
        </div>
        <form className="stack" onSubmit={submit}>
          <Field label="Login yoki email">
            <div className="search-box" style={{ borderRadius: 10, paddingLeft: 12 }}>
              <UserRound size={17} className="muted" />
              <input
                type="text"
                value={identifier}
                autoComplete="username"
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="Masalan: admin"
              />
            </div>
          </Field>
          <Field label="Parol">
            <div className="search-box" style={{ borderRadius: 10, paddingLeft: 12 }}>
              <LockKeyhole size={17} className="muted" />
              <input
                type="password"
                value={password}
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Parolingiz"
              />
            </div>
          </Field>
          {error ? <div className="toast error" role="alert">{error}</div> : null}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Kirilmoqda…' : 'Panelga kirish'}
          </button>
        </form>
      </div>
    </div>
  );
}
