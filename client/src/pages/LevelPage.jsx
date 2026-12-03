/** Bitta daraja sahifasi: muqova, umumiy natija va darslar ro‘yxati. */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Gamepad2, GraduationCap, Repeat2 } from 'lucide-react';
import { api } from '../api';
import ProgressRing from '../components/ProgressRing';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { t } from '../i18n';
import { formatNumber, useImage } from '../lib/utils';

export default function LevelPage() {
  const { slug } = useParams();
  const [level, setLevel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const image = useImage(level?.image_query);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/levels/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setLevel(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  const lessons = Array.isArray(level?.lessons) ? level.lessons : [];
  const wordCount = Number(level?.word_count || 0);
  const learned = Number(level?.learned_count || 0);
  const percent = wordCount ? Math.round((learned / wordCount) * 100) : 0;
  const initial = String(level?.title || 'W').trim().charAt(0).toUpperCase() || 'W';

  return (
    <>
      <SEOHead
        title={level?.title || t('nav.levels')}
        description={level?.description || 'Worthub darajasi: darslar, so‘zlar va o‘rganish natijasi.'}
      />

      <section className="section-sm">
        <div className="container">
          <nav className="small muted row" style={{ gap: 8 }} aria-label="Yo‘l">
            <Link to="/darajalar">{t('nav.levels')}</Link>
            <span aria-hidden="true">/</span>
            <span className="bold">{level?.title || t('states.loading')}</span>
          </nav>

          {error ? (
            <div style={{ marginTop: 24 }}>
              <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />
            </div>
          ) : loading ? (
            <div className="card" style={{ marginTop: 24 }} aria-hidden="true">
              <div className="detail-hero">
                <div className="stack">
                  <Skeleton height={18} width={140} />
                  <Skeleton height={48} width="60%" />
                  <Skeleton height={16} count={3} />
                </div>
                <Skeleton height={330} />
              </div>
            </div>
          ) : !level ? (
            <div style={{ marginTop: 24 }}>
              <EmptyState title="Daraja topilmadi" text="Bunday daraja mavjud emas. Boshqa bosqichni tanlang." icon={GraduationCap} action={<Link className="btn btn-primary" to="/darajalar">Darajalarga qaytish</Link>} />
            </div>
          ) : (
            <>
              <div className="card" style={{ marginTop: 24 }}>
                <div className="detail-hero" style={{ gap: 30 }}>
                  <div className="stack">
                    <div>
                      <span className="upper" style={{ color: 'var(--coral)' }}>{t('common.level')}</span>
                      <h1 style={{ margin: '8px 0' }}>{level.title}</h1>
                      <p className="muted" style={{ marginBottom: 16 }}>{level.description}</p>
                    </div>
                    <div className="row row-wrap">
                      <span className="pill">{formatNumber(level.lesson_count)} {t('common.lessons')}</span>
                      <span className="pill">{formatNumber(wordCount)} {t('common.words')}</span>
                      <span className="pill"><CheckCircle2 size={13} /> {formatNumber(learned)} {t('common.learned')}</span>
                    </div>
                    <div className="stack" style={{ gap: 8, maxWidth: 420 }}>
                      <div className="row small muted spread">
                        <span>O‘zlashtirish darajasi</span>
                        <span className="bold">{percent}%</span>
                      </div>
                      <div className="progress-track" role="img" aria-label={`${percent}% ${t('common.learned')}`}>
                        <div className="progress-fill" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                    <div className="row row-wrap">
                      <Link className="btn btn-primary" to="/lugat">
                        <BookOpen size={17} /> Lug‘atni ko‘rish
                      </Link>
                      <Link className="btn btn-ghost" to={`/oyinlar?level=${encodeURIComponent(level.slug)}`}>
                        <Gamepad2 size={17} /> O‘yin o‘ynash
                      </Link>
                    </div>
                  </div>
                  <div className="stack">
                    {image?.url ? (
                      <img className="detail-image" src={image.url} alt={`${level.title} darajasi`} />
                    ) : (
                      <div className="detail-image-fallback" aria-hidden="true">{initial}</div>
                    )}
                    <div className="spread">
                      <ProgressRing value={percent} size={82} color="var(--teal)" />
                      <span className="small muted">{formatNumber(learned)} / {formatNumber(wordCount)} so‘z bilinadi</span>
                    </div>
                    {image?.url && (
                      <p className="attribution">
                        <a href={image.photographerUrl || 'https://unsplash.com'} target="_blank" rel="noreferrer">
                          {image.attribution || `${image.photographer} / Unsplash`}
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="section-head">
                <div>
                  <h2 style={{ marginBottom: 4 }}>Darslar</h2>
                  <p>Bosqichma-bosqich o‘rganish uchun darslarni tartib bilan o‘ting.</p>
                </div>
              </div>

              {lessons.length ? (
                <div className="grid grid-2">
                  {lessons.map((lesson) => {
                    const lessonWords = Number(lesson.word_count || 0);
                    const lessonLearned = Number(lesson.learned_count || 0);
                    const lessonPercent = lessonWords ? Math.round((lessonLearned / lessonWords) * 100) : 0;
                    return (
                      <article className="card lesson-card" key={lesson.id}>
                        <div className="spread">
                          <span className="lesson-number">{String(lesson.number ?? lesson.id).padStart(2, '0')}</span>
                          {lessonWords ? (
                            <span className="pill"><CheckCircle2 size={13} /> {lessonPercent}% {t('common.learned')}</span>
                          ) : (
                            <span className="pill">{t('states.comingSoon')}</span>
                          )}
                        </div>
                        <div>
                          <h3 style={{ marginBottom: 4 }}>{lesson.title || `${lesson.number}-dars`}</h3>
                          <div className="lesson-meta">
                            <span>{formatNumber(lessonWords)} {t('common.words')}</span>
                            <span>{formatNumber(lessonLearned)} {t('common.learned')}</span>
                          </div>
                        </div>
                        <div className="progress-track" role="img" aria-label={`${lessonPercent}% ${t('common.learned')}`}>
                          <div className="progress-fill" style={{ width: `${lessonPercent}%` }} />
                        </div>
                        <div className="row row-wrap">
                          <Link className="btn btn-sm btn-primary" to={`/dars/${lesson.id}`}>
                            <ArrowRight size={14} /> Darsni ochish
                          </Link>
                          <Link className="btn btn-sm" to={`/lugat?level=${encodeURIComponent(level.slug)}&lesson=${lesson.id}`}>
                            <BookOpen size={14} /> Lug‘at
                          </Link>
                          <Link className="btn btn-sm btn-ghost" to={`/oyinlar?level=${encodeURIComponent(level.slug)}&lesson=${lesson.id}`}>
                            <Gamepad2 size={14} /> O‘yin
                          </Link>
                          <Link className="btn btn-sm btn-ghost" to={`/takrorlash?lesson=${lesson.id}`}>
                            <Repeat2 size={14} /> Takrorlash
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title={t('states.comingSoon')}
                  text={t('states.comingSoonText')}
                  icon={GraduationCap}
                  action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish <ArrowRight size={16} /></Link>}
                />
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
