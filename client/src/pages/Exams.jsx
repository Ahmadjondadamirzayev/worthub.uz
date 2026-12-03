/** Imtihon markazi: Goethe, telc, TestDaF tuzilishi va original namuna testlar. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, ExternalLink, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';

export default function Exams() {
  const [families, setFamilies] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.get('/exams'), api.get('/tests')])
      .then(([familyRows, testRows]) => {
        if (!active) return;
        setFamilies(Array.isArray(familyRows) ? familyRows : []);
        setTests(Array.isArray(testRows) ? testRows : []);
      })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  return (
    <>
      <SEOHead title="Imtihonga tayyorlanish: Goethe, telc, TestDaF" description="Imtihon tuzilishi, bepul rasmiy namunalar va Worthubning original testlari. Rasmiy imtihon markazi emas." />
      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow"><Award size={15} /> Imtihon</span>
              <h1>Imtihonga tayyorlanish</h1>
              <p>Goethe, telc va TestDaF formatlarini o‘rganing, original namuna testlarni mashq qiling.</p>
            </div>
          </div>

          <div className="warn-box" style={{ marginBottom: 24 }}>
            <strong className="row" style={{ gap: 8 }}><ShieldAlert size={18} /> Muhim</strong>
            <p style={{ margin: '6px 0 0' }}>Worthub mustaqil ta’lim platformasi. Goethe-Institut, telc yoki TestDaF bilan bog‘liq emas. Barcha testlar Worthub tomonidan tuzilgan original mashqlar; rasmiy imtihon savollari emas.</p>
          </div>

          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-3">{[0, 1, 2].map((item) => <Skeleton key={item} height={210} />)}</div>
          ) : !families.length ? <EmptyState title="Imtihonlar topilmadi" text="Hozircha imtihon ma’lumotlari yo‘q." icon={Award} /> : (
            <div className="grid grid-3">
              {families.map((family) => (
                <article key={family.slug} className="card family-card">
                  <span className="pill">{family.test_count} test</span>
                  <h3>{family.name}</h3>
                  <p className="muted">{family.description}</p>
                  <div className="row small muted" style={{ gap: 6, flexWrap: 'wrap' }}>
                    {(family.levels || []).map((level) => <span key={level} className="pill">{level}</span>)}
                  </div>
                  <div className="row row-wrap" style={{ marginTop: 12 }}>
                    <Link className="btn btn-primary btn-sm" to={`/imtihon/${family.slug}`}>Testlar <ArrowRight size={14} /></Link>
                    {family.website ? <a className="btn btn-ghost btn-sm" href={family.website} target="_blank" rel="noopener noreferrer">Rasmiy sayt <ExternalLink size={13} /></a> : null}
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="section-head" style={{ marginTop: 40 }}>
            <div><h2>Barcha namuna testlar</h2><p>Daraja testlari va imtihon mashqlari. Har biri original.</p></div>
          </div>
          <div className="grid grid-3">
            {tests.map((test) => (
              <Link key={test.slug} className="card test-card" to={`/imtihon/test/${test.slug}`}>
                <span className={`pill${test.kind === 'level' ? ' pill-teal' : ''}`}>{test.kind === 'level' ? 'Daraja testi' : test.family_name || 'Mashq'}</span>
                <h3>{test.title}</h3>
                <p className="muted">{test.level_title} · {test.duration_minutes} daqiqa · {test.question_count} savol</p>
                <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>Boshlash <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
