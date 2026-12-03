/** Sidebar shell for the private admin area. */
import {
  ArrowLeft, BookOpen, Bot, FileUp, FileText, GraduationCap, Headphones, KeyRound,
  LayoutDashboard, Layers3, LogOut, Search, Settings as SettingsIcon, ShieldCheck,
  ScrollText, Sparkles, Users,
} from 'lucide-react';

const NAV = [
  { key: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard },
  { key: 'words', label: 'So‘zlar', icon: BookOpen },
  { key: 'import', label: 'PDF orqali qo‘shish', icon: FileUp },
  { key: 'structure', label: 'Darslar va darajalar', icon: Layers3 },
  { key: 'grammar', label: 'Grammatika', icon: FileText },
  { key: 'content', label: 'O‘qish / tinglash', icon: Headphones },
  { key: 'tests', label: 'Test Builder', icon: GraduationCap },
  { key: 'review', label: 'AI tekshiruv navbati', icon: Sparkles },
  { key: 'certificates', label: 'Sertifikatlar', icon: ShieldCheck },
  { key: 'ai', label: 'AI foydalanish', icon: Bot },
  { key: 'seo', label: 'SEO boshqaruvi', icon: Search },
  { key: 'users', label: 'Foydalanuvchilar', icon: Users },
  { key: 'events', label: 'Kirish/chiqish jurnali', icon: ScrollText },
  { key: 'settings', label: 'Sozlamalar', icon: SettingsIcon },
  { key: 'password', label: 'Parolni o‘zgartirish', icon: KeyRound },
];

export default function AdminLayout({ session, section, onSection, children, onLogout }) {
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="logo"><span className="logo-mark">W</span> Worthub</div>
        {NAV.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`admin-nav-item ${section === key ? 'active' : ''}`}
            onClick={() => onSection(key)}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
        <div className="admin-nav-spacer" />
        <a className="admin-nav-item" href="/"><ArrowLeft size={17} /> Saytga qaytish</a>
        <button type="button" className="admin-nav-item" onClick={onLogout}>
          <LogOut size={17} /> Chiqish
        </button>
      </aside>

      <main className="admin-main">
        <div className="admin-top">
          <div>
            <span className="upper">Boshqaruv paneli</span>
            <div className="bold">Assalomu alaykum, {session?.name || session?.username || 'administrator'}</div>
          </div>
          <span className="badge admin">{session?.role === 'admin' ? 'Administrator' : 'Foydalanuvchi'}</span>
        </div>
        <div className="page-enter">{children}</div>
      </main>
    </div>
  );
}
