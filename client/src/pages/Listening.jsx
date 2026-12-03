/** Tinglash mashqlari ro‘yxati. */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Headphones } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';

export default function Listening() {
  const [params, setParams] = useSearchParams();
  const level = params.get('level') || '';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/listening${level ? `?level=${encodeURIComponent(level)}` : ''}`)
      .then((data) => { if (active) setRows(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [level, reload]);

  return (
    <>
      <SEOHead title="Tinglash mashqlari" description="Nemis tilida ovozli dialoglar va monologlar: 0.75x/1x tezlik, imtihon rejimi va savollar." />
      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow"><Headphones size={15} /> Tinglash</span><h1>Nemis tilida tinglash</h1><p>Ovozli matnni tinglang, savollarga javob bering, keyin transkriptni oching.</p></div>
          </div>
          <div className="filter-row" style={{ marginBottom: 24 }}>
            {['', 'a1-1', 'a1-2', 'a2-1', 'a2-2', 'b1-1', 'b1-2', 'b2-1', 'b2-2', 'c1-1', 'c1-2'].map((slug) => (
              <button type="button" key={slug || 'all'} className={`chip${level === slug ? ' selected' : ''}`} onClick={() => setParams(slug ? { level: slug } : {})}>{slug ? slug.toUpperCase().replace('-', '.') : 'Barchasi'}</button>
            ))}
          </div>
          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-3">{[0, 1, 2].map((item) => <Skeleton key={item} height={170} />)}</div>
          ) : !rows.length ? <EmptyState title="Tinglash topilmadi" text="Bu daraja uchun hozircha tinglash mashqi yo‘q." icon={Headphones} /> : (
            <div className="grid grid-3">
              {rows.map((row) => (
                <Link key={row.slug} className="card grammar-card" to={`/tinglash/${row.slug}`}>
                  <span className="pill"><Headphones size={13} /> {row.voice || 'de-DE'}</span>
                  <h3>{row.title}</h3>
                  <p className="muted">{row.level_title || row.level_slug}</p>
                  <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>Tinglash <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
