import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ChevronRight, Crown, Gamepad2, Play, Trophy, UserRound,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { Loader, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';
import { GAMES } from '../games';
import { t } from '../i18n';
import { api } from '../api';
import { formatNumber } from '../lib/utils';

const SOURCES = [
  { value: 'all', label: 'Barcha A1.1 so‘zlari' },
  { value: 'level', label: 'Daraja bo‘yicha' },
  { value: 'lesson', label: 'Dars bo‘yicha' },
  { value: 'difficult', label: 'Mening qiyin so‘zlarim' },
];

export default function GamesHub() {
  const navigate = useNavigate();
  const { auth, notify } = useApp();
  const [source, setSource] = useState('all');
  const [level, setLevel] = useState('a1-1');
  const [lesson, setLesson] = useState('');
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [period, setPeriod] = useState('week');
  const [board, setBoard] = useState([]);
  const [boardLoading, setBoardLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/levels')
      .then((rows) => { if (active) setLevels(Array.isArray(rows) ? rows : []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLessons([]);
    const selected = levels.find((item) => String(item.slug) === String(level) || String(item.id) === String(level));
    const levelId = selected?.id ?? level;
    if (!levelId) return () => { active = false; };
    api.get(`/lessons?level_id=${encodeURIComponent(levelId)}`)
      .then((rows) => { if (active) setLessons(Array.isArray(rows) ? rows : []); })
      .catch(() => {});
    return () => { active = false; };
  }, [level, levels]);

  useEffect(() => {
    let active = true;
    setBoardLoading(true);
    api.get(`/games/leaderboard?period=${period}`)
      .then((rows) => { if (active) setBoard(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (active) setBoard([]); })
      .finally(() => { if (active) setBoardLoading(false); });
    return () => { active = false; };
  }, [period]);

  const gameUrl = useMemo(() => (key) => {
    const params = new URLSearchParams();
    if (source === 'difficult') {
      params.set('difficult', '1');
    } else {
      params.set('level', level || 'a1-1');
      if (source === 'lesson' && lesson) params.set('lesson', lesson);
    }
    const query = params.toString();
    return `/oyinlar/${key}${query ? `?${query}` : ''}`;
  }, [source, level, lesson]);

  const sourceLabel = source === 'difficult'
    ? 'Mening qiyin so‘zlarim'
    : source === 'lesson'
      ? lessons.find((item) => String(item.id) === String(lesson))?.title || 'Tanlangan dars'
      : source === 'level'
        ? levels.find((item) => String(item.slug) === String(level) || String(item.id) === String(level))?.title || 'Tanlangan daraja'
        : 'Barcha A1.1 so‘zlari';

  const play = (key) => {
    if (source === 'difficult' && !auth?.user) {
      notify('Qiyin so‘zlar faqat tizimga kirgan foydalanuvchilar uchun', 'error');
      navigate('/kirish');
      return;
    }
    navigate(gameUrl(key));
  };

  return (
    <div className="container section page-enter">
      <SEOHead title={t('games.title')} description={t('games.subtitle')} />

      <div className="section-head">
        <div>
          <span className="upper" style={{ color: 'var(--coral)' }}>10 ta o‘yin · har kuni mashq</span>
          <h1>{t('games.title')}</h1>
          <p>{t('games.subtitle')}</p>
        </div>
        <Link to="/takrorlash" className="btn btn-ghost">
          <BookOpen size={17} /> Takrorlash sahifasi <ChevronRight size={16} />
        </Link>
      </div>

      <div className="filter-bar" style={{ marginBottom: 28 }}>
        <div className="field">
          <label htmlFor="game-source">So‘z manbasi</label>
          <select id="game-source" value={source} onChange={(event) => setSource(event.target.value)}>
            {SOURCES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
        {source !== 'difficult' && (
          <div className="field">
            <label htmlFor="game-level">Daraja</label>
            <select id="game-level" value={level} onChange={(event) => { setLevel(event.target.value); setLesson(''); }}>
              <option value="a1-1">A1.1 — boshlang‘ich</option>
              {levels.filter((item) => String(item.slug) !== 'a1-1').map((item) => (
                <option key={item.id} value={item.slug || item.id}>{item.title}</option>
              ))}
            </select>
          </div>
        )}
        {source === 'lesson' && (
          <div className="field">
            <label htmlFor="game-lesson">Dars</label>
            <select id="game-lesson" value={lesson} onChange={(event) => setLesson(event.target.value)}>
              <option value="">Darsni tanlang</option>
              {lessons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.number ? `${item.number}-dars · ` : ''}{item.title || item.level_title || `Dars ${item.id}`}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field" style={{ maxWidth: 260 }}>
          <label>Tanlangan manba</label>
          <div className="pill" style={{ alignSelf: 'start', marginTop: 4 }}>
            <Gamepad2 size={14} /> {sourceLabel}
          </div>
        </div>
      </div>

      {source === 'lesson' && !lesson && (
        <p className="small muted" style={{ marginTop: -16, marginBottom: 20 }}>
          Dars tanlanmasa, butun darajadagi so‘zlar ishlatiladi.
        </p>
      )}

      <div className="grid grid-3" style={{ marginBottom: 48 }}>
        {GAMES.map((game, index) => {
          const Icon = game.icon;
          const daily = game.key === 'daily';
          return (
            <article
              key={game.key}
              className="card card-hover game-card"
              style={daily ? {
                borderColor: 'var(--coral)',
                background: 'linear-gradient(145deg, color-mix(in srgb, var(--yellow) 22%, var(--paper-2)), var(--paper-2))',
              } : undefined}
            >
              <span className="game-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <div className="card-icon" style={{ background: `color-mix(in srgb, ${game.color} 16%, var(--paper))` }}>
                  <Icon size={26} style={{ color: game.color }} aria-hidden="true" />
                </div>
                {daily && <span className="pill" style={{ borderColor: 'var(--coral)', color: 'var(--coral)' }}><Trophy size={13} /> {t('games.dailyChallenge')}</span>}
                <h3 style={{ marginTop: 12 }}>{game.title}</h3>
                <p className="muted small" style={{ marginBottom: 0 }}>{game.desc}</p>
              </div>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 22 }}>
                <span className="tiny muted">#{String(index + 1).padStart(2, '0')}</span>
                <button className="btn btn-primary btn-sm" onClick={() => play(game.key)}>
                  <Play size={15} fill="currentColor" /> O‘ynash
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="card" style={{ maxWidth: 760 }}>
        <div className="spread" style={{ marginBottom: 18 }}>
          <div className="row">
            <span className="card-icon" style={{ marginBottom: 0, width: 44, height: 44 }}><Trophy size={22} /></span>
            <div>
              <h3 style={{ margin: 0 }}>Reyting jadvali</h3>
              <span className="small muted">Eng yaxshi o‘yinchilar</span>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {[['week', t('games.leaderboardWeekly')], ['month', t('games.leaderboardMonthly')]].map(([value, label]) => (
              <button
                key={value}
                className={`btn btn-sm${period === value ? ' btn-dark' : ' btn-ghost'}`}
                onClick={() => setPeriod(value)}
                aria-pressed={period === value}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {boardLoading ? (
          <Skeleton count={5} height={44} />
        ) : board.length === 0 ? (
          <div className="empty-state" style={{ padding: '34px 18px' }}>
            <Crown size={32} strokeWidth={1.5} />
            <div>{t('games.noScores')}</div>
          </div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {board.slice(0, 10).map((row, index) => (
              <div
                key={row.id || index}
                className="row"
                style={{
                  padding: '10px 14px', border: '1.5px solid var(--line)', borderRadius: 12,
                  background: row.id && auth?.user?.id === row.id ? 'color-mix(in srgb, var(--teal) 9%, var(--paper-2))' : 'var(--paper)',
                }}
              >
                <strong className="mono-num" style={{ width: 30, color: index < 3 ? 'var(--coral)' : 'var(--muted)' }}>{index + 1}</strong>
                <span className="avatar" style={{ width: 32, height: 32, background: index === 0 ? 'var(--yellow)' : 'var(--teal)', color: '#171a17' }}>
                  {String(row.name || row.username || '?').slice(0, 1).toUpperCase()}
                </span>
                <span className="bold" style={{ flex: 1 }}>{row.name || row.username || 'O‘yinchi'}</span>
                {row.id && auth?.user?.id === row.id && <span className="pill"><UserRound size={12} /> Siz</span>}
                <span className="small muted">{formatNumber(row.games)} o‘yin</span>
                <span className="pill" style={{ borderColor: 'var(--ink)' }}><Trophy size={13} /> {formatNumber(row.total)} XP</span>
              </div>
            ))}
          </div>
        )}
        <p className="small muted" style={{ margin: '16px 0 0' }}>
          Reyting hafta va oy bo‘yicha yangilanadi. O‘yin o‘ynab, o‘z o‘rningizni egallang.
        </p>
      </div>

      <div className="row" style={{ justifyContent: 'center', marginTop: 30 }}>
        <Link to="/lugat" className="btn btn-ghost">Avval lug‘at bilan tanishing <ArrowRight size={16} /></Link>
      </div>
    </div>
  );
}
