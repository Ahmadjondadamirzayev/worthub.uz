/** Private Worthub control panel. Loaded only from the secret admin route. */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../context/AppContext';
import Toasts from '../components/Toasts';
import AdminLayout from './AdminLayout';
import Login from './Login';
import Dashboard from './Dashboard';
import WordsAdmin from './WordsAdmin';
import PdfImport from './PdfImport';
import StructureAdmin from './StructureAdmin';
import UsersAdmin from './UsersAdmin';
import EventsAdmin from './EventsAdmin';
import SettingsAdmin from './SettingsAdmin';
import ChangePassword from './ChangePassword';
import TestsAdmin from './TestsAdmin';
import GrammarAdmin from './GrammarAdmin';
import ContentAdmin from './ContentAdmin';
import ReviewAdmin from './ReviewAdmin';
import CertificatesAdmin from './CertificatesAdmin';
import AiUsageAdmin from './AiUsageAdmin';
import SeoAdmin from './SeoAdmin';
import './admin.css';

const SECTIONS = [
  'dashboard', 'words', 'import', 'structure', 'grammar', 'content', 'tests', 'review',
  'certificates', 'ai', 'seo', 'users', 'events', 'settings', 'password',
];

function sectionFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  return SECTIONS.includes(raw) ? raw : 'dashboard';
}

export default function AdminApp() {
  const { notify } = useApp();
  const [session, setSession] = useState(null);
  const [section, setSection] = useState(sectionFromHash);

  useEffect(() => {
    const sync = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    meta.dataset.admin = '1';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    api.get('/admin/me', { signal: controller.signal })
      .then((admin) => { if (active) setSession(admin || false); })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        if (error.status !== 401) notify(error.message, 'error');
        setSession(false);
      });
    return () => { active = false; controller.abort(); };
  }, [notify]);

  const navigate = useCallback((next) => {
    if (!SECTIONS.includes(next)) return;
    setSection(next);
    try { window.history.replaceState(null, '', `#${next}`); } catch { /* hash is optional */ }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/admin/logout', {});
      notify('Siz tizimdan chiqdingiz');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setSession(false);
    }
  }, [notify]);

  let body;
  if (session === null) {
    body = (
      <div className="admin-loading">
        <div className="empty-state">
          <div className="big">W</div>
          <p>Boshqaruv paneli yuklanmoqda…</p>
        </div>
      </div>
    );
  } else if (session === false) {
    body = <Login onSuccess={setSession} />;
  } else {
    let content = null;
    if (section === 'words') content = <WordsAdmin />;
    else if (section === 'import') content = <PdfImport />;
    else if (section === 'structure') content = <StructureAdmin />;
    else if (section === 'grammar') content = <GrammarAdmin />;
    else if (section === 'content') content = <ContentAdmin />;
    else if (section === 'tests') content = <TestsAdmin />;
    else if (section === 'review') content = <ReviewAdmin />;
    else if (section === 'certificates') content = <CertificatesAdmin />;
    else if (section === 'ai') content = <AiUsageAdmin />;
    else if (section === 'seo') content = <SeoAdmin />;
    else if (section === 'users') content = <UsersAdmin session={session} />;
    else if (section === 'events') content = <EventsAdmin />;
    else if (section === 'settings') content = <SettingsAdmin />;
    else if (section === 'password') content = <ChangePassword />;
    else content = <Dashboard onSection={navigate} />;

    body = (
      <AdminLayout session={session} section={section} onSection={navigate} onLogout={logout}>
        {content}
      </AdminLayout>
    );
  }

  return (
    <>
      <Toasts />
      {body}
    </>
  );
}
