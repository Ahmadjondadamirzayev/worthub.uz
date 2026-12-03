/**
 * Practice/exam engine: timed exam mode, autosave, navigator, flags, review.
 * All grading happens on the server; the browser never receives answer keys
 * before the attempt is submitted.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, Flag, Loader2, RotateCcw, Save, Send, XCircle,
} from 'lucide-react';
import { api } from '../api';
import ExerciseBlock from '../components/ExerciseBlock';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Loader, Skeleton } from '../components/States';
import TutorButton from '../components/TutorButton';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { confetti } from '../lib/utils';

const fmt = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.max(0, seconds % 60)).padStart(2, '0')}`;

export default function TestPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { auth, notify } = useApp();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [mode, setMode] = useState('practice');
  const [attempt, setAttempt] = useState(null);
  const [starting, setStarting] = useState(false);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [saveState, setSaveState] = useState('idle');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [review, setReview] = useState(null);
  const [timeUp, setTimeUp] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/tests/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setTest(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  const questions = useMemo(() => (attempt?.test?.parts || []).flatMap((part) =>
    part.questions.map((question) => ({ ...question, part_skill: part.skill, part_title: part.title }))
  ), [attempt]);

  const submit = useCallback(async (auto = false) => {
    if (!attempt || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const summary = await api.post(`/attempts/${attempt.attempt.id}/submit`, {
        answers, flags, duration_seconds: Math.max(0, attempt.test.duration_minutes * 60 - timeLeft),
      });
      setResult(summary);
      if (auto) notify('Vaqt tugadi — test avtomatik topshirildi.', 'error');
      const detail = await api.get(`/attempts/${attempt.attempt.id}`).catch(() => null);
      setReview(detail);
      if (summary.percent >= 70) confetti();
    } catch (requestError) {
      submittedRef.current = false;
      notify(requestError.message || 'Testni topshirishda xatolik.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [attempt, answers, flags, timeLeft, notify]);

  useEffect(() => {
    if (!attempt || result) return undefined;
    if (mode !== 'exam') return undefined;
    if (timeLeft <= 0) { setTimeUp(true); return undefined; }
    const timer = setInterval(() => setTimeLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [attempt, mode, result, timeLeft]);

  useEffect(() => {
    if (timeUp && attempt && !result) submit(true);
  }, [timeUp, attempt, result, submit]);

  useEffect(() => {
    if (!attempt || result) return undefined;
    setSaveState('saving');
    const timer = setTimeout(() => {
      api.patch(`/attempts/${attempt.attempt.id}`, { question_id: questions[current]?.id, answer: answers[questions[current]?.id] ?? null, flagged: Boolean(flags[questions[current]?.id]) })
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'));
    }, 650);
    return () => clearTimeout(timer);
  }, [answers, flags, current, attempt, result, questions]);

  async function start() {
    if (!auth?.user) { navigate('/kirish'); return; }
    setStarting(true);
    try {
      const data = await api.post(`/tests/${encodeURIComponent(slug || '')}/start`, { mode });
      setAttempt(data);
      setTimeLeft(Number(data.test.duration_minutes || 40) * 60);
      setCurrent(0);
      setAnswers({});
      setFlags({});
      setResult(null);
      setReview(null);
      setTimeUp(false);
      submittedRef.current = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (requestError) { notify(requestError.message, 'error'); }
    finally { setStarting(false); }
  }

  function reset() {
    setAttempt(null); setResult(null); setReview(null); setAnswers({}); setFlags({}); setCurrent(0); submittedRef.current = false;
  }

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={320} /></div></section>;
  if (!test) return <section className="section-sm"><div className="container"><EmptyState title="Test topilmadi" text="Bu test mavjud emas." /></div></section>;

  if (!attempt) {
    return (
      <>
        <SEOHead title={`${test.title} — namuna test`} description={test.description} />
        <section className="section-sm">
          <div className="container" style={{ maxWidth: 820 }}>
            <Link className="back-link" to="/imtihon"><ArrowLeft size={15} /> Imtihon markazi</Link>
            <div className="card" style={{ marginTop: 16 }}>
              <span className="pill">{test.kind === 'level' ? 'Daraja testi' : test.family_name || 'Mashq testi'}</span>
              <h1 style={{ margin: '10px 0' }}>{test.title}</h1>
              <p className="muted">{test.description}</p>
              <div className="row row-wrap" style={{ margin: '18px 0' }}>
                <span className="pill"><Clock size={14} /> {test.duration_minutes} daqiqa</span>
                <span className="pill">{test.question_count} savol</span>
                <span className="pill">O‘tish: {test.pass_score}%</span>
                <span className="pill">{test.parts?.length || 0} bo‘lim</span>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {(test.parts || []).map((part) => (
                  <div key={part.id} className="spread part-row">
                    <div><strong>{part.title}</strong><p className="small muted" style={{ margin: 0 }}>{part.instructions}</p></div>
                    <span className="pill">{part.questions?.length || 0} savol</span>
                  </div>
                ))}
              </div>
              {!auth?.user && <div className="info-box" style={{ marginTop: 18 }}>Testni boshlash va natijani saqlash uchun tizimga kiring. <Link to="/kirish" className="bold">Kirish</Link></div>}
              <div className="row row-wrap" style={{ marginTop: 18 }}>
                <label className={`mode-card${mode === 'practice' ? ' selected' : ''}`}>
                  <input type="radio" name="mode" value="practice" checked={mode === 'practice'} onChange={() => setMode('practice')} />
                  <strong>Mashq rejimi</strong><span className="small muted">Vaqt chegarasi yo‘q, xotirjam mashq qiling.</span>
                </label>
                <label className={`mode-card${mode === 'exam' ? ' selected' : ''}`}>
                  <input type="radio" name="mode" value="exam" checked={mode === 'exam'} onChange={() => setMode('exam')} />
                  <strong>Imtihon rejimi</strong><span className="small muted">Taymer ishlaydi, vaqt tugasa avtomatik topshiriladi.</span>
                </label>
              </div>
              <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={start} disabled={starting}>
                {starting ? <><Loader2 size={16} className="spin" /> Boshlanmoqda…</> : <>Testni boshlash <ArrowRight size={16} /></>}
              </button>
              <p className="small muted" style={{ marginTop: 14 }}>Bu Worthubning original mashq testi. Rasmiy imtihon materiali emas.</p>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (result) {
    const detail = review || { parts: [] };
    return (
      <>
        <SEOHead title={`${test.title} — natija`} description="Test natijasi va xatolar tahlili." />
        <section className="section-sm">
          <div className="container" style={{ maxWidth: 980 }}>
            <div className="card result-hero">
              <span className="upper" style={{ color: 'var(--coral)' }}>Natija</span>
              <h1 style={{ margin: '6px 0' }}>{result.percent}%</h1>
              <p className="muted">{result.score} / {result.max_score} ball · Taxminiy daraja: <strong>{result.cefr_estimate}</strong></p>
              <div className="row row-wrap">
                <span className={`pill${result.passed ? ' pill-teal' : ''}`}>{result.passed ? 'O‘tildi' : 'Mashq kerak'}</span>
                <span className="pill">O‘tish chegarasi: {test.pass_score}%</span>
                {result.certificate_eligible && <span className="pill"><Award size={14} /> Sertifikat olish mumkin</span>}
              </div>
              <div className="row row-wrap" style={{ marginTop: 16 }}>
                {result.certificate_eligible && <Link className="btn btn-primary" to="/sertifikatlar">Sertifikat olish <Award size={16} /></Link>}
                <button type="button" className="btn" onClick={() => { reset(); }}><RotateCcw size={15} /> Qayta urinish</button>
                <Link className="btn btn-ghost" to="/imtihon">Boshqa testlar</Link>
                <Link className="btn btn-ghost" to="/profil">Natijalarim</Link>
              </div>
              <p className="small muted" style={{ marginTop: 12 }}>{result.note}</p>
            </div>

            <div className="grid grid-2" style={{ marginTop: 20 }}>
              {Object.entries(result.per_skill || {}).map(([skill, value]) => (
                <div className="card" key={skill}>
                  <div className="spread"><strong>{skill}</strong><span>{value.max ? Math.round((value.score / value.max) * 100) : 0}%</span></div>
                  <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${value.max ? (value.score / value.max) * 100 : 0}%` }} /></div>
                  <p className="small muted" style={{ margin: '6px 0 0' }}>{value.correct}/{value.total} to‘g‘ri · {value.score}/{value.max} ball</p>
                </div>
              ))}
            </div>

            {result.recommendations?.length ? (
              <article className="card" style={{ marginTop: 20 }}>
                <h2 style={{ marginTop: 0 }}>Keyingi qadamlar</h2>
                <div className="stack" style={{ gap: 10 }}>
                  {result.recommendations.map((item) => (
                    <div key={`${item.skill}-${item.topic}`} className="spread part-row">
                      <div><strong>{item.title}</strong><p className="small muted" style={{ margin: 0 }}>{item.text}</p></div>
                      <Link className="btn btn-ghost btn-sm" to="/grammatika">Mashq</Link>
                    </div>
                  ))}
                </div>
              </article>
            ) : null}

            <div className="section-head" style={{ marginTop: 28 }}><div><h2>Xatolar tahlili</h2><p>To‘g‘ri javoblar va izohlar.</p></div></div>
            <div className="stack" style={{ gap: 14 }}>
              {(detail.parts || []).flatMap((part) => part.questions || []).map((question, index) => (
                <article key={question.id} className={`card review-card${question.correct ? ' ok' : ' bad'}`}>
                  <div className="spread" style={{ gap: 12, alignItems: 'flex-start' }}>
                    <strong>{index + 1}. {question.prompt}</strong>
                    {question.correct ? <CheckCircle2 size={18} color="var(--teal)" /> : <XCircle size={18} color="var(--coral)" />}
                  </div>
                  {question.type === 'mcq' ? <p className="small muted">To‘g‘ri javob: {question.data?.options?.[question.correct_answer] ?? '—'}</p> : null}
                  {!question.correct && question.explanation ? <p className="small" style={{ margin: '6px 0 0' }}>{question.explanation}</p> : null}
                  {!question.correct && (
                    <div style={{ marginTop: 8 }}>
                      <TutorButton level={test.level_title || result.cefr_estimate || 'A1.1'} question={question.prompt} context={question.explanation || ''} small />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      </>
    );
  }

  const question = questions[current];
  const answeredCount = questions.filter((item) => answers[item.id] !== undefined && answers[item.id] !== '').length;
  return (
    <>
      <SEOHead title={`${test.title} — test`} description="Worthub namuna testi." />
      <section className="exam-shell">
        <div className="container exam-top">
          <div className="row" style={{ gap: 10 }}>
            <span className="pill">{mode === 'exam' ? 'Imtihon rejimi' : 'Mashq rejimi'}</span>
            <span className="small muted">{answeredCount}/{questions.length} javob berildi</span>
          </div>
          <div className="row" style={{ gap: 10 }}>
            {mode === 'exam' && <span className={`timer${timeLeft < 120 ? ' danger' : ''}`}><Clock size={15} /> {fmt(timeLeft)}</span>}
            <span className="small muted">{saveState === 'saving' ? 'Saqlanmoqda…' : saveState === 'saved' ? 'Saqlandi' : saveState === 'error' ? 'Saqlanmadi' : ''}</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => submit(false)} disabled={submitting}>{submitting ? <Loader2 size={14} className="spin" /> : <Send size={14} />} Topshirish</button>
          </div>
        </div>
        <div className="container exam-layout">
          <main className="exam-main">
            <div className="spread" style={{ marginBottom: 10 }}>
              <span className="upper" style={{ color: 'var(--coral)' }}>{question?.part_title}</span>
              <button type="button" className={`btn btn-ghost btn-sm${flags[question?.id] ? ' flagged' : ''}`} onClick={() => setFlags((currentFlags) => ({ ...currentFlags, [question.id]: !currentFlags[question.id] }))}><Flag size={14} /> {flags[question?.id] ? 'Belgilangan' : 'Belgilash'}</button>
            </div>
            {question ? (
              <ExerciseBlock
                exercise={{ ...question, explanation: '' }}
                index={current}
                value={answers[question.id]}
                onChange={(value) => setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: value }))}
                checked={false}
              />
            ) : <p>Savol topilmadi.</p>}
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
              <button type="button" className="btn" disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}><ArrowLeft size={15} /> Oldingi</button>
              <button type="button" className="btn btn-primary" disabled={current >= questions.length - 1} onClick={() => setCurrent((value) => Math.min(questions.length - 1, value + 1))}>Keyingi <ArrowRight size={15} /></button>
            </div>
          </main>
          <aside className="exam-side">
            <div className="card">
              <strong className="row" style={{ gap: 6 }}><Save size={15} /> Savollar</strong>
              <div className="navigator" style={{ marginTop: 10 }}>
                {questions.map((item, index) => {
                  const answered = answers[item.id] !== undefined && answers[item.id] !== '';
                  return (
                    <button type="button" key={item.id} className={`nav-dot${index === current ? ' current' : ''}${answered ? ' answered' : ''}${flags[item.id] ? ' flagged' : ''}`} onClick={() => setCurrent(index)} aria-label={`${index + 1}-savol`}>{index + 1}</button>
                  );
                })}
              </div>
              <div className="legend small muted">
                <span><i className="dot answered" /> javob berilgan</span>
                <span><i className="dot flagged" /> belgilangan</span>
              </div>
            </div>
            <div className="card small muted" style={{ marginTop: 12 }}>
              <p style={{ margin: 0 }}>Javoblar avtomatik saqlanadi. Imtihon rejimida vaqt tugasa test avtomatik topshiriladi.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
