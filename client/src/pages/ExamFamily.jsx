/** Bitta imtihon oilasi: tuzilish, rasmiy havolalar va namuna testlar. */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';

export default function ExamFamily() {
  const { slug } = useParams();
  const [family, setFamily] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/exams/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setFamily(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={320} /></div></section>;
  if (!family) return <section className="section-sm"><div className="container"><EmptyState title="Imtihon topilmadi" text="Bunday imtihon turi mavjud emas." /></div></section>;

  return (
    <>
      <SEOHead title={`${family.name} — tuzilish va namunalar`} description={family.description} />
      <section className="section-sm">
        <div className="container">
          <nav className="small muted row" style={{ gap: 8 }}><Link to="/imtihon">Imtihon</Link><span>/</span><span className="bold">{family.name}</span></nav>
          <div className="section-head" style={{ marginTop: 14 }}>
            <div><h1>{family.name}</h1><p>{family.description}</p></div>
            <div className="row row-wrap">
              {family.website ? <a className="btn btn-ghost" href={family.website} target="_blank" rel="noopener noreferrer">Rasmiy sayt <ExternalLink size={14} /></a> : null}
              {family.sample_url ? <a className="btn" href={family.sample_url} target="_blank" rel="noopener noreferrer">Bepul namunalar <ExternalLink size={14} /></a> : null}
            </div>
          </div>

          <div className="grid grid-2">
            <article className="card">
              <h2 style={{ marginTop: 0 }}>Imtihon bo‘limlari</h2>
              <div className="stack" style={{ gap: 10 }}>
                {(family.parts || []).map((part) => (
                  <div key={part.skill || part.title} className="spread part-row">
                    <div><strong>{part.title || part.skill}</strong><p className="small muted" style={{ margin: 0 }}>{part.description || part.instructions || ''}</p></div>
                    <span className="pill">{part.minutes || 0} daq</span>
                  </div>
                ))}
              </div>
            </article>
            <article className="card">
              <h2 style={{ marginTop: 0 }}>Darajalar</h2>
              <div className="row row-wrap">{(family.levels || []).map((level) => <span key={level} className="pill">{level}</span>)}</div>
              <div className="warn-box" style={{ marginTop: 16 }}>
                <strong className="row" style={{ gap: 8 }}><ShieldAlert size={17} /> Bog‘liqlik yo‘q</strong>
                <p className="small" style={{ margin: '6px 0 0' }}>{family.disclaimer || 'Worthub ushbu imtihon tashkiloti bilan bog‘liq emas.'}</p>
              </div>
            </article>
          </div>

          <div className="section-head" style={{ marginTop: 34 }}><div><h2>Namuna testlar</h2><p>Worthub tomonidan tuzilgan original mashqlar.</p></div></div>
          <div className="grid grid-3">
            {(family.tests || []).map((test) => (
              <Link key={test.slug} className="card test-card" to={`/imtihon/test/${test.slug}`}>
                <span className="pill">{test.level_title}</span>
                <h3>{test.title}</h3>
                <p className="muted">{test.duration_minutes} daqiqa · {test.question_count} savol · {test.part_count} bo‘lim</p>
                <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>Boshlash <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
          <Link className="btn btn-ghost" style={{ marginTop: 22 }} to="/imtihon"><ArrowLeft size={15} /> Imtihon markazi</Link>
        </div>
      </section>
    </>
  );
}
