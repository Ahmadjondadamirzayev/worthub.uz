/** O‘quv yo‘li: A1.1 → C1.2, bloklangan/ochilgan bosqichlar va keyingi qadam. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, ChevronRight, LockKeyhole, Map, Sparkles,
} from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';

function Node({ level, index }) {
  const percent = Math.max(0, Math.min(100, Number(level.percent) || 0));
  return (
    <article className={`roadmap-node${level.unlocked ? '' : ' locked'}${percent >= 70 ? ' done' : ''}`}>
      <div className="roadmap-dot" aria-hidden="true">
        {percent >= 70 ? <CheckCircle2 size={20} /> : level.unlocked ? <span>{index + 1}</span> : <LockKeyhole size={18} />}
      </div>
      <div className="roadmap-body">
        <div className="spread" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span className="upper" style={{ color: level.unlocked ? 'var(--coral)' : 'var(--muted)' }}>
              {level.unlocked ? 'Ochiq' : 'Bloklangan'}
            </span>
            <h3 style={{ margin: '4px 0' }}>{level.title}</h3>
          </div>
          <span className="pill">{percent}%</span>
        </div>
        <p className="small muted" style={{ margin: '0 0 10px' }}>{level.description}</p>
        <div className="progress">
          <span style={{ width: `${percent}%` }} />
        </div>
        <div className="row row-wrap small muted" style={{ gap: 10, marginTop: 8 }}>
          <span><BookOpen size={13} /> {level.lesson_count} dars</span>
          <span>{level.word_count} so‘z</span>
          <span>{level.grammar_count} grammatika</span>
          <span>{level.level_tests} daraja testi</span>
        </div>
        <div className="row row-wrap" style={{ marginTop: 12 }}>
          <Link className={`btn btn-sm ${level.unlocked ? 'btn-primary' : 'btn-ghost'}`} to={`/darajalar/${level.slug}`}>
            {level.unlocked ? 'Boshlash' : 'Ko‘rib chiqish'} <ChevronRight size={14} />
          </Link>
          {level.level_tests > 0 && (
            <Link className="btn btn-sm btn-ghost" to="/imtihon">Daraja testi</Link>
          )}
          {level.certificates > 0 && <span className="pill pill-teal"><CheckCircle2 size={13} /> Sertifikat bor</span>}
        </div>
        <p className="small" style={{ margin: '10px 0 0', color: 'var(--teal)', fontWeight: 700 }}>
          Keyingi qadam: {level.next_step}
        </p>
      </div>
    </article>
  );
}

export default function Roadmap() {
  const { auth } = useApp();
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/roadmap')
      .then((data) => { if (active) setLevels(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Yo‘l xaritasi yuklanmadi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload, auth?.user?.id]);

  return (
    <>
      <SEOHead title="Nemis tili o‘quv yo‘li: A1.1 → C1.2" description="Har bir darajada nima o‘rganishingiz, progress va keyingi qadam — Worthub yo‘l xaritasi." />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 880 }}>
          <div className="section-head">
            <div>
              <span className="eyebrow"><Map size={15} /> O‘quv yo‘li</span>
              <h1>A1.1 dan C1.2 gacha</h1>
              <p>Har bir bosqichni tugatib, keyingi darajaga o‘ting. Progressingiz saqlanadi.</p>
            </div>
            <Link className="btn btn-ghost" to="/imtihon">Imtihon <ArrowRight size={15} /></Link>
          </div>

          {!auth?.user && (
            <div className="info-box" style={{ marginBottom: 20 }}>
              <strong className="row" style={{ gap: 8 }}><Sparkles size={17} /> Shaxsiy progress</strong>
              <p style={{ margin: '6px 0 0' }}>Progress va sertifikatlarni ko‘rish uchun <Link to="/kirish" className="bold">tizimga kiring</Link>.</p>
            </div>
          )}

          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="stack">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} height={170} />)}</div>
          ) : (
            <div className="roadmap">
              {levels.map((level, index) => <Node key={level.id || level.slug} level={level} index={index} />)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
