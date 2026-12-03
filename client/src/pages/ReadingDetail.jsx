/** O‘qish matni: bosiladigan lug‘at, AI izoh va tushunish savollari. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Loader2, Plus, Sparkles, Volume2, X } from 'lucide-react';
import { api } from '../api';
import ExerciseBlock, { isCorrect } from '../components/ExerciseBlock';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { confetti, fold, speak } from '../lib/utils';

function cleanWord(value) {
  return String(value || '').replace(/^[^A-Za-zÄÖÜäöüß]+|[^A-Za-zÄÖÜäöüß]+$/g, '');
}

export default function ReadingDetail() {
  const { slug } = useParams();
  const { auth, notify } = useApp();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState(null);
  const [aiData, setAiData] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/reading/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setRow(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  const glossary = row?.glossary || [];
  const questions = row?.questions || [];
  const exercises = useMemo(() => questions.map((question, index) => ({
    id: `rq-${index}`, type: question.type || 'mcq', prompt: question.prompt,
    data: { options: question.options || [], hint: question.hint || '' },
    answer: question.answer, explanation: question.explanation || '',
  })), [questions]);
  const results = exercises.map((exercise) => isCorrect(exercise, answers[exercise.id]));

  function pick(word) {
    const cleaned = cleanWord(word);
    if (!cleaned) return;
    const found = glossary.find((entry) => {
      const de = cleanWord(entry.de || entry.german);
      const lemma = String(entry.de || entry.german || '').replace(/^(der|die|das)\s+/i, '').split(',')[0];
      return fold(cleaned) === fold(de) || fold(cleaned) === fold(lemma);
    });
    setSelected({ word: cleaned, entry: found || null });
    setAiData(null);
  }

  async function askAi() {
    if (!selected) return;
    if (!auth?.user) { notify('AI izohi uchun tizimga kiring.', 'error'); return; }
    setAiLoading(true);
    try { setAiData(await api.post('/ai/word', { level: row?.level_title || 'A1.1', word: selected.word })); }
    catch (requestError) { notify(requestError.message, 'error'); }
    finally { setAiLoading(false); }
  }

  async function saveWord() {
    const word = selected?.entry?.de || selected?.entry?.german || selected?.word;
    if (!auth?.user) { notify('Saqlash uchun tizimga kiring.', 'error'); return; }
    try {
      const result = await api.post('/me/srs/add', { word });
      notify(result.message || 'Takrorlashga qo‘shildi.');
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  function check() {
    setChecked(true);
    const correct = results.filter(Boolean).length;
    if (correct === exercises.length && exercises.length) {
      confetti();
      if (auth?.user) api.post('/me/scores', { game: 'reading', score: 100 }).catch(() => {});
    }
  }

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={360} /></div></section>;
  if (!row) return <section className="section-sm"><div className="container"><EmptyState title="Matn topilmadi" text="Bu o‘qish matni mavjud emas." icon={BookOpen} /></div></section>;

  const paragraphs = String(row.body_de || '').split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <SEOHead title={`${row.title} — o‘qish`} description={`${row.title}: ${row.level_title || row.level_slug} darajasidagi nemischa matn, lug‘at va savollar.`} />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 900 }}>
          <nav className="small muted row" style={{ gap: 8 }}><Link to="/oqish">O‘qish</Link><span>/</span><span className="bold">{row.title}</span></nav>
          <div className="spread" style={{ marginTop: 16, alignItems: 'flex-start', gap: 16 }}>
            <div>
              <span className="upper" style={{ color: 'var(--coral)' }}>{row.level_title}</span>
              <h1 style={{ margin: '6px 0 10px' }}>{row.title}</h1>
              <p className="muted">Noma’lum so‘zni bosing — tarjima chiqadi. Topilmasa, AI so‘zni izohlaydi.</p>
            </div>
            <button type="button" className="btn" onClick={() => speak(row.body_de)}><Volume2 size={16} /> Tinglash</button>
          </div>

          <article className="card reader-card" style={{ marginTop: 18 }}>
            {paragraphs.map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex}>
                {paragraph.split(/(\s+)/).map((token, tokenIndex) => {
                  const cleaned = cleanWord(token);
                  if (!cleaned) return <span key={tokenIndex}>{token}</span>;
                  const known = glossary.some((entry) => fold(cleanWord(entry.de || entry.german)) === fold(cleaned));
                  return (
                    <button type="button" key={tokenIndex} className={`word-tap${known ? ' known' : ''}`} onClick={() => pick(token)}>{token}</button>
                  );
                })}
              </p>
            ))}
          </article>

          {selected && (
            <div className="card dictionary-pop" style={{ marginTop: 16 }}>
              <div className="spread">
                <strong>{selected.word}</strong>
                <button type="button" className="icon-btn" onClick={() => setSelected(null)} aria-label="Yopish"><X size={15} /></button>
              </div>
              {selected.entry ? (
                <>
                  <p style={{ margin: '6px 0' }}><strong>{selected.entry.de}</strong> — {selected.entry.uz}</p>
                  {selected.entry.example && <p className="small muted">{selected.entry.example}</p>}
                </>
              ) : (
                <p className="muted" style={{ margin: '6px 0' }}>Lug‘atda topilmadi. AI izohini so‘rang yoki so‘zni saqlang.</p>
              )}
              {aiData ? (
                <div className="info-box" style={{ marginTop: 8 }}>
                  <p style={{ margin: 0 }}><strong>{aiData.uzbek}</strong></p>
                  {aiData.example_de && <p className="small" style={{ margin: '4px 0 0' }}>{aiData.example_de} — {aiData.example_uz}</p>}
                  {aiData.degraded && <p className="small muted" style={{ margin: 0 }}>AI hozir band — taxminiy izoh.</p>}
                </div>
              ) : null}
              <div className="row row-wrap" style={{ marginTop: 10 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={saveWord}><Plus size={14} /> Takrorlashga qo‘shish</button>
                <button type="button" className="btn btn-sm" onClick={askAi} disabled={aiLoading}>{aiLoading ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} AI izohi</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => speak(selected.word)}><Volume2 size={14} /> Talaffuz</button>
              </div>
            </div>
          )}

          {exercises.length ? (
            <>
              <div className="section-head" style={{ marginTop: 32 }}>
                <div><h2>Tushunish savollari</h2><p>Matnni o‘qib bo‘lgach javob bering.</p></div>
                {checked && <span className="pill"><CheckCircle2 size={14} /> {results.filter(Boolean).length}/{exercises.length}</span>}
              </div>
              <div className="stack" style={{ gap: 14 }}>
                {exercises.map((exercise, index) => (
                  <ExerciseBlock key={exercise.id} exercise={exercise} index={index} value={answers[exercise.id]} onChange={(value) => setAnswers((current) => ({ ...current, [exercise.id]: value }))} checked={checked} showAnswer level={row.level_title} />
                ))}
              </div>
              <div className="row" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-primary" onClick={check}>Javoblarni tekshirish</button>
                <button type="button" className="btn" onClick={() => { setAnswers({}); setChecked(false); }}>Qayta</button>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}
