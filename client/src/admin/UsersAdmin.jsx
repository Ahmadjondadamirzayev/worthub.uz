/** User management: search, block, role changes, progress reset and deletion. */
import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../api';
import { formatNumber, useDebounced } from '../lib/utils';
import { AdminTable, ConfirmDialog, Field, PageHeader, Pagination, useToast } from './AdminUI';

function recentlyOnline(value) {
  if (!value) return false;
  const raw = String(value);
  const date = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() < 2 * 60 * 1000;
}

export default function UsersAdmin({ session }) {
  const notify = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => { setPage(1); }, [debouncedSearch, role]);

  const load = useCallback(async () => {
    let active = true;
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (role) params.set('role', role);
    params.set('page', String(page));
    params.set('limit', '25');
    setLoading(true);
    try {
      const result = await api.get(`/admin/users?${params.toString()}`);
      if (active) setData(result);
    } catch (error) {
      if (active) notify(error.message, 'error');
    } finally {
      if (active) setLoading(false);
    }
    return () => { active = false; };
  }, [debouncedSearch, role, page, reload, notify]);

  useEffect(() => { load(); }, [load]);

  async function patchUser(user, body, message) {
    setBusyId(user.id);
    try {
      await api.patch(`/admin/users/${user.id}`, body);
      notify(message);
      setReload((value) => value + 1);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  function askConfirm(message, action) {
    setConfirm({
      message,
      action: async () => {
        try {
          await action();
          setConfirm(null);
          setReload((value) => value + 1);
        } catch (error) {
          notify(error.message, 'error');
        }
      },
    });
  }

  const columns = [
    {
      key: 'user', label: 'Foydalanuvchi',
      render: (row) => (
        <div>
          <strong>{row.name || row.username}</strong>
          <div className="small muted">@{row.username || '—'}</div>
        </div>
      ),
    },
    { key: 'email', label: 'Email', render: (row) => <span className="small">{row.email || '—'}</span> },
    {
      key: 'role', label: 'Rol',
      render: (row) => <span className={`badge ${row.role === 'admin' ? 'admin' : ''}`}>{row.role === 'admin' ? 'Administrator' : 'Foydalanuvchi'}</span>,
    },
    {
      key: 'status', label: 'Holat',
      render: (row) => (
        <div className="row row-wrap">
          {recentlyOnline(row.last_seen) ? <span className="badge online">Onlayn</span> : <span className="badge">Oflayn</span>}
          {row.blocked ? <span className="badge admin">Bloklangan</span> : null}
        </div>
      ),
    },
    { key: 'xp', label: 'XP', render: (row) => <span className="mono-num">{formatNumber(row.xp)}</span> },
    { key: 'words_learned', label: 'O‘rgangan so‘zlar', render: (row) => <span className="mono-num">{formatNumber(row.words_learned)}</span> },
    { key: 'streak_days', label: 'Seriya', render: (row) => <span className="mono-num">{formatNumber(row.streak_days)} kun</span> },
    {
      key: 'created_at', label: 'Qo‘shilgan',
      render: (row) => <span className="small muted">{String(row.created_at || '').slice(0, 10)}</span>,
    },
    {
      key: 'actions', label: 'Harakatlar',
      render: (row) => {
        const isSelf = Number(row.id) === Number(session?.id);
        const disabled = busyId === row.id;
        const nextRole = row.role === 'admin' ? 'user' : 'admin';
        return (
          <div className="table-actions">
            <button
              type="button" className="btn btn-ghost btn-sm" disabled={disabled}
              onClick={() => patchUser(row, { blocked: !row.blocked }, row.blocked ? 'Foydalanuvchi ochildi.' : 'Foydalanuvchi bloklandi.')}
            >
              {row.blocked ? 'Ochish' : 'Bloklash'}
            </button>
            <button
              type="button" className="btn btn-ghost btn-sm" disabled={disabled || isSelf}
              onClick={() => askConfirm(
                row.role === 'admin'
                  ? `«${row.name || row.username}» administratorlikdan olib tashlansinmi?`
                  : `«${row.name || row.username}» ga administrator huquqi berilsinmi?`,
                () => api.patch(`/admin/users/${row.id}`, { role: nextRole }).then(() => notify('Rol yangilandi.')),
              )}
            >
              {row.role === 'admin' ? 'Pasaytirish' : 'Admin qilish'}
            </button>
            <button
              type="button" className="btn btn-ghost btn-sm" disabled={disabled}
              title="Natijalarni tiklash"
              onClick={() => askConfirm(
                `«${row.name || row.username}» ning o‘quv natijalari tiklanadimi? Bu amal qaytarib bo‘lmaydi.`,
                () => api.post(`/admin/users/${row.id}/reset-progress`, {}).then(() => notify('Natijalar tiklandi.')),
              )}
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button" className="btn btn-ghost btn-sm" disabled={disabled || isSelf}
              title="Foydalanuvchini o‘chirish"
              onClick={() => askConfirm(
                `«${row.name || row.username}» o‘chirilsinmi? Bu amal qaytarib bo‘lmaydi.`,
                () => api.delete(`/admin/users/${row.id}`).then(() => notify('Foydalanuvchi o‘chirildi.')),
              )}
            >
              <Trash2 size={14} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="stack">
      <PageHeader title="Foydalanuvchilar" subtitle={`Jami ${data.total || 0} ta foydalanuvchi.`} />

      <div className="filter-bar">
        <Field label="Qidiruv">
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, login yoki email" />
        </Field>
        <Field label="Rol">
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="">Barcha rollar</option>
            <option value="user">Foydalanuvchi</option>
            <option value="admin">Administrator</option>
          </select>
        </Field>
      </div>

      <AdminTable columns={columns} rows={data.items} rowKey={(row) => row.id} loading={loading} empty="Foydalanuvchilar topilmadi." />
      <Pagination page={data.page} pages={data.pages} onPage={setPage} />

      {confirm ? <ConfirmDialog message={confirm.message} onConfirm={confirm.action} onCancel={() => setConfirm(null)} /> : null}
    </div>
  );
}
