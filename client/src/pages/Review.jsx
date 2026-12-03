import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { ErrorState, Loader } from '../components/States';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { articleClass, confetti, formatNumber, haptic, speak } from '../lib/utils';

/** Leitner-style daily review session: reveal, grade, advance. */
export default function Review() {
  const { auth, authLoading, notify, refreshAuth } = useApp();
  const [items, setItems] = useState([]);
  const [due, setDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [earned, setEarned] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!auth?.user) { setLoading(false); return undefined; }
    let active = true;
    setLoading(true);
    setError('');
    api.get('/me/review')
      .then((result) => {
        if (!active) return;
        const rows = Array.isArray(result?.items) ? result.items : [];
        setItems(rows);
        setDue(Number(result?.due ?? rows.length) || 0);
      })
      .catch((err) => { if (active) setError(err.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [auth?.user?.id, authLoading, reloadKey]);

  async function grade(known) {
    const word = items[index];
    if (!word || busy) return;
    setBusy(true);
    haptic(known ? 26 : 14);
    try {
      await api.post('/me/progress', {
        wordId: word.id,
        status: known ? 'known' : 'learning',
        correct: known,
      });
      if (known) setEarned((value) => value + 10);
      const next = index + 1;
      setIndex(next);
      setRevealed(false);
      if (next >= items.length) {
        setFinished(true);
        confetti(30);
      }
      refreshAuth();
    } catch (err) {
      notify(err.message || t('states.error'), 'error');
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setIndex(0);
    setRevealed(false);
    setFinished(false);
    setEarned(0);
    setLoading(true);
    setReloadKey((value) => value + 1);
  }

  const current = items[index];
  const progress = items.length ? Math.round((index / items.length) * 100) : 100;

  let content;
  if (authLoading) {
    content = <Loader full />;
  } else if (!auth?.user) {
    content = (
      <div className="card center" style={{ maxWidth: 620, margin: '0 auto' }}>
        <span className="card-icon" style={{ margin: '0 auto 16px' }}><Sparkles size={24} /></span>
        <h2>Takrorlashni saqlab qolish uchun kiring</h2>
        <p className="muted">Mehmon sifatida lug‘at va o‘yinlardan foydalanishingiz mumkin, ammo takrorlash natijalari faqat hisobingizda saqlanadi.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <Link className="btn btn-primary" to="/kirish" state={{ from: { pathname: '/takrorlash' } }}>
            {t('states.signInAction')} <ArrowRight size={16} />
          </Link>
          <Link className="btn btn-ghost" to="/lugat">Lug‘atga o‘tish</Link>
        </div>
      </div>
    );
  } else if (error) {
    content = <ErrorState message={error} onRetry={restart} />;
  } else if (loading) {
    content = <Loader full />;
  } else if (!items.length || finished) {
    content = (
      <div className="card center" style={{ maxWidth: 640, margin: '0 auto' }}>
        <span className="card-icon" style={{ margin: '0 auto 16px', background: 'var(--yellow)' }}><Check size={26} /></span>
        <h2>{t('review.done')}</h2>
        <p className="muted">{t('review.doneText')}</p>
        {earned > 0 && (
          <p className="bold" style={{ color: 'var(--teal)' }}>
            <Sparkles size={16} style={{ verticalAlign: '-2px' }} /> Bugun {earned} XP topladingiz!
          </p>
        )}
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <button className="btn btn-primary" type="button" onClick={restart} disabled={!items.length}>
            <RotateCcw size={16} /> Qayta takrorlash
          </button>
          <Link className="btn btn-ghost" to="/lugat">Lug‘atga qaytish</Link>
        </div>
      </div>
    );
  } else {
    content = (
      <div className="stack" style={{ gap: 20 }}>
        <div className="spread">
          <span className="stat-chip">{index + 1} / {items.length} so‘z</span>
          <span className="stat-chip"><Sparkles size={16} /> +{earned} XP</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="Takrorlash jarayoni"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="game-stage">
          <div className="row" style={{ justifyContent: 'center' }}>
            {current.article && <span className={articleClass(current.article)}>{current.article}</span>}
            <span className="pill">Quti {current.box || 1}</span>
            {Number(current.wrong_count) > 0 && (
              <span className="pill" style={{ color: 'var(--die)' }}>Xatolar: {current.wrong_count}</span>
            )}
          </div>
          <div className="question-word">{current.lemma || current.german}</div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="icon-btn"
              aria-label={`${current.german} talaffuzi`}
              onClick={() => { speak(current.german); haptic(); }}
            >
              <Volume2 size={18} />
            </button>
          </div>

          {revealed ? (
            <div className="stack" style={{ gap: 12 }}>
              <p className="word-uz" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{current.uzbek}</p>
              {current.example_de && (
                <p className="muted" style={{ fontStyle: 'italic' }}>{current.example_de}</p>
              )}
              {current.example_uz && <p className="small muted">{current.example_uz}</p>}
              <div className="row row-wrap" style={{ justifyContent: 'center', marginTop: 10 }}>
                <button className="btn btn-ghost" type="button" onClick={() => grade(false)} disabled={busy}>
                  <RotateCcw size={16} /> {t('review.again')}
                </button>
                <button className="btn btn-teal" type="button" onClick={() => grade(true)} disabled={busy}>
                  <Check size={17} /> {t('review.known')}
                </button>
              </div>
            </div>
          ) : (
            <button className="btn btn-primary" type="button" onClick={() => { setRevealed(true); haptic(); }}>
              Javobni ko‘rish
            </button>
          )}
        </div>
        <p className="small muted center">
          «Bilaman» deb belgilangan har bir so‘z uchun +10 XP olasiz. «Yana» tanlangan so‘z ertaga qayta chiqadi.
        </p>
      </div>
    );
  }

  return (
    <>
      <SEOHead title={t('review.title')} description="Worthub aqlli takrorlash tizimi bilan unutishdan oldin so‘zlarni esga oling." />
      <section className="section">
        <div className="container game-shell">
          <span className="upper" style={{ color: 'var(--coral)' }}>{t('review.subtitle')}</span>
          <h1>Bugun {formatNumber(due)} ta so‘z takrorlash kerak</h1>
          <p className="muted" style={{ maxWidth: '58ch' }}>
            Har bir so‘zni eslab, javobini oching va qanchalik yaxshi bilishingizni belgilang.
          </p>
          <div style={{ marginTop: 26 }}>{content}</div>
        </div>
      </section>
    </>
  );
}
