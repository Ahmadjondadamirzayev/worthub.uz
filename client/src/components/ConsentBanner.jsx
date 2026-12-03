/** Rozilikka asoslangan analitika banneri. Kuzatuv faqat “Roziman”dan keyin yoqiladi. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const KEY = 'worthub-analytics-consent';

export function analyticsAllowed() {
  try { return localStorage.getItem(KEY) === 'granted'; } catch { return false; }
}

export default function ConsentBanner() {
  const { settings } = useApp();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try { setOpen(!localStorage.getItem(KEY)); } catch { setOpen(false); }
  }, []);

  function decide(choice) {
    try { localStorage.setItem(KEY, choice); } catch { /* storage may be blocked */ }
    setOpen(false);
    if (choice === 'granted') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'analytics_consent_granted', analytics_enabled: Boolean(settings?.analytics_enabled) });
    }
  }

  if (!open) return null;

  return (
    <div className="consent-banner" role="dialog" aria-label="Cookie va analitika roziligi">
      <div className="container consent-inner">
        <Cookie size={22} aria-hidden="true" />
        <p>
          Biz faqat sayt ishlashi uchun zarur cookie fayllaridan foydalanamiz. Anonim analitika siz rozilik
          bildirganingizdan keyin yoqiladi. Batafsil: <Link to="/maxfiylik">maxfiylik siyosati</Link>.
        </p>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => decide('granted')}>Roziman</button>
          <button type="button" className="btn btn-sm" onClick={() => decide('denied')}>Faqat zaruriy</button>
          <button type="button" className="icon-btn" onClick={() => decide('denied')} aria-label="Yopish"><X size={16} /></button>
        </div>
      </div>
    </div>
  );
}
