/** Admin overview: key metrics, level/word bars, registrations and weak words. */
import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, FileUp, Layers3, Users } from 'lucide-react';
import { api } from '../api';
import { formatNumber } from '../lib/utils';
import { AdminTable, PageHeader, useToast } from './AdminUI';

const STAT_ICONS = [BookOpen, Users, ArrowUpRight, Users];

export default function Dashboard({ onSection }) {
  const notify = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    api.get('/admin/dashboard')
      .then((result) => { if (active) setData(result); })
      .catch((error) => { if (active) notify(error.message, 'error'); });
    return () => { active = false; };
  }, [notify]);

  if (!data) {
    return (
      <div className="empty-state">
        <div className="big">…</div>
        <p>Statistika yuklanmoqda</p>
      </div>
    );
  }

  const registrations = Array.isArray(data.registrations) ? data.registrations : [];
  const byLevel = Array.isArray(data.wordsByLevel) ? data.wordsByLevel : [];
  const failed = Array.isArray(data.mostFailed) ? data.mostFailed : [];
  const maxRegistrations = Math.max(1, ...registrations.map((item) => Number(item.total) || 0));
  const maxLevel = Math.max(1, ...byLevel.map((item) => Number(item.total) || 0));
  const stats = [
    { label: 'Jami so‘zlar', value: data.totalWords },
    { label: 'Foydalanuvchilar', value: data.totalUsers },
    { label: 'Bugungi o‘yinlar', value: data.gamesToday },
    { label: 'Hozir onlayn', value: data.onlineNow },
  ];
  const quickLinks = [
    { key: 'words', label: 'So‘zlarni boshqarish', icon: BookOpen },
    { key: 'import', label: 'PDF orqali qo‘shish', icon: FileUp },
    { key: 'structure', label: 'Darslar va darajalar', icon: Layers3 },
    { key: 'users', label: 'Foydalanuvchilar', icon: Users },
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Boshqaruv paneli"
        subtitle="Worthub lug‘ati va foydalanuvchi faoliyati bo‘yicha qisqacha hisobot."
      />

      <div className="grid grid-4">
        {stats.map((stat, index) => {
          const Icon = STAT_ICONS[index];
          return (
            <div className="stat-card" key={stat.label}>
              <div className="spread">
                <span className="small muted">{stat.label}</span>
                <Icon size={18} className="muted" />
              </div>
              <strong className="mono-num">{formatNumber(stat.value)}</strong>
            </div>
          );
        })}
      </div>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Darajalar bo‘yicha so‘zlar</h3>
            <span className="pill">{byLevel.length} daraja</span>
          </div>
          {byLevel.length ? byLevel.map((level) => (
            <div className="stack" key={level.title} style={{ gap: 6 }}>
              <div className="spread small">
                <strong>{level.title}</strong>
                <span className="muted mono-num">{formatNumber(level.total)} so‘z</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.max(2, (Number(level.total) / maxLevel) * 100)}%` }} />
              </div>
            </div>
          )) : <p className="muted small" style={{ margin: 0 }}>Hali darajalar mavjud emas.</p>}
        </section>

        <section className="card stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Ro‘yxatdan o‘tishlar</h3>
            <span className="pill">So‘nggi 14 kun</span>
          </div>
          {registrations.length ? (
            <div className="admin-chart">
              {registrations.map((item) => (
                <div className="admin-chart-col" key={item.day} title={`${item.day}: ${item.total}`}>
                  <div className="admin-chart-bar" style={{ height: `${Math.max(6, (Number(item.total) / maxRegistrations) * 100)}%` }}>
                    <span>{item.total}</span>
                  </div>
                  <small>{String(item.day).slice(5)}</small>
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><p>Yangi ro‘yxatdan o‘tishlar yo‘q.</p></div>}
        </section>
      </div>

      <div className="grid grid-2">
        <section className="card stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Eng ko‘p xato qilingan so‘zlar</h3>
            <span className="pill">Top 8</span>
          </div>
          <AdminTable
            columns={[
              { key: 'german', label: 'Nemischa' },
              { key: 'uzbek', label: 'O‘zbekcha' },
              { key: 'wrong', label: 'Xatolar', render: (row) => <strong className="mono-num">{formatNumber(row.wrong)}</strong> },
            ]}
            rows={failed}
            empty="Hali xato statistikasi yo‘q."
          />
        </section>

        <section className="card stack">
          <h3 style={{ margin: 0 }}>Tezkor o‘tishlar</h3>
          <div className="stack" style={{ gap: 10 }}>
            {quickLinks.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" className="btn btn-ghost btn-block" onClick={() => onSection(key)} style={{ justifyContent: 'space-between' }}>
                <span className="row"><Icon size={17} /> {label}</span>
                <ArrowUpRight size={16} />
              </button>
            ))}
            <div className="spread small muted" style={{ marginTop: 6 }}>
              <span>Jami darslar</span>
              <strong className="mono-num">{formatNumber(data.totalLessons)}</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
