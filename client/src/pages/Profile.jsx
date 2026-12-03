import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Award, BookOpen, Crown, Flame, Heart, Sparkles, Target, Trophy, Zap,
} from 'lucide-react';
import { api } from '../api';
import ProgressRing from '../components/ProgressRing';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Loader, Skeleton } from '../components/States';
import WordCard from '../components/WordCard';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { formatNumber } from '../lib/utils';

const BADGE_ICONS = {
  sparkles: Sparkles,
  book: BookOpen,
  award: Award,
  flame: Flame,
  crown: Crown,
  target: Target,
};

const GAME_NAMES = {
  flashcards: 'Kartochkalar',
  memory: 'Juftlikni top',
  quiz: 'Test',
  article: 'Der–Die–Das',
  scramble: 'So‘z yig‘ish',
  hangman: 'Osilgan odam',
  rain: 'So‘z yomg‘iri',
  listening: 'Tinglab top',
  typing: 'Tezkor yozuv',
  daily: 'Kunlik chaqiriq',
  // Legacy score ids kept for older rows.
  flashcard: 'Kartochkalar',
  match: 'Moslik o‘yini',
  translate: 'Tarjima',
};

/** Signed-in learner dashboard: XP, streak, goal, chart, weak words, scores and badges. */
export default function Profile() {
  const { auth, authLoading, notify, updateGoal } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [goalInput, setGoalInput] = useState('15');
  const [savingGoal, setSavingGoal] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!auth?.user) { setLoading(false); return undefined; }
    let active = true;
    setLoading(true);
    setError('');
    api.get('/me/dashboard')
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [auth?.user?.id, authLoading, reloadKey]);

  useEffect(() => {
    if (data?.stats?.daily_goal) setGoalInput(String(data.stats.daily_goal));
  }, [data?.stats?.daily_goal]);

  async function saveGoal(event) {
    event.preventDefault();
    const value = Math.round(Number(goalInput));
    if (!Number.isFinite(value) || value < 1 || value > 100) {
      notify('Kunlik maqsad 1 dan 100 gacha bo‘lishi kerak.', 'error');
      return;
    }
    setSavingGoal(true);
    try {
      await updateGoal(value);
      notify('Kunlik maqsad saqlandi.');
      setReloadKey((current) => current + 1);
    } catch (err) {
      notify(err.message || t('states.error'), 'error');
    } finally {
      setSavingGoal(false);
    }
  }

  const stats = data?.stats || {};
  const goal = Number(stats.daily_goal || 15);
  const todayCount = Number(data?.todayCount || 0);
  const goalPercent = Math.min(100, Math.round((todayCount / Math.max(1, goal)) * 100));
  const chart = Array.isArray(data?.chart) ? data.chart : [];
  const chartMax = Math.max(1, ...chart.map((row) => Number(row.total) || 0));
  const weakest = Array.isArray(data?.weakest) ? data.weakest : [];
  const scores = Array.isArray(data?.scores) ? data.scores : [];
  const badges = Array.isArray(data?.badges) ? data.badges : [];

  let content;
  if (authLoading || loading) {
    content = (
      <div className="stack">
        <div className="grid grid-4">
          {[1, 2, 3, 4].map((item) => <Skeleton key={item} height={110} />)}
        </div>
        <Loader full />
      </div>
    );
  } else if (!auth?.user) {
    content = (
      <div className="card center" style={{ maxWidth: 620, margin: '0 auto' }}>
        <span className="card-icon" style={{ margin: '0 auto 16px' }}><Trophy size={24} /></span>
        <h2>Natijalaringizni ko‘rish uchun kiring</h2>
        <p className="muted">XP, kunlik seriya, yutuqlar va o‘yin natijalari hisobingizda saqlanadi.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <Link className="btn btn-primary" to="/kirish" state={{ from: { pathname: '/profil' } }}>
            {t('states.signInAction')} <ArrowRight size={16} />
          </Link>
          <Link className="btn btn-ghost" to="/royxatdan-otish">Hisob yaratish</Link>
        </div>
      </div>
    );
  } else if (error) {
    content = <ErrorState message={error} onRetry={() => setReloadKey((current) => current + 1)} />;
  } else {
    content = (
      <div className="stack" style={{ gap: 28 }}>
        <div className="grid grid-4">
          <div className="stat-card">
            <span className="small muted">{t('profile.xp')}</span>
            <strong><Zap size={22} style={{ verticalAlign: '-3px', color: 'var(--coral)' }} /> {formatNumber(stats.xp)}</strong>
            <span className="small muted">Har bir so‘z va o‘yin uchun XP</span>
          </div>
          <div className="stat-card">
            <span className="small muted">{t('profile.level')}</span>
            <strong><Sparkles size={22} style={{ verticalAlign: '-3px', color: 'var(--teal)' }} /> {formatNumber(stats.level || 1)}</strong>
            <span className="small muted">Keyingi daraja: {formatNumber(Math.max(0, 120 - (Number(stats.xp || 0) % 120)))} XP</span>
          </div>
          <div className="stat-card">
            <span className="small muted">{t('profile.streak')}</span>
            <strong><Flame className="float" size={22} style={{ verticalAlign: '-3px', color: 'var(--coral)' }} /> {formatNumber(stats.streak_days)} kun</strong>
            <span className="small muted">Har kuni bir oz mashq qiling</span>
          </div>
          <div className="stat-card">
            <span className="small muted">{t('profile.words')}</span>
            <strong><BookOpen size={22} style={{ verticalAlign: '-3px', color: 'var(--teal)' }} /> {formatNumber(stats.words_learned)}</strong>
            <Link className="small" style={{ color: 'var(--teal)', fontWeight: 800 }} to="/lugat">Lug‘atga o‘tish →</Link>
          </div>
        </div>

        <div className="grid grid-2">
          <div className="card">
            <div className="spread">
              <div>
                <h3>{t('profile.goal')}</h3>
                <p className="small muted">Bugun {todayCount} ta so‘z o‘rganildingiz.</p>
              </div>
              <ProgressRing value={goalPercent} size={104} label={`${todayCount}/${goal}`} />
            </div>
            <form className="row row-wrap" style={{ marginTop: 18 }} onSubmit={saveGoal}>
              <label className="visually-hidden" htmlFor="goal-input">Kunlik so‘z maqsadi</label>
              <input
                id="goal-input"
                type="number"
                min="1"
                max="100"
                value={goalInput}
                onChange={(event) => setGoalInput(event.target.value)}
                style={{ maxWidth: 120 }}
              />
              <button className="btn btn-primary btn-sm" type="submit" disabled={savingGoal}>
                {savingGoal ? 'Saqlanmoqda…' : t('actions.save')}
              </button>
            </form>
          </div>

          <div className="card">
            <div className="spread">
              <h3>{t('profile.chart')}</h3>
              <span className="pill">So‘nggi 14 kun</span>
            </div>
            {chart.length === 0 ? (
              <p className="muted small">Hali o‘rganish ma’lumotlari yo‘q. Birinchi so‘zingizni bilaman deb belgilang.</p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 170 }} role="img" aria-label="O‘rganish dinamikasi">
                {chart.map((row) => (
                  <div key={row.day} style={{ flex: 1, display: 'grid', gap: 5, alignContent: 'end', justifyItems: 'center', height: '100%' }}>
                    <div
                      style={{
                        width: '100%', maxWidth: 34, borderRadius: '8px 8px 0 0',
                        border: '1.5px solid var(--ink)',
                        background: 'var(--teal)',
                        height: `${Math.max(6, ((Number(row.total) || 0) / chartMax) * 100)}%`,
                      }}
                      title={`${row.day}: ${row.total} so‘z`}
                    />
                    <span className="tiny muted">{String(row.day).slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-2">
          <div className="card">
            <div className="spread">
              <h3>{t('profile.weakest')}</h3>
              <span className="pill" style={{ color: 'var(--coral)' }}>{weakest.length} ta</span>
            </div>
            {weakest.length === 0 ? (
              <EmptyState title="Hamma so‘zlar yaxshi" text="Xatolarga yo‘l qo‘ygan so‘zlaringiz bu yerda ko‘rinadi." />
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {weakest.map((word) => (
                  <div key={word.id} className="row" style={{ alignItems: 'stretch', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}><WordCard word={word} view="list" compact /></div>
                    <span className="pill" style={{ color: 'var(--die)', flex: 'none' }}>{word.wrong_count} xato</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3>{t('profile.scores')}</h3>
            {scores.length === 0 ? (
              <EmptyState title={t('profile.noGames')} text="O‘yin o‘ynab birinchi natijangizni qayd eting." action={<Link className="btn btn-primary btn-sm" to="/oyinlar">O‘yinlarga o‘tish</Link>} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th scope="col">O‘yin</th><th scope="col">{t('common.best')}</th><th scope="col">Urinishlar</th></tr>
                  </thead>
                  <tbody>
                    {scores.map((row) => (
                      <tr key={row.game}>
                        <td className="bold">{GAME_NAMES[row.game] || 'O‘yin'}</td>
                        <td>{formatNumber(row.best)}</td>
                        <td>{formatNumber(row.plays)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="spread">
            <h3>{t('profile.badges')}</h3>
            <span className="pill"><Heart size={14} /> Sevimlilar: {formatNumber(data.favorites)}</span>
          </div>
          <div className="grid grid-3">
            {badges.map((badge) => {
              const Icon = BADGE_ICONS[badge.icon] || Award;
              return (
                <div key={badge.id} className="center" style={{ padding: 16, border: '1.5px solid var(--line)', borderRadius: 14, opacity: badge.earned ? 1 : 0.48 }}>
                  <span className="card-icon" style={{ margin: '0 auto 10px', background: badge.earned ? 'var(--yellow)' : 'var(--paper)' }}>
                    <Icon size={24} />
                  </span>
                  <strong>{badge.label}</strong>
                  <div className="small muted">{badge.earned ? 'Olingan' : 'Hali ochilmagan'}</div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="center small muted">
          Assalomu alaykum, {data.user?.name || data.user?.username || 'o‘rganuvchi'}! Har kuni ozgina mashq — katta natija.
        </p>
      </div>
    );
  }

  return (
    <>
      <SEOHead title={t('profile.title')} description="Worthub shaxsiy sahifangizda XP, kunlik seriya, natijalar va yutuqlaringizni kuzating." />
      <section className="section">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>O‘rganish safari</span>
          <h1>{t('profile.title')}</h1>
          <p className="muted" style={{ maxWidth: '58ch' }}>Har bir qadamingiz bu yerda qayd etiladi.</p>
          <div style={{ marginTop: 28 }}>{content}</div>
        </div>
      </section>
    </>
  );
}
