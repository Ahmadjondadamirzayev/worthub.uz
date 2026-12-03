import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, Home, Play, RotateCcw, Trophy, Volume2, VolumeX, XCircle,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Loader } from '../components/States';
import NotFound from '../pages/NotFound';
import { useApp } from '../context/AppContext';
import { GAMES } from '../games';
import { api } from '../api';
import { t } from '../i18n';
import { confetti, formatNumber } from '../lib/utils';

export default function GamePage() {
  const { game: key } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { auth, saveScore, refreshAuth } = useApp();
  const entry = GAMES.find((item) => item.key === key);

  const level = params.get('level') || 'a1-1';
  const lesson = params.get('lesson') || '';
  const difficult = params.get('difficult') === '1';
  const lessonId = lesson ? Number(lesson) || null : null;
  const sourceLabel = key === 'daily'
    ? t('games.dailyChallenge')
    : difficult
      ? 'Mening qiyin so‘zlarim'
      : lesson
        ? `Dars ${lesson}`
        : `Daraja ${level}`;

  const query = useMemo(() => {
    if (difficult) return 'difficult=1';
    const search = new URLSearchParams({ level });
    if (lesson) search.set('lesson_id', lesson);
    return search.toString();
  }, [difficult, level, lesson]);

  const [words, setWords] = useState(null);
  const [day, setDay] = useState('');
  const [error, setError] = useState('');
  const [sound, setSound] = useState(true);
  const [result, setResult] = useState(null);
  const [xpAwarded, setXpAwarded] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [run, setRun] = useState(0);
  const [reloadToken, setReloadToken] = useState(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (!entry) navigate('/oyinlar', { replace: true });
  }, [entry, navigate]);

  useEffect(() => {
    if (!entry) return undefined;
    let active = true;
    setWords(null);
    setError('');
    setResult(null);
    setXpAwarded(null);
    setSaveStatus('idle');
    finishedRef.current = false;
    const path = key === 'daily' ? '/games/daily-challenge' : `/words/for-game?${query}`;
    api.get(path)
      .then((data) => {
        if (!active) return;
        if (key === 'daily') {
          setWords(Array.isArray(data?.words) ? data.words : []);
          setDay(data?.day || '');
        } else {
          setWords(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => { if (active) setError(err?.message || t('states.error')); });
    return () => { active = false; };
  }, [entry, key, query, reloadToken]);

  const handleFinish = useCallback(async (payload) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setResult({
      score: Math.max(0, Math.min(1000, Math.round(Number(payload?.score) || 0))),
      correct: Math.max(0, Math.round(Number(payload?.correct) || 0)),
      total: Math.max(1, Math.round(Number(payload?.total) || 1)),
    });
    setXpAwarded(null);
    if ((payload?.score || 0) >= 800) confetti(34);

    if (!auth?.user) {
      setSaveStatus('guest');
      return;
    }

    setSaveStatus('saving');
    const saved = await saveScore(key, payload?.score || 0, lessonId);
    if (saved) {
      setXpAwarded(Math.max(0, Math.round(Number(saved.xp) || 0)));
      setSaveStatus('saved');
      refreshAuth();
    } else {
      setSaveStatus('error');
    }
  }, [auth?.user, key, lessonId, refreshAuth, saveScore]);

  const replay = () => {
    finishedRef.current = false;
    setResult(null);
    setXpAwarded(null);
    setSaveStatus('idle');
    setRun((value) => value + 1);
  };

  if (!entry) {
    return (
      <div className="container section">
        <NotFound />
      </div>
    );
  }

  const GameComponent = entry.component;
  const xpLabel = !auth?.user
    ? 'XP faqat hisobda'
    : saveStatus === 'error'
      ? 'XP saqlanmadi'
      : xpAwarded === null
        ? 'XP hisoblanmoqda…'
        : `${formatNumber(xpAwarded)} XP`;

  return (
    <div className="container section-sm page-enter">
      <SEOHead title={`${entry.title} — ${t('nav.games')}`} description={entry.desc} />

      <div className="game-shell">
        <div className="game-topbar">
          <div className="row">
            <Link to="/oyinlar" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /> O‘yinlar</Link>
            <span className="pill" style={{ borderColor: 'var(--ink)' }}>
              <Play size={12} fill="currentColor" /> {entry.title}
            </span>
            <span className="small muted">{sourceLabel}{day ? ` · ${day}` : ''}</span>
          </div>
          <button
            className={`btn btn-sm${sound ? ' btn-teal' : ' btn-ghost'}`}
            onClick={() => setSound((value) => !value)}
            aria-pressed={sound}
            aria-label={sound ? 'Tovushni o‘chirish' : 'Tovushni yoqish'}
          >
            {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
            Tovush: {sound ? 'yoqilgan' : 'o‘chirilgan'}
          </button>
        </div>

        {error ? (
          <div className="game-stage">
            <ErrorState message={error} onRetry={() => setReloadToken((value) => value + 1)} />
          </div>
        ) : words === null ? (
          <div className="game-stage"><Loader label="So‘zlar yuklanmoqda…" full /></div>
        ) : words.length === 0 ? (
          <div className="game-stage">
            <EmptyState
              title="So‘zlar topilmadi"
              text={difficult ? 'Qiyin so‘zlar yig‘ilishi uchun avval bir nechta o‘yin o‘ynang.' : 'Bu manbada hali so‘zlar yo‘q. Boshqa manbani tanlang.'}
              icon={XCircle}
              action={<Link to="/oyinlar" className="btn btn-primary">O‘yinlarga qaytish</Link>}
            />
          </div>
        ) : result ? (
          <div className="game-stage">
            <div className="score-screen">
              <Trophy size={38} style={{ color: 'var(--yellow)' }} aria-hidden="true" />
              <span className="upper" style={{ color: 'var(--teal)' }}>O‘yin tugadi</span>
              <CheckCircle2 size={30} style={{ color: 'var(--das)' }} aria-hidden="true" />
              <div className="score-number mono-num">{formatNumber(result.score)}</div>
              <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                <span className="stat-chip"><Trophy size={15} /> {xpLabel}</span>
                <span className="stat-chip"><CheckCircle2 size={15} /> {result.correct} / {result.total} to‘g‘ri</span>
                <span className="stat-chip">{Math.round((result.correct / result.total) * 100)}% natija</span>
              </div>
              {saveStatus === 'error' && (
                <span className="small" style={{ color: 'var(--coral)', fontWeight: 700 }}>
                  Natija serverga saqlanmadi. Qayta o‘ynab ko‘ring.
                </span>
              )}
              <h2 style={{ margin: 0 }}>{result.score >= 800 ? 'Ajoyib natija!' : result.score >= 500 ? 'Yaxshi ishladingiz!' : 'Yana bir urinish qiling'}</h2>
              <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn btn-primary btn-lg" onClick={replay}><RotateCcw size={17} /> Qayta o‘ynash</button>
                <Link to="/oyinlar" className="btn btn-ghost btn-lg"><Home size={17} /> O‘yinlarga qaytish</Link>
              </div>
              {!auth?.user && (
                <div className="card" style={{ padding: '14px 20px', maxWidth: 520 }}>
                  <p className="small" style={{ margin: 0 }}>
                    Natijangizni saqlash va reytingga kirish uchun tizimga kiring.
                  </p>
                  <Link to="/kirish" className="btn btn-sm btn-dark" style={{ marginTop: 10 }}>Kirish</Link>
                </div>
              )}
            </div>
          </div>
        ) : (
          <Suspense fallback={<Loader label="O‘yin yuklanmoqda…" full />}>
            <GameComponent
              key={`${key}-${run}`}
              words={words}
              onFinish={handleFinish}
              sound={sound}
              lessonId={lessonId}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
