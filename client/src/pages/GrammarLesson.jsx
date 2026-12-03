/** Bitta grammatika darsi: nazariya, jadvallar, xatolar va mashqlar. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, TriangleAlert } from 'lucide-react';
import { api } from '../api';
import ExerciseBlock, { isCorrect } from '../components/ExerciseBlock';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { confetti } from '../lib/utils';

export default function GrammarLesson() {
  const { slug } = useParams();
  const { auth, notify } = useApp();
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [rewarded, setRewarded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setChecked(false);
    setAnswers({});
    setRewarded(false);
    api.get(`/grammar/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setLesson(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  const exercises = lesson?.exercises || [];
  const results = useMemo(() => exercises.map((exercise) => isCorrect(exercise, answers[exercise.id])), [exercises, answers]);
  const score = results.filter(Boolean).length;

  function check() {
    setChecked(true);
    const correct = results.filter(Boolean).length;
    if (exercises.length && auth?.user && !rewarded) {
      const percent = Math.round((correct / exercises.length) * 100);
      api.post('/me/scores', { game: 'grammar', score: percent, lessonId: lesson?.id }).catch(() => {});
      setRewarded(true);
    }
    if (correct === exercises.length && exercises.length) {
      confetti();
      notify?.(`Ajoyib! ${correct}/${exercises.length} to‘g‘ri.`);
    }
  }

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={320} /><div style={{ height: 16 }} /><Skeleton height={220} /></div></section>;
  if (!lesson) return <section className="section-sm"><div className="container"><EmptyState title="Dars topilmadi" text="Bu grammatika mavzusi mavjud emas." /></div></section>;

  return (
    <>
      <SEOHead title={`${lesson.title} — grammatika`} description={lesson.summary} />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 960 }}>
          <nav className="small muted row" style={{ gap: 8, flexWrap: 'wrap' }} aria-label="Yo‘l">
            <Link to="/grammatika">Grammatika</Link><span>/</span>
            <Link to={`/darajalar/${lesson.level_slug}`}>{lesson.level_title}</Link><span>/</span>
            <span className="bold">{lesson.title}</span>
          </nav>

          <div className="card" style={{ marginTop: 18 }}>
            <span className="upper" style={{ color: 'var(--coral)' }}>{lesson.level_title} · Grammatika</span>
            <h1 style={{ margin: '8px 0 10px' }}>{lesson.title}</h1>
            <p className="muted" style={{ maxWidth: '68ch' }}>{lesson.summary}</p>
          </div>

          <div className="prose stack" style={{ gap: 18, marginTop: 24 }}>
            {(lesson.sections || []).map((section) => (
              <article className="card grammar-section" key={section.heading}>
                <h2>{section.heading}</h2>
                <p>{section.body}</p>
                {section.examples?.length ? (
                  <ul className="example-list">
                    {section.examples.map((example) => (
                      <li key={example.de}><strong>{example.de}</strong><span className="muted">{example.uz}</span></li>
                    ))}
                  </ul>
                ) : null}
                {section.table?.head?.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead><tr>{section.table.head.map((head) => <th key={head}>{head}</th>)}</tr></thead>
                      <tbody>{section.table.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          {lesson.tips?.length ? (
            <div className="info-box" style={{ marginTop: 20 }}>
              <strong className="row" style={{ gap: 8 }}><Lightbulb size={18} /> Diqqat!</strong>
              <ul>{lesson.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </div>
          ) : null}

          {lesson.mistakes?.length ? (
            <div className="warn-box" style={{ marginTop: 14 }}>
              <strong className="row" style={{ gap: 8 }}><TriangleAlert size={18} /> O‘zbeklar tez-tez qiladigan xatolar</strong>
              <ul>{lesson.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul>
            </div>
          ) : null}

          <div className="section-head" style={{ marginTop: 36 }}>
            <div><h2>Mashqlar</h2><p>{exercises.length} ta avtomatik tekshiriladigan mashq. Javoblarni kiritib, “Tekshirish”ni bosing.</p></div>
            {checked && <span className="pill"><CheckCircle2 size={14} /> {score}/{exercises.length} to‘g‘ri</span>}
          </div>

          <div className="stack" style={{ gap: 14 }}>
            {exercises.map((exercise, index) => (
              <ExerciseBlock
                key={exercise.id}
                exercise={{ ...exercise, explanation: exercise.explanation_uz }}
                index={index}
                value={answers[exercise.id]}
                onChange={(value) => setAnswers((current) => ({ ...current, [exercise.id]: value }))}
                checked={checked}
                showAnswer
                level={lesson.level_title}
              />
            ))}
          </div>

          <div className="row row-wrap" style={{ marginTop: 22 }}>
            <button type="button" className="btn btn-primary" onClick={check} disabled={!exercises.length}>Tekshirish</button>
            <button type="button" className="btn" onClick={() => { setAnswers({}); setChecked(false); }}>Qayta boshlash</button>
            <Link className="btn btn-ghost" to={`/darajalar/${lesson.level_slug}`}><ArrowLeft size={15} /> {lesson.level_title}</Link>
            {lesson.siblings?.length ? <Link className="btn btn-ghost" to={`/grammatika/${lesson.siblings[0].slug}`}>Keyingi mavzu <ArrowRight size={15} /></Link> : null}
          </div>
        </div>
      </section>
    </>
  );
}
