/** Grammatika darslari ro‘yxati, daraja bo‘yicha guruhlangan. */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, Layers } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';

export default function Grammar() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [level, setLevel] = useState('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/grammar')
      .then((data) => { if (active) setRows(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const levels = useMemo(() => [...new Map(rows.map((row) => [row.level_slug, row.level_title])).entries()], [rows]);
  const filtered = level === 'all' ? rows : rows.filter((row) => row.level_slug === level);
  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((row) => {
      const key = row.level_title || row.level_slug;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(row);
    });
    return [...map.entries()];
  }, [filtered]);

  return (
    <>
      <SEOHead title="Nemis tili grammatikasi" description="A1.1–C1.2 grammatika: o‘zbekcha tushuntirishlar, jadvallar, “Diqqat!” maslahatlari va avtomatik mashqlar." />
      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow"><BookOpenCheck size={15} /> Grammatika</span>
              <h1>Grammatika — o‘zbekcha tushuntirish bilan</h1>
              <p>Har bir mavzuda nemischa misollar, jadval, tez-tez qilinadigan xatolar va mashqlar bor.</p>
            </div>
            <Link className="btn btn-ghost" to="/darslar"><Layers size={16} /> Darslar</Link>
          </div>

          <div className="filter-row" style={{ marginBottom: 24 }}>
            <button type="button" className={`chip${level === 'all' ? ' selected' : ''}`} onClick={() => setLevel('all')}>Barchasi</button>
            {levels.map(([slug, title]) => (
              <button type="button" key={slug} className={`chip${level === slug ? ' selected' : ''}`} onClick={() => setLevel(slug)}>{title}</button>
            ))}
          </div>

          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-3">{[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} height={150} />)}</div>
          ) : !grouped.length ? (
            <EmptyState title="Grammatika topilmadi" text="Hozircha bu daraja uchun mavzu yo‘q." icon={BookOpenCheck} />
          ) : grouped.map(([levelTitle, lessons]) => (
            <div key={levelTitle} style={{ marginBottom: 34 }}>
              <div className="section-head"><div><h2>{levelTitle}</h2><p>{lessons.length} ta mavzu</p></div></div>
              <div className="grid grid-3">
                {lessons.map((lesson) => (
                  <Link key={lesson.slug} className="card grammar-card" to={`/grammatika/${lesson.slug}`}>
                    <span className="pill">{lesson.exercise_count} mashq</span>
                    <h3>{lesson.title}</h3>
                    <p className="muted">{lesson.summary}</p>
                    <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>O‘qish <ArrowRight size={14} /></span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
