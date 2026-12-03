/** Bitta dars sahifasi: so‘zlar ro‘yxati, natija va mashg‘ulot tugmalari. */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Gamepad2, GraduationCap, Repeat2 } from 'lucide-react';
import { api } from '../api';
import ProgressRing from '../components/ProgressRing';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, WordSkeleton } from '../components/States';
import WordCard from '../components/WordCard';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { formatNumber } from '../lib/utils';

export default function LessonPage() {
  const { id } = useParams();
  const { progress } = useApp();
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/lessons/${encodeURIComponent(id || '')}`)
      .then((data) => { if (active) setLesson(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, reload]);

  const words = Array.isArray(lesson?.words) ? lesson.words : [];
  const learned = words.filter((word) =>
    progress[word.id]?.status === 'known' || word.progress?.status === 'known').length;
  const percent = words.length ? Math.round((learned / words.length) * 100) : 0;
  const title = lesson?.title || `Dars ${id || ''}`.trim();

  return (
    <>
      <SEOHead
        title={title}
        description={`${title}: nemis va o‘zbek so‘zlari, misollar va talaffuz. Worthub bilan o‘rganing.`}
      />

      <section className="section-sm">
        <div className="container">
          <nav className="small muted row" style={{ gap: 8, flexWrap: 'wrap' }} aria-label="Yo‘l">
            <Link to="/darajalar">{t('nav.levels')}</Link>
            <span aria-hidden="true">/</span>
            {lesson?.level_slug ? (
              <Link to={`/darajalar/${lesson.level_slug}`}>{lesson.level_title || lesson.level_slug}</Link>
            ) : (
              <span>{t('states.loading')}</span>
            )}
            <span aria-hidden="true">/</span>
            <span className="bold">{title}</span>
          </nav>

          {error ? (
            <div style={{ marginTop: 24 }}>
              <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />
            </div>
          ) : loading ? (
            <div className="card" style={{ marginTop: 24 }} aria-hidden="true">
              <div className="spread" style={{ marginBottom: 24 }}>
                <div className="stack" style={{ flex: 1 }}>
                  <div className="skeleton" style={{ height: 44, width: '55%' }} />
                  <div className="skeleton" style={{ height: 16, width: '70%' }} />
                </div>
                <div className="skeleton" style={{ width: 92, height: 92, borderRadius: '50%' }} />
              </div>
              <WordSkeleton count={5} />
            </div>
          ) : !lesson ? (
            <div style={{ marginTop: 24 }}>
              <EmptyState title="Dars topilmadi" text="Bunday dars mavjud emas. Darajalar ro‘yxatidan boshqa darsni tanlang." icon={GraduationCap} action={<Link className="btn btn-primary" to="/darajalar">Darajalarga qaytish</Link>} />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginTop: 24 }}>
                <div className="spread row-wrap">
                  <div>
                    <span className="upper" style={{ color: 'var(--coral)' }}>
                      {lesson.level_title || t('common.level')}
                    </span>
                    <h1 style={{ margin: '8px 0' }}>
                      {lesson.number ? `${lesson.number}-dars. ` : ''}{lesson.title || title}
                    </h1>
                    <p className="muted" style={{ marginBottom: 14, maxWidth: '60ch' }}>
                      Bu darsda {formatNumber(words.length)} ta so‘z bor. Avval lug‘atni o‘qing, keyin o‘yin bilan mustahkamlang.
                    </p>
                    <div className="row row-wrap">
                      <span className="pill"><BookOpen size={13} /> {formatNumber(words.length)} {t('common.words')}</span>
                      <span className="pill"><CheckCircle2 size={13} /> {formatNumber(learned)} {t('common.learned')}</span>
                    </div>
                  </div>
                  <ProgressRing value={percent} size={96} color="var(--teal)" />
                </div>
                <div className="row row-wrap" style={{ marginTop: 22 }}>
                  <Link className="btn btn-primary" to={`/oyinlar?lesson=${lesson.id}`}>
                    <Gamepad2 size={17} /> O‘yin o‘ynash
                  </Link>
                  <Link className="btn" to={`/takrorlash?lesson=${lesson.id}`}>
                    <Repeat2 size={17} /> Takrorlash
                  </Link>
                  {lesson.level_slug && (
                    <Link className="btn btn-ghost" to={`/darajalar/${lesson.level_slug}`}>
                      Darajaga qaytish <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </div>

              <div className="section-head" style={{ marginTop: 38, marginBottom: 20 }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>Dars so‘zlari</h2>
                  <p>Har bir so‘zning tarjimasi, artikli va talaffuzi mavjud.</p>
                </div>
              </div>

              {words.length ? (
                <div className="stack">
                  {words.map((word) => <WordCard key={word.id} word={word} view="list" />)}
                </div>
              ) : (
                <EmptyState
                  title={t('states.noWords')}
                  text={t('states.comingSoonText')}
                  icon={GraduationCap}
                  action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish</Link>}
                />
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
