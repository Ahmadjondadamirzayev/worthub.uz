/** Administrator password change form. */
import { useState } from 'react';
import { api } from '../api';
import { Field, PageHeader, useToast } from './AdminUI';

export default function ChangePassword() {
  const notify = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.currentPassword) { setError('Joriy parolni kiriting.'); return; }
    if (form.newPassword.length < 10) { setError('Yangi parol kamida 10 belgidan iborat bo‘lishi kerak.'); return; }
    if (!/[a-z]/.test(form.newPassword)) { setError('Yangi parolda kamida bitta kichik harf bo‘lishi kerak.'); return; }
    if (!/\d/.test(form.newPassword)) { setError('Yangi parolda kamida bitta raqam bo‘lishi kerak.'); return; }
    if (form.newPassword !== form.confirmPassword) { setError('Yangi parol va tasdiqlash mos kelmadi.'); return; }

    setBusy(true);
    try {
      const result = await api.post('/admin/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      notify(result?.message || 'Parol muvaffaqiyatli o‘zgartirildi.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (requestError) {
      const message = requestError.message || 'Parolni o‘zgartirish muvaffaqiyatsiz.';
      setError(message);
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <PageHeader title="Parolni o‘zgartirish" subtitle="Administrator akkaunti parolini yangilang." />
      <form className="card stack" style={{ maxWidth: 620 }} onSubmit={submit}>
        <Field label="Joriy parol">
          <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => change('currentPassword', event.target.value)} />
        </Field>
        <Field label="Yangi parol">
          <input type="password" autoComplete="new-password" value={form.newPassword} onChange={(event) => change('newPassword', event.target.value)} />
          <span className="small muted">Kamida 10 belgi, kichik harf va raqam.</span>
        </Field>
        <Field label="Yangi parolni tasdiqlang">
          <input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => change('confirmPassword', event.target.value)} />
        </Field>
        {error ? <div className="toast error" role="alert">{error}</div> : null}
        <div><button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Parolni saqlash'}</button></div>
      </form>
    </div>
  );
}
