/** AI foydalanish paneli: kunlik xarajat, limitlar va favqulodda o‘chirish. */
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Cpu, DollarSign, Gauge } from 'lucide-react';
import { api } from '../api';
import { AdminTable, PageHeader, useToast } from './AdminUI';

const money = (value) => `$${Number(value || 0).toFixed(4)}`;

export default function AiUsageAdmin() {
  const notify = useToast();
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usage, config] = await Promise.all([api.get('/admin/ai-usage'), api.get('/admin/settings')]);
      setData(usage);
      setSettings(config);
    } catch (error) { notify(error.message, 'error'); }
    finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function toggleKill() {
    if (!settings) return;
    setSaving(true);
    try {
      const next = !settings.ai_kill_switch;
      const result = await api.put('/admin/settings', { ai_kill_switch: next });
      setSettings(result);
      notify(next ? 'AI favqulodda o‘chirildi. Sayt mashq rejimida ishlaydi.' : 'AI qayta yoqildi.');
    } catch (error) { notify(error.message, 'error'); }
    finally { setSaving(false); }
  }

  if (loading || !data) {
    return <div className="empty-state"><div className="big">…</div><p>AI statistikasi yuklanmoqda</p></div>;
  }

  const today = data.today || {};
  const byDay = Array.isArray(data.byDay) ? data.byDay : [];
  const byKind = Array.isArray(data.byKind) ? data.byKind : [];
  const users = Array.isArray(data.users) ? data.users : [];
  const recent = Array.isArray(data.recent) ? data.recent : [];
  const maxCost = Math.max(0.0001, ...byDay.map((day) => Number(day.cost) || 0));

  return (
    <div className="stack">
      <PageHeader
        title="AI foydalanish"
        subtitle="Provayder kaliti faqat serverda. Limitlar va byudjet oshsa AI avtomatik o‘chadi, sayt esa ishlashda davom etadi."
        actions={<button type="button" className={`btn btn-sm ${settings?.ai_kill_switch ? 'btn-primary' : 'btn-ghost'}`} onClick={toggleKill} disabled={saving}>
          <AlertTriangle size={14} /> {settings?.ai_kill_switch ? 'AI o‘chirilgan — qayta yoqish' : 'AI favqulodda o‘chirish'}
        </button>}
      />

      {settings?.ai_kill_switch && (
        <div className="warn-box">
          <strong>AI hozir butunlay o‘chirilgan.</strong> Foydalanuvchilar “AI hozir band” xabarini ko‘radi va mashq rejimida davom etadi.
        </div>
      )}

      <div className="grid grid-4">
        {[
          { label: 'Bugungi so‘rovlar', value: today.requests || 0, Icon: Cpu },
          { label: 'Bugungi xarajat', value: money(today.cost), Icon: DollarSign },
          { label: 'Keshdan javoblar', value: today.cached || 0, Icon: Gauge },
          { label: 'Xatolar', value: today.errors || 0, Icon: AlertTriangle },
        ].map((stat) => (
          <div className="stat-card" key={stat.label}>
            <div className="spread"><span className="small muted">{stat.label}</span><stat.Icon size={18} className="muted" /></div>
            <strong className="mono-num">{stat.value}</strong>
          </div>
        ))}
      </div>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Oxirgi 14 kun xarajati</h3>
        {!byDay.length ? <p className="muted small" style={{ margin: 0 }}>Hali AI so‘rovlari yo‘q.</p> : (
          <div className="admin-chart">
            {byDay.map((day) => (
              <div className="admin-chart-col" key={day.day}>
                <div className="admin-chart-bar" style={{ height: `${Math.max(4, (Number(day.cost) / maxCost) * 100)}%` }}>
                  <span>{money(day.cost)}</span>
                </div>
                <small>{String(day.day).slice(5)}</small>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-2">
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Turlar bo‘yicha</h3>
          <AdminTable rows={byKind} rowKey={(row) => row.kind} empty="Ma’lumot yo‘q." columns={[
            { label: 'Tur', key: 'kind' },
            { label: 'So‘rov', key: 'requests' },
            { label: 'Xarajat', render: (row) => money(row.cost) },
          ]} />
        </section>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Faol foydalanuvchilar</h3>
          <AdminTable rows={users} rowKey={(row) => row.username} empty="Ma’lumot yo‘q." columns={[
            { label: 'Foydalanuvchi', key: 'username' },
            { label: 'So‘rov', key: 'requests' },
            { label: 'Xarajat', render: (row) => money(row.cost) },
          ]} />
        </section>
      </div>

      <section className="card stack">
        <h3 style={{ margin: 0 }}>Oxirgi so‘rovlar</h3>
        <AdminTable rows={recent} rowKey={(row) => `${row.created_at}-${row.kind}-${row.model}`} empty="Ma’lumot yo‘q." columns={[
          { label: 'Vaqt', render: (row) => String(row.created_at).slice(0, 16) },
          { label: 'Foydalanuvchi', render: (row) => row.username || '—' },
          { label: 'Tur', key: 'kind' },
          { label: 'Model', render: (row) => <span className="small">{row.model}</span> },
          { label: 'Token', render: (row) => `${row.tokens_in || 0} / ${row.tokens_out || 0}` },
          { label: 'Xarajat', render: (row) => money(row.cost_usd) },
          { label: 'Holat', render: (row) => row.ok ? (row.cached ? 'Kesh' : 'OK') : 'Xato' },
        ]} />
      </section>
    </div>
  );
}
