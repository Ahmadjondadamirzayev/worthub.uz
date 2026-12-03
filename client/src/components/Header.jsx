import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award, BookOpen, ChevronDown, FileText, Gamepad2, Headphones, Heart, LayoutGrid, LogOut,
  Map, Moon, MoreHorizontal, Newspaper, Repeat2, Sparkles, Sun, User, X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { speak } from '../lib/utils';

const PRIMARY = [
  ['/darslar', 'Darslar', BookOpen],
  ['/ai-suhbat', 'AI Suhbat', Sparkles],
  ['/imtihon', 'Imtihon', Award],
  ['/sertifikatlar', 'Sertifikatlar', FileText],
];

const MORE = [
  ['/', 'Bosh sahifa', LayoutGrid],
  ['/lugat', 'Lug‘at', BookOpen],
  ['/grammatika', 'Grammatika', FileText],
  ['/oqish', 'O‘qish', BookOpen],
  ['/tinglash', 'Tinglash', Headphones],
  ['/yol-xaritasi', 'O‘quv yo‘li', Map],
  ['/oyinlar', 'O‘yinlar', Gamepad2],
  ['/takrorlash', 'Takrorlash', Repeat2],
  ['/blog', 'Blog', Newspaper],
  ['/ilova', 'Ilova', LayoutGrid],
  ['/profil', 'Profil', User],
];

function MoreSheet({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="more-sheet-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="more-sheet" role="dialog" aria-modal="true" aria-label="Ko‘proq bo‘limlar" onMouseDown={(event) => event.stopPropagation()}>
        <div className="spread">
          <strong>Ko‘proq</strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
        </div>
        <div className="more-sheet-grid">
          {MORE.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={onClose} className={({ isActive }) => `more-tile${isActive ? ' active' : ''}`}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Header() {
  const { auth, logout, theme, toggleTheme } = useApp();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const menuRef = useRef(null);
  const moreRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false);
      if (moreRef.current && !moreRef.current.contains(event.target)) setMoreOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const initials = String(auth?.user?.name || '?').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="Worthub — bosh sahifa">
          <span className="logo-mark">W</span>
          <span>Worth<em>ub</em></span>
        </Link>

        <nav className="main-nav" aria-label="Asosiy menyu">
          {PRIMARY.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={15} /> {label}
            </NavLink>
          ))}
          <div className="dropdown" ref={moreRef}>
            <button type="button" className={`nav-link${moreOpen ? ' active' : ''}`} onClick={() => setMoreOpen((value) => !value)} aria-expanded={moreOpen} aria-haspopup="menu">
              <MoreHorizontal size={16} /> Ko‘proq <ChevronDown size={13} />
            </button>
            {moreOpen && (
              <div className="dropdown-menu more-menu" role="menu">
                {MORE.filter(([to]) => to !== '/profil').map(([to, label, Icon]) => (
                  <Link key={to} to={to} role="menuitem" onClick={() => setMoreOpen(false)}><Icon size={15} /> {label}</Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="header-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘i rejimga o‘tish'}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {auth?.user ? (
            <div className="dropdown" ref={menuRef}>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu">
                <span className="avatar">{initials}</span>
                <span>{String(auth.user.name || '').split(' ')[0]}</span>
                <ChevronDown size={15} />
              </button>
              {open && (
                <div className="dropdown-menu" role="menu">
                  <Link to="/profil" role="menuitem" onClick={() => setOpen(false)}><User size={16} /> {t('nav.profile')}</Link>
                  <Link to="/sevimlilar" role="menuitem" onClick={() => setOpen(false)}><Heart size={16} /> {t('nav.favorites')}</Link>
                  <button role="menuitem" onClick={async () => { await logout(); setOpen(false); navigate('/'); }}><LogOut size={16} /> {t('nav.logout')}</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/kirish" className="btn btn-primary btn-sm"><User size={16} /><span>{t('nav.login')}</span></Link>
          )}
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Mobil menyu">
        <NavLink to="/darslar" className={({ isActive }) => isActive ? 'active' : ''}><BookOpen size={19} />Darslar</NavLink>
        <NavLink to="/ai-suhbat" className={({ isActive }) => isActive ? 'active' : ''}><Sparkles size={19} />AI Suhbat</NavLink>
        <NavLink to="/imtihon" className={({ isActive }) => isActive ? 'active' : ''}><Award size={19} />Imtihon</NavLink>
        <NavLink to="/sertifikatlar" className={({ isActive }) => isActive ? 'active' : ''}><FileText size={19} />Sertifikatlar</NavLink>
        <button type="button" className="mobile-more" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <MoreHorizontal size={19} />Ko‘proq
        </button>
      </nav>
      <MoreSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </header>
  );
}
