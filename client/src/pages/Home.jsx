/** Bosh sahifa: qidiruv, darajalar, kun so‘zi, o‘yinlar va ilova targ‘iboti. */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, Download, Flame, Gamepad2,
  Grid2X2, Headphones, Heart, Languages, Layers, Repeat2, Search,
  Smartphone, Sparkles, Target, Type, Volume2, Zap,
} from 'lucide-react';
import { api } from '../api';
import ProgressRing from '../components/ProgressRing';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { articleClass, formatNumber, haptic, speak, useImage } from '../lib/utils';

const games = [
  { slug: 'flashcards', title: 'Kartochkalar', text: 'So‘zni ko‘rib, uning ma’nosini esga oling.', icon: Layers },
  { slug: 'quiz', title: 'Tarjima sinovi', text: 'To‘g‘ri tarjimani tezda tanlang.', icon: Languages },
  { slug: 'article', title: 'Der, die, das', text: 'Artikllarni ishonchli va tez tanib oling.', icon: Type },
  { slug: 'listening', title: 'Tinglab top', text: 'Eshitgan so‘zingizni tanib, talaffuzni mustahkamlang.', icon: Headphones },
  { slug: 'memory', title: 'Juftlikni top', text: 'Juftlarni topib, so‘zlarni yodda tuting.', icon: Grid2X2 },
  { slug: 'daily', title: 'Kunlik chaqiriq', text: 'Har kuni qisqa sinov bilan bilimingizni sinalang.', icon: Target },
];

const benefits = [
  { icon: BookOpen, title: 'Tanlangan so‘zlar', text: 'Eng kerakli so‘zlar aniq tarjima, artikl va misollar bilan berilgan.' },
  { icon: Gamepad2, title: 'O‘ynab o‘rganish', text: 'Qiziqarli o‘yinlar so‘zlarning esingizda qolishiga yordam beradi.' },
  { icon: Repeat2, title: 'Aqlli takrorlash', text: 'So‘z unutilishidan oldin uni yana esga oladigan vaqtni topamiz.' },
  { icon: Smartphone, title: 'Doimo yoningizda', text: 'Ilova yordamida yo‘lda ham, uyda ham mashq qilishingiz mumkin.' },
];

/** Daraja kartochkasi — bosh sahifa va darajalar sahifasida bir xil ko‘rinishda. */
export function LevelCard({ level }) {
  const image = useImage(level.image_query);
  const percent = level.word_count ? Math.round((Number(level.learned_count || 0) / Number(level.word_count)) * 100) : 0;
  const isEmpty = !level.word_count || !level.lesson_count;

  return (
    <Link to={`/darajalar/${level.slug}`} className="card card-hover level-card">
      <div className="level-cover">
        {image?.url ? (
          <img src={image.url} alt="" loading="lazy" />
        ) : (
          <div className="level-cover-fallback">{level.title}</div>
        )}
        {isEmpty && <span className="level-badge">{t('states.comingSoon')}</span>}
      </div>
      <div className="level-body stack" style={{ gap: 14 }}>
        <div className="spread" style={{ alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ marginBottom: 4 }}>{level.title}</h3>
            <p className="muted small" style={{ margin: 0 }}>{level.description}</p>
          </div>
          <ProgressRing value={percent} size={60} color="var(--teal)" />
        </div>
        <div className="row small muted" style={{ gap: 16 }}>
          <span>{formatNumber(level.lesson_count)} {t('common.lessons')}</span>
          <span>{formatNumber(level.word_count)} {t('common.words')}</span>
          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ArrowRight size={14} /> {t('actions.view')}
          </span>
        </div>
        <div className="progress-track" role="img" aria-label={`${percent}% ${t('common.learned')}`}>
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </Link>
  );
}

