/** Darajalar ro‘yxati: A1.1 dan A2.2 gacha bo‘lgan o‘rganish bosqichlari. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';
import { LevelCard } from './Home';

export default function Levels() {
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get('/levels')
      .then((data) => { if (active) setLevels(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  return (
    <>
      <SEOHead
        title={t('nav.levels')}
        description="Worthub darajalari: boshlang‘ichdan o‘rta darajagacha nemis tilini bosqichma-bosqich o‘rganing."
      />

      <section className="section-sm">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>O‘rganish yo‘li</span>
          <h1 style={{ marginTop: 10 }}>{t('nav.levels')}</h1>
          <p className="muted" style={{ maxWidth: '60ch' }}>
            Har bir daraja o‘z darslari va so‘zlariga ega. O‘zingizga mos bosqichni tanlab, bugun boshlang.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          {error ? (
            <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />
          ) : loading ? (
            <div className="grid grid-4" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="card level-card">
                  <Skeleton height={150} />
                  <div className="level-body stack">
                    <Skeleton height={22} width="70%" />
                    <Skeleton height={14} count={2} />
                    <Skeleton height={10} />
                  </div>
                </div>
              ))}
            </div>
          ) : levels.length ? (
            <div className="grid grid-4">
              {levels.map((level) => <LevelCard key={level.id} level={level} />)}
            </div>
          ) : (
            <EmptyState
              title="Darajalar tez orada"
              text="Darslar hali tayyorlanmoqda. Yangi darajalar paydo bo‘lishi bilan bu yerda ko‘rsatamiz."
              icon={Layers}
              action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish</Link>}
            />
          )}
        </div>
      </section>
    </>
  );
}
