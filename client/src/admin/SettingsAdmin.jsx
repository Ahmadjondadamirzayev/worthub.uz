/** Site-wide texts, SEO, contacts, socials and app store links. */
import { useEffect, useState } from 'react';
import { api } from '../api';
import { Field, PageHeader, useToast } from './AdminUI';

const SOCIALS = [
  { key: 'telegram', label: 'Telegram', placeholder: 'https://t.me/...' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/...' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/...' },
];

export default function SettingsAdmin() {
  const notify = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/admin/settings')
      .then((settings) => { if (active) setForm(settings); })
      .catch((error) => { if (active) notify(error.message, 'error'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [notify]);

  function setValue(key, value) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function setSocial(key, value) {
    setForm((current) => (current ? { ...current, socials: { ...(current.socials || {}), [key]: value } } : current));
  }

  async function save(event) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const result = await api.put('/admin/settings', form);
      setForm(result);
      notify(result?.message || 'Sozlamalar saqlandi.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return <div className="empty-state"><div className="big">…</div><p>Sozlamalar yuklanmoqda</p></div>;
  }

  return (
    <form className="stack" onSubmit={save}>
      <PageHeader
        title="Sozlamalar"
        subtitle="Sayt matnlari, SEO va aloqa ma’lumotlari."
        actions={<button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</button>}
      />

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Asosiy ma’lumotlar</h3>
        <div className="grid grid-2">
          <Field label="Sayt nomi"><input type="text" value={form.site_name || ''} onChange={(event) => setValue('site_name', event.target.value)} /></Field>
          <Field label="Logo matni"><input type="text" value={form.logo_text || ''} onChange={(event) => setValue('logo_text', event.target.value)} /></Field>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Shior (tagline)</label>
            <input type="text" value={form.tagline || ''} onChange={(event) => setValue('tagline', event.target.value)} />
          </div>
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>SEO</h3>
        <div className="stack">
          <Field label="Sahifa sarlavhasi (SEO title)">
            <input type="text" value={form.seo_title || ''} onChange={(event) => setValue('seo_title', event.target.value)} />
          </Field>
          <Field label="SEO tavsifi">
            <textarea rows={3} value={form.seo_description || ''} onChange={(event) => setValue('seo_description', event.target.value)} />
            <span className="small muted">Qidiruv tizimlarida ko‘rsatiladigan qisqa tavsif.</span>
          </Field>
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Bosh sahifa va haqimizda</h3>
        <div className="stack">
          <Field label="Asosiy sarlavha">
            <input type="text" value={form.hero_headline || ''} onChange={(event) => setValue('hero_headline', event.target.value)} />
          </Field>
          <Field label="Asosiy sarlavha ostidagi matn">
            <textarea rows={3} value={form.hero_subheadline || ''} onChange={(event) => setValue('hero_subheadline', event.target.value)} />
          </Field>
          <Field label="Biz haqimizda matni">
            <textarea rows={5} value={form.about_text || ''} onChange={(event) => setValue('about_text', event.target.value)} />
          </Field>
          <Field label="Pastki qism matni">
            <textarea rows={2} value={form.footer_blurb || ''} onChange={(event) => setValue('footer_blurb', event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Aloqa va ijtimoiy tarmoqlar</h3>
        <div className="grid grid-2">
          <Field label="Email"><input type="email" value={form.contact_email || ''} onChange={(event) => setValue('contact_email', event.target.value)} /></Field>
          <Field label="Telefon"><input type="text" value={form.contact_phone || ''} onChange={(event) => setValue('contact_phone', event.target.value)} /></Field>
          {SOCIALS.map((social) => (
            <Field key={social.key} label={social.label}>
              <input type="url" placeholder={social.placeholder} value={form.socials?.[social.key] || ''} onChange={(event) => setSocial(social.key, event.target.value)} />
            </Field>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Ilova va kunlik maqsad</h3>
        <div className="grid grid-3">
          <Field label="Kunlik maqsad (so‘z)">
            <input type="number" min="1" max="100" value={form.daily_goal ?? 15} onChange={(event) => setValue('daily_goal', event.target.value)} />
          </Field>
          <Field label="Play Store havolasi">
            <input type="url" value={form.play_store_url || ''} onChange={(event) => setValue('play_store_url', event.target.value)} />
          </Field>
          <Field label="App Store havolasi">
            <input type="url" value={form.app_store_url || ''} onChange={(event) => setValue('app_store_url', event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>AI va sertifikatlar</h3>
        <p className="small muted" style={{ margin: 0 }}>
          AI kaliti faqat serverdagi <code>ANTHROPIC_API_KEY</code> muhit o‘zgaruvchisida saqlanadi. Bu yerdagi
          cheklovlar xarajatni nazorat qiladi.
        </p>
        <label className="admin-toggle">
          <input type="checkbox" checked={Boolean(form.ai_enabled)} onChange={(event) => setValue('ai_enabled', event.target.checked)} />
          AI xizmatlari yoqilgan
        </label>
        <label className="admin-toggle">
          <input type="checkbox" checked={Boolean(form.ai_kill_switch)} onChange={(event) => setValue('ai_kill_switch', event.target.checked)} />
          Favqulodda o‘chirish (kill switch) — barcha AI so‘rovlarini to‘xtatadi
        </label>
        <label className="admin-toggle">
          <input type="checkbox" checked={Boolean(form.ai_auto_publish)} onChange={(event) => setValue('ai_auto_publish', event.target.checked)} />
          AI kontentini avtomatik chop etish (o‘chirilganda tekshiruv navbatiga tushadi)
        </label>
        <div className="grid grid-3">
          <Field label="Kunlik foydalanuvchi limiti">
            <input type="number" min="0" max="500" value={form.ai_daily_user_limit ?? 40} onChange={(event) => setValue('ai_daily_user_limit', event.target.value)} />
          </Field>
          <Field label="Kunlik byudjet (USD)">
            <input type="number" min="0" step="0.1" value={form.ai_daily_budget_usd ?? 2} onChange={(event) => setValue('ai_daily_budget_usd', event.target.value)} />
          </Field>
          <Field label="Umumiy byudjet (USD)">
            <input type="number" min="0" step="0.5" value={form.ai_global_budget_usd ?? 10} onChange={(event) => setValue('ai_global_budget_usd', event.target.value)} />
          </Field>
          <Field label="Sertifikat chegarasi (%)">
            <input type="number" min="50" max="100" value={form.certificate_threshold ?? 70} onChange={(event) => setValue('certificate_threshold', event.target.value)} />
          </Field>
          <Field label="Sertifikat imzosi">
            <input type="text" value={form.certificate_signature || ''} onChange={(event) => setValue('certificate_signature', event.target.value)} />
          </Field>
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Analitika</h3>
        <label className="admin-toggle">
          <input type="checkbox" checked={Boolean(form.analytics_enabled)} onChange={(event) => setValue('analytics_enabled', event.target.checked)} />
          Rozilik bergan foydalanuvchilar uchun anonim analitika
        </label>
        <p className="small muted" style={{ margin: 0 }}>Kuzatuv faqat cookie bannerida “Roziman” tanlangandan keyin ishga tushadi.</p>
      </section>

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Barcha o‘zgarishlarni saqlash'}</button>
      </div>
    </form>
  );
}