function DailyWord({ word }) {
  const image = useImage(word.kind === 'noun' ? word.image_query : null, { track: true });
  const initial = String(word.lemma || word.german || 'W').trim().charAt(0).toUpperCase() || 'W';

  return (
    <div className="card">
      <div className="detail-hero" style={{ gap: 28 }}>
        <div className="stack">
          <span className="upper" style={{ color: 'var(--coral)' }}>{t('home.wordOfDay')}</span>
          <div className="row row-wrap" style={{ gap: 12 }}>
            {word.article && <span className={articleClass(word.article)}>{word.article}</span>}
            <strong style={{ fontFamily: 'Unbounded', fontSize: 'clamp(1.6rem, 3vw, 2.4rem)' }}>
              {word.lemma || word.german}
            </strong>
          </div>
          {word.plural_ending && <span className="plural">Plural: {word.plural_ending}</span>}
          <p className="detail-word" style={{ fontSize: 'clamp(1.2rem, 2.2vw, 1.7rem)', margin: 0 }}>{word.uzbek}</p>
          {word.example_de && (
            <p className="muted small" style={{ margin: 0 }}>
              «{word.example_de}»{word.example_uz ? ` — ${word.example_uz}` : ''}
            </p>
          )}
          <div className="row row-wrap" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => { speak(word.german); haptic(); }}
            >
              <Volume2 size={17} /> {t('actions.listen')}
            </button>
            <Link className="btn btn-ghost" to={`/soz/${word.id}`}>
              {t('actions.view')} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <div>
          {image?.url ? (
            <>
              <img className="detail-image" src={image.url} alt={word.lemma || word.german} loading="lazy" />
              <p className="attribution">
                <a href={image.photographerUrl || 'https://unsplash.com'} target="_blank" rel="noreferrer">
                  {image.attribution || `${image.photographer} / Unsplash`}
                </a>
              </p>
            </>
          ) : (
            <div className="detail-image-fallback" aria-hidden="true">{initial}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function LevelSkeleton() {
  return (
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
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { auth, installEvent, installApp } = useApp();
  const [query, setQuery] = useState('');
  const [levels, setLevels] = useState([]);
  const [levelsLoading, setLevelsLoading] = useState(true);
  const [levelsError, setLevelsError] = useState('');
  const [daily, setDaily] = useState(null);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [dailyError, setDailyError] = useState('');
  const [dailyReload, setDailyReload] = useState(0);
  const [reload, setReload] = useState(0);
  const heroImage = useImage('german language study desk');

  useEffect(() => {
    let active = true;
    setLevelsLoading(true);
    setLevelsError('');
    api.get('/levels')
      .then((data) => { if (active) setLevels(Array.isArray(data) ? data : []); })
      .catch((error) => { if (active) setLevelsError(error.message || t('states.error')); })
      .finally(() => { if (active) setLevelsLoading(false); });
    return () => { active = false; };
  }, [reload]);

  useEffect(() => {
    let active = true;
    setDailyLoading(true);
    setDailyError('');
    api.get('/words/daily')
      .then((data) => { if (active) setDaily(data || null); })
      .catch((error) => { if (active) setDailyError(error.message || t('states.error')); })
      .finally(() => { if (active) setDailyLoading(false); });
    return () => { active = false; };
  }, [dailyReload]);

  const onSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/lugat?search=${encodeURIComponent(term)}` : '/lugat');
  };

  const stats = auth?.stats || {};

  return (
    <>
      <SEOHead
        title="Nemis tilini o‘yinlar bilan o‘rganing"
        description="Worthub: 385 ta tanlangan so‘z, o‘nlab o‘yin va aqlli takrorlash. Nemis tilini har kuni 15 daqiqada o‘zlashtiring."
      />

      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="pill" style={{ color: 'var(--coral)', borderColor: 'var(--coral)' }}>
              <Sparkles size={14} /> {t('home.badge')}
            </span>
            <h1 style={{ marginTop: 16 }}>
              {t('home.title1')} <span>{t('home.title2')}</span> {t('home.title3')}
            </h1>
            <p className="hero-lead">{t('home.subtitle')}</p>

            <form className="hero-search" onSubmit={onSearch} role="search">
              <Search size={20} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('home.searchPlaceholder')}
                aria-label={t('actions.search')}
              />
              <button className="btn btn-primary" type="submit">
                {t('actions.search')} <ArrowRight size={16} />
              </button>
            </form>

            <div className="hero-tags">
              <Link className="tag-chip" to="/lugat?search=Tisch">Tisch — stol</Link>
              <Link className="tag-chip" to="/lugat?search=gehen">gehen — borish</Link>
              <Link className="tag-chip" to="/lugat?search=Haus">Haus — uy</Link>
              <Link className="tag-chip" to="/lugat?search=Arbeit">Arbeit — ish</Link>
            </div>

            <div className="row row-wrap" style={{ marginTop: 28 }}>
              <Link className="btn btn-primary btn-lg" to="/darajalar">
                {t('actions.start')} <ArrowRight size={18} />
              </Link>
              <Link className="btn btn-ghost btn-lg" to="/ilova">
                <Download size={18} /> Ilovani yuklab olish
              </Link>
            </div>
          </div>

          <div className="hero-art">
            {heroImage?.url ? (
              <>
                <img
                  className="hero-photo"
                  src={heroImage.url}
                  alt="Nemis tilini o‘rganish uchun tayyorlangan ish stoli"
                />
                <p className="attribution" style={{ textAlign: 'right' }}>
                  <a href={heroImage.photographerUrl || 'https://unsplash.com'} target="_blank" rel="noreferrer">
                    {heroImage.attribution || `${heroImage.photographer} / Unsplash`}
                  </a>
                </p>
              </>
            ) : (
              <div
                className="hero-photo"
                aria-hidden="true"
                style={{ background: 'linear-gradient(145deg, var(--teal), var(--yellow) 55%, var(--coral))', display: 'grid', placeItems: 'center' }}
              >
                <BookOpen size={104} strokeWidth={1.2} style={{ color: 'var(--paper-2)' }} />
              </div>
            )}
            <span className="hero-sticker">Har kuni 15 daqiqa</span>
            <span className="hero-sticker teal">385 ta so‘z</span>
          </div>
        </div>
      </section>

      <section className="section" id="darajalar">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="upper" style={{ color: 'var(--teal)' }}>O‘rganish bosqichlari</span>
              <h2 style={{ marginTop: 8 }}>{t('home.levelsTitle')}</h2>
              <p>{t('home.levelsSubtitle')}</p>
            </div>
            <Link className="btn btn-ghost" to="/darajalar">
              Barcha darajalar <ArrowRight size={16} />
            </Link>
          </div>

          {levelsError ? (
            <ErrorState message={levelsError} onRetry={() => setReload((value) => value + 1)} />
          ) : levelsLoading ? (
            <LevelSkeleton />
          ) : levels.length ? (
            <div className="grid grid-4">
              {levels.slice(0, 4).map((level) => <LevelCard key={level.id} level={level} />)}
            </div>
          ) : (
            <EmptyState
              title="Darajalar tez orada"
              text="Darslar tayyorlanmoqda. Yangiliklarni kuzatib turing."
              icon={Layers}
              action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish</Link>}
            />
          )}
        </div>
      </section>

      <section className="section-sm" style={{ background: 'color-mix(in srgb, var(--teal) 6%, transparent)', borderTop: '2px solid var(--line)', borderBottom: '2px solid var(--line)' }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Har kuni yangi so‘z</span>
              <h2 style={{ marginTop: 8 }}>{t('home.wordOfDay')}</h2>
              <p>Bir so‘zni bugun o‘rganing, ertaga esingizda bo‘ladi.</p>
            </div>
          </div>

          {dailyError ? (
            <ErrorState message={dailyError} onRetry={() => setDailyReload((value) => value + 1)} />
          ) : dailyLoading ? (
            <div className="card"><div className="detail-hero">
              <div className="stack"><Skeleton height={16} width={120} /><Skeleton height={38} width="65%" /><Skeleton height={18} count={2} /><Skeleton height={46} width={220} /></div>
              <Skeleton height={340} />
            </div></div>
          ) : daily ? (
            <DailyWord word={daily} />
          ) : (
            <EmptyState title="Bugunlik so‘z yo‘q" text="Kun so‘zi tayyorlanmoqda. Ertaga yana qaytib keling." icon={BookOpen} />
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="upper" style={{ color: 'var(--teal)' }}>Qiziqarli mashg‘ulotlar</span>
              <h2 style={{ marginTop: 8 }}>{t('home.gamesTitle')}</h2>
              <p>{t('home.gamesSubtitle')}</p>
            </div>
            <Link className="btn btn-ghost" to="/oyinlar">
              Barcha o‘yinlar <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-3">
            {games.map(({ slug, title, text, icon: Icon }, index) => (
              <Link key={slug} to={`/oyinlar/${slug}`} className="card card-hover game-card">
                <span className="game-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="card-icon"><Icon size={25} /></span>
                <div>
                  <h3 style={{ marginBottom: 6 }}>{title}</h3>
                  <p className="muted small" style={{ margin: 0 }}>{text}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          {auth?.user ? (
            <div className="card spread row-wrap">
              <div className="row">
                <span className="card-icon" style={{ marginBottom: 0, background: 'var(--yellow)' }}><Flame size={24} /></span>
                <div>
                  <div className="upper muted">Sizning natijangiz</div>
                  <h3 style={{ margin: 0 }}>Har kuni bir qadam oldinga</h3>
                  <p className="muted small" style={{ margin: 0 }}>Seriya, XP va o‘rganilgan so‘zlar profilda saqlanadi.</p>
                </div>
              </div>
              <div className="row row-wrap">
                <span className="stat-chip"><Flame size={15} /> {formatNumber(stats.streak_days)} kunlik seriya</span>
                <span className="stat-chip"><Zap size={15} /> {formatNumber(stats.xp)} XP</span>
                <span className="stat-chip"><CheckCircle2 size={15} /> {formatNumber(stats.words_learned)} so‘z</span>
                <Link className="btn btn-primary" to="/profil">Profilga o‘tish <ArrowRight size={16} /></Link>
              </div>
            </div>
          ) : (
            <div className="card spread row-wrap">
              <div className="row">
                <span className="card-icon" style={{ marginBottom: 0 }}><Heart size={24} /></span>
                <div>
                  <h3 style={{ margin: 0 }}>Natijalaringizni saqlang</h3>
                  <p className="muted small" style={{ margin: 0 }}>Hisob yarating: seriya, XP va sevimli so‘zlar doimo yoningizda bo‘ladi.</p>
                </div>
              </div>
              <div className="row row-wrap">
                <Link className="btn btn-primary" to="/kirish">{t('states.signInAction')} <ArrowRight size={16} /></Link>
                <Link className="btn btn-ghost" to="/royxatdan-otish">Ro‘yxatdan o‘tish</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>Afzalliklarimiz</span>
              <h2 style={{ marginTop: 8 }}>{t('home.whyTitle')}</h2>
              <p>{t('home.whySubtitle')}</p>
            </div>
          </div>
          <div className="grid grid-4">
            {benefits.map(({ icon: Icon, title, text }) => (
              <article className="card" key={title}>
                <span className="card-icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p className="muted small" style={{ margin: 0 }}>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div
            className="card cta-panel"
            style={{ padding: 'clamp(24px, 4vw, 48px)' }}
          >
            <div className="detail-hero" style={{ gap: 24 }}>
              <div className="stack">
                <span className="upper">Worthub ilovasi</span>
                <h2 style={{ margin: 0 }}>{t('home.ctaTitle')}</h2>
                <p style={{ margin: 0 }}>{t('home.ctaText')}</p>
                <div className="row row-wrap" style={{ marginTop: 8 }}>
                  <Link className="btn btn-primary" to="/ilova">
                    <Download size={17} /> Ilovani yuklab olish
                  </Link>
                  {installEvent && (
                    <button type="button" className="btn" onClick={() => installApp()}>
                      <Smartphone size={17} /> {t('actions.install')}
                    </button>
                  )}
                </div>
              </div>
              <div style={{ display: 'grid', placeItems: 'center' }} aria-hidden="true">
                <Smartphone size={130} strokeWidth={1.1} style={{ color: 'var(--yellow)' }} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
