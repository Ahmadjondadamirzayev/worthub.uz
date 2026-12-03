/** Tinglash mashqi: brauzer ovozi, tezlik, imtihon limiti va savollar. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Headphones, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { api } from '../api';
import ExerciseBlock, { isCorrect } from '../components/ExerciseBlock';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { confetti } from '../lib/utils';

export default function ListeningDetail() {
  const { slug } = useParams();
  const { auth } = useApp();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [rate, setRate] = useState(1);
  const [examMode, setExamMode] = useState(false);
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const utterance = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/listening/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setRow(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* noop */ } }, []);

  const questions = row?.questions || [];
  const exercises = useMemo(() => questions.map((question, index) => ({
    id: `lq-${index}`, type: question.type || 'mcq', prompt: question.prompt,
    data: { options: question.options || [] }, answer: question.answer, explanation: question.explanation || '',
  })), [questions]);
  const results = exercises.map((exercise) => isCorrect(exercise, answers[exercise.id]));

  function play() {
    if (!window.speechSynthesis || !row) return;
    if (paused) { window.speechSynthesis.resume(); setPaused(false); setPlaying(true); return; }
    if (examMode && plays >= 2) return;
    window.speechSynthesis.cancel();
    const next = new SpeechSynthesisUtterance(row.script_de);
    next.lang = 'de-DE';
    next.rate = rate;
    const german = window.speechSynthesis.getVoices().find((voice) => /^de[-_]?/i.test(voice.lang));
    if (german) next.voice = german;
    next.onend = () => { setPlaying(false); setPaused(false); };
    next.onerror = () => { setPlaying(false); setPaused(false); };
    utterance.current = next;
    setPlays((value) => value + 1);
    setPlaying(true);
    setPaused(false);
    window.speechSynthesis.speak(next);
  }

  function pause() {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setPlaying(false);
  }

  function stop() {
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    setPlaying(false);
    setPaused(false);
  }

  function check() {
    setChecked(true);
    setShowTranscript(true);
    const correct = results.filter(Boolean).length;
    if (auth?.user) api.post('/me/scores', { game: 'listening', score: Math.round((correct / Math.max(1, exercises.length)) * 100) }).catch(() => {});
    if (correct === exercises.length && exercises.length) confetti();
  }

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={320} /></div></section>;
  if (!row) return <section className="section-sm"><div className="container"><EmptyState title="Mashq topilmadi" text="Bu tinglash mashqi mavjud emas." icon={Headphones} /></div></section>;

  return (
    <>
      <SEOHead title={`${row.title} — tinglash`} description={`${row.title}: nemischa tinglash mashqi, ${row.level_title} darajasi.`} />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 900 }}>
          <nav className="small muted row" style={{ gap: 8 }}><Link to="/tinglash">Tinglash</Link><span>/</span><span className="bold">{row.title}</span></nav>
          <div style={{ marginTop: 16 }}>
            <span className="upper" style={{ color: 'var(--coral)' }}>{row.level_title}</span>
            <h1 style={{ margin: '6px 0 10px' }}>{row.title}</h1>
            <p className="muted">Avval tinglang, keyin savollarga javob bering. Transkript tekshirgandan so‘ng ochiladi.</p>
          </div>

          <div className="card audio-player" style={{ marginTop: 18 }}>
            <div className="row row-wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row" style={{ gap: 10 }}>
                {!playing ? <button type="button" className="btn btn-primary" onClick={play} disabled={examMode && plays >= 2}><Play size={16} /> {paused ? 'Davom etish' : 'Tinglash'}</button>
                  : <button type="button" className="btn" onClick={pause}><Pause size={16} /> Pauza</button>}
                <button type="button" className="btn" onClick={stop}><Square size={15} /> To‘xtatish</button>
                <button type="button" className="btn btn-ghost" onClick={play}><RotateCcw size={15} /> Qayta</button>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {[0.75, 1].map((value) => <button type="button" key={value} className={`chip${rate === value ? ' selected' : ''}`} onClick={() => setRate(value)}>{value}x</button>)}
                <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={examMode} onChange={(event) => { setExamMode(event.target.checked); setPlays(0); stop(); }} /> Imtihon rejimi</label>
              </div>
            </div>
            <div className={`waveform${playing ? ' playing' : ''}`} aria-hidden="true">{Array.from({ length: 48 }, (_, index) => <i key={index} style={{ height: `${12 + ((index * 17) % 38)}px` }} />)}</div>
            <p className="small muted" style={{ margin: 0 }}>{examMode ? `Imtihon rejimi: ${Math.max(0, 2 - plays)} marta tinglash qoldi.` : `Tinglashlar: ${plays}`}</p>
          </div>

          <div className="section-head" style={{ marginTop: 30 }}>
            <div><h2>Savollar</h2><p>Javoblarni belgilang va tekshiring.</p></div>
            {checked && <span className="pill"><CheckCircle2 size={14} /> {results.filter(Boolean).length}/{exercises.length}</span>}
          </div>
          <div className="stack" style={{ gap: 14 }}>
            {exercises.map((exercise, index) => (
              <ExerciseBlock key={exercise.id} exercise={exercise} index={index} value={answers[exercise.id]} onChange={(value) => setAnswers((current) => ({ ...current, [exercise.id]: value }))} checked={checked} showAnswer level={row.level_title} />
            ))}
          </div>
          <div className="row row-wrap" style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-primary" onClick={check}>Tekshirish</button>
            <button type="button" className="btn" onClick={() => { setShowTranscript(true); }}>Transkriptni ko‘rish</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setAnswers({}); setChecked(false); setShowTranscript(false); }}>Qayta boshlash</button>
          </div>

          {showTranscript && (
            <article className="card" style={{ marginTop: 20 }}>
              <h2 style={{ marginTop: 0 }}><Volume2 size={20} /> Transkript</h2>
              <p className="reader-card" style={{ margin: 0 }}>{row.script_de}</p>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
