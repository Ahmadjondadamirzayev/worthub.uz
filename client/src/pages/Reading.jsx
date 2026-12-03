/** O‘qish mashqlari ro‘yxati. */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';

export default function Reading() {
  const [params, setParams] = useSearchParams();
  const level = params.get('level') || '';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/reading${level ? `?level=${encodeURIComponent(level)}` : ''}`)
      .then((data) => { if (active) setRows(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [level, reload]);

  return (
    <>
      <SEOHead title="O‘qish mashqlari" description="A1.1–C1.2 darajalari uchun nemischa o‘qish matnlari, lug‘at va tushunish savollari." />
      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow"><BookOpen size={15} /> O‘qish</span>
              <h1>Nemis tilida o‘qish</h1>
              <p>Darajaga mos matnlarni o‘qing, noma’lum so‘zni bosing va tushunish savollariga javob bering.</p>
            </div>
          </div>
          <div className="filter-row" style={{ marginBottom: 24 }}>
            {['', 'a1-1', 'a1-2', 'a2-1', 'a2-2', 'b1-1', 'b1-2', 'b2-1', 'b2-2', 'c1-1', 'c1-2'].map((slug) => (
              <button type="button" key={slug || 'all'} className={`chip${level === slug ? ' selected' : ''}`} onClick={() => setParams(slug ? { level: slug } : {})}>{slug ? slug.toUpperCase().replace('-', '.') : 'Barchasi'}</button>
            ))}
          </div>
          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-3">{[0, 1, 2].map((item) => <Skeleton key={item} height={170} />)}</div>
          ) : !rows.length ? <EmptyState title="Matn topilmadi" text="Bu daraja uchun hozircha o‘qish matni yo‘q." icon={BookOpen} /> : (
            <div className="grid grid-3">
              {rows.map((row) => (
                <Link key={row.slug} className="card grammar-card" to={`/oqish/${row.slug}`}>
                  <span className="pill"><Clock size={13} /> {row.minutes} daqiqa</span>
                  <h3>{row.title}</h3>
                  <p className="muted">{row.level_title || row.level_slug}</p>
                  <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>O‘qish <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
