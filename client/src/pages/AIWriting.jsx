/** AI Yozish: imtihon uslubidagi topshiriq, rubrika va o‘zbekcha tahlil. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FileText, Loader2, Plus, Sparkles } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { useApp } from '../context/AppContext';
import { speak } from '../lib/utils';

const TASKS = {
  'A1.1': [
    { title: 'O‘zingizni tanishtirish', prompt: 'Schreiben Sie 5–6 Sätze über sich: Name, Alter, Herkunft, Wohnort, Beruf/Studium, Hobby.', min_words: 30, minutes: 10 },
    { title: 'Mening oilam', prompt: 'Beschreiben Sie Ihre Familie: Wer gehört dazu? Was machen Ihre Familienmitglieder?', min_words: 30, minutes: 10 },
  ],
  'A1.2': [
    { title: 'Mening kunim', prompt: 'Beschreiben Sie Ihren Tagesablauf mit Uhrzeiten: Aufstehen, Frühstück, Arbeit/Schule, Abend.', min_words: 40, minutes: 12 },
    { title: 'Uy va xona', prompt: 'Beschreiben Sie Ihre Wohnung und Ihr Zimmer mit Möbeln und Farben.', min_words: 40, minutes: 12 },
  ],
  'A2.1': [
    { title: 'Sayohat rejasi', prompt: 'Schreiben Sie eine E-Mail an einen Freund: Wohin fahren Sie im Urlaub? Mit wem? Wann? Was machen Sie dort?', min_words: 50, minutes: 15 },
    { title: 'Sevimli taom', prompt: 'Beschreiben Sie ein Gericht: Zutaten, Zubereitung und warum Sie es mögen.', min_words: 50, minutes: 15 },
  ],
  'A2.2': [
    { title: 'Shikoyat xati', prompt: 'Sie haben ein defektes Gerät gekauft. Schreiben Sie eine höfliche Beschwerde an den Shop und fordern Sie eine Lösung.', min_words: 60, minutes: 18 },
    { title: 'Tadbir taklifi', prompt: 'Schreiben Sie eine Nachricht an Ihre Kollegen: Schlagen Sie einen Teamausflug vor (Ort, Zeit, Programm).', min_words: 60, minutes: 18 },
  ],
  'B1.1': [
    { title: 'Onlayn ta’lim', prompt: 'Schreiben Sie einen Forumsbeitrag: Welche Vorteile und Nachteile hat Online-Unterricht? Begründen Sie Ihre Meinung mit Beispielen.', min_words: 80, minutes: 20 },
    { title: 'Ish arizasi', prompt: 'Bewerben Sie sich um einen Nebenjob. Beschreiben Sie Ihre Erfahrung, Stärken und Verfügbarkeit.', min_words: 80, minutes: 20 },
  ],
  'B1.2': [
    { title: 'Atrof-muhit', prompt: 'Schreiben Sie einen Leserbrief: Was kann jeder Einzelne für den Umweltschutz tun? Nennen Sie konkrete Maßnahmen.', min_words: 100, minutes: 25 },
    { title: 'Shahar transporti', prompt: 'Diskutieren Sie: Sollte öffentlicher Verkehr in Städten kostenlos sein? Nennen Sie Argumente und Ihre Position.', min_words: 100, minutes: 25 },
  ],
  'B2.1': [
    { title: 'Raqamli detoks', prompt: 'Erörtern Sie: Ist ein Leben ohne Smartphone heute noch möglich? Gehen Sie auf Chancen und Risiken ein.', min_words: 130, minutes: 30 },
    { title: 'Ish va hayot balansi', prompt: 'Schreiben Sie einen Essay über Work-Life-Balance und mögliche Lösungen für Berufstätige.', min_words: 130, minutes: 30 },
  ],
  'B2.2': [
    { title: 'Sun’iy intellekt', prompt: 'Diskutieren Sie die gesellschaftlichen Folgen von KI: Arbeitsmarkt, Bildung, Verantwortung. Vertreten Sie eine klare Position.', min_words: 160, minutes: 35 },
    { title: 'Migratsiya', prompt: 'Erörtern Sie Vor- und Nachteile von Migration für Herkunfts- und Zielländer.', min_words: 160, minutes: 35 },
  ],
  'C1.1': [
    { title: 'Media va demokratiya', prompt: 'Analysieren Sie die Rolle sozialer Medien für politische Meinungsbildung. Gehen Sie auf Filterblasen und Desinformation ein.', min_words: 200, minutes: 40 },
    { title: 'Ta’lim kelajagi', prompt: 'Verfassen Sie einen Essay: Wie sollte Schule im 21. Jahrhundert aussehen? Begründen Sie Ihre Thesen.', min_words: 200, minutes: 40 },
  ],
  'C1.2': [
    { title: 'Iqlim siyosati', prompt: 'Erörtern Sie die Spannung zwischen Klimaschutz und wirtschaftlicher Entwicklung. Entwickeln Sie einen differenzierten Standpunkt.', min_words: 230, minutes: 45 },
    { title: 'Madaniyat va identitet', prompt: 'Schreiben Sie einen Essay über kulturelle Identität in einer globalisierten Welt.', min_words: 230, minutes: 45 },
  ],
};

export default function AIWriting() {
  const { auth, authLoading, notify } = useApp();
  const [level, setLevel] = useState('A1.1');
  const [taskIndex, setTaskIndex] = useState(0);
  const [text, setText] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const started = useRef(false);
  const tasks = TASKS[level] || TASKS['A1.1'];
  const task = tasks[taskIndex] || tasks[0];
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  async function submit() {
    if (!auth?.user) { notify('AI Yozish uchun tizimga kiring.', 'error'); return; }
    if (words < 5) { setError('Kamida bir necha gap yozing.'); return; }
    setLoading(true);
    setError('');
    try {
      setResult(await api.post('/ai/writing', { level, task, text }));
    } catch (requestError) { setError(requestError.message || 'AI hozir band. Keyinroq urinib ko‘ring.'); }
    finally { setLoading(false); }
  }

  async function saveWord(word) {
    try { const result = await api.post('/me/srs/add', { word: word.de }); notify(result.message); }
    catch (requestError) { notify(requestError.message, 'error'); }
  }

  if (authLoading) return <section className="section-sm"><div className="container"><Loader2 className="spin" /></div></section>;

  return (
    <>
      <SEOHead title="AI Yozish — nemis tilida yozma mashq" description="Imtihon uslubidagi yozma topshiriqlar, shaffof rubrika, tuzatilgan matn va o‘zbekcha izohlar." />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 1050 }}>
          <div className="section-head">
            <div><span className="eyebrow"><FileText size={15} /> AI Yozish</span><h1>Yozma ishni tekshirtiring</h1><p>Vazifani tanlang, matn yozing va rubrika bo‘yicha tahlil oling.</p></div>
            <Link className="btn btn-ghost" to="/ai-suhbat">AI Suhbat</Link>
          </div>

          <div className="grid grid-2 writing-layout">
            <div className="stack" style={{ gap: 14 }}>
              <div className="card">
                <div className="row row-wrap">
                  <label className="field-label">Daraja
                    <select className="input" value={level} onChange={(event) => { setLevel(event.target.value); setTaskIndex(0); setResult(null); }}>{Object.keys(TASKS).map((item) => <option key={item}>{item}</option>)}</select>
                  </label>
                  <label className="field-label" style={{ flex: 1 }}>Topshiriq
                    <select className="input" value={taskIndex} onChange={(event) => { setTaskIndex(Number(event.target.value)); setResult(null); }}>{tasks.map((item, index) => <option key={item.title} value={index}>{item.title}</option>)}</select>
                  </label>
                </div>
                <div className="task-brief">
                  <p><strong>Vazifa:</strong> {task.prompt}</p>
                  <div className="row row-wrap"><span className="pill">Kamida {task.min_words} so‘z</span><span className="pill"><Clock size={13} /> {task.minutes} daqiqa</span></div>
                </div>
                <div className="rubric">
                  {[['Vazifa bajarilishi', 25], ['Izchillik', 25], ['Lug‘at boyligi', 25], ['Grammatika va imlo', 25]].map(([label, max]) => (
                    <div key={label} className="spread small"><span>{label}</span><strong>{max} ball</strong></div>
                  ))}
                </div>
              </div>

              <div className="card">
                <textarea className="input writing-area" rows={12} value={text} onChange={(event) => { setText(event.target.value); if (!started.current) { started.current = true; setRunning(true); } }} placeholder="Nemischa matningizni shu yerga yozing…" />
                <div className="spread small muted" style={{ marginTop: 8 }}>
                  <span>{words} so‘z · {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</span>
                  <span>{words < task.min_words ? `${task.min_words - words} so‘z qoldi` : 'Hajm yetarli'}</span>
                </div>
                {error && <p className="form-error">{error}</p>}
                <div className="row row-wrap" style={{ marginTop: 10 }}>
                  <button type="button" className="btn btn-primary" onClick={submit} disabled={loading}>{loading ? <><Loader2 size={16} className="spin" /> Baholanmoqda…</> : <><Sparkles size={16} /> Tekshirish</>}</button>
                  <button type="button" className="btn" onClick={() => { setText(''); setResult(null); setSeconds(0); setRunning(false); started.current = false; }}>Tozalash</button>
                </div>
                <p className="small muted" style={{ marginTop: 10 }}>AI bahosi mashq uchun. Rasmiy imtihon bahosi emas.</p>
              </div>
            </div>

            <div className="stack" style={{ gap: 14 }}>
              {!result ? (
                <div className="card empty-writing">
                  <Sparkles size={34} />
                  <h3>Tahlil shu yerda chiqadi</h3>
                  <p className="muted">Baho, rubrika, tuzatilgan matn, o‘zbekcha izohlar va namuna javob.</p>
                </div>
              ) : (
                <>
                  <div className="card score-card">
                    <span className="upper" style={{ color: 'var(--coral)' }}>Umumiy baho</span>
                    <div className="score-big">{result.score}<span>/100</span></div>
                    <div className="rubric-bars">
                      {Object.entries(result.scores || {}).map(([key, value]) => (
                        <div key={key}>
                          <div className="spread small"><span>{({ task: 'Vazifa', coherence: 'Izchillik', vocabulary: 'Lug‘at', grammar: 'Grammatika' })[key] || key}</span><strong>{value}/25</strong></div>
                          <div className="progress"><span style={{ width: `${(Number(value) / 25) * 100}%` }} /></div>
                        </div>
                      ))}
                    </div>
                    {result.degraded && <p className="small muted">AI hozir band — taxminiy avtomatik baho.</p>}
                  </div>

                  <div className="card">
                    <h3 style={{ marginTop: 0 }}><CheckCircle2 size={18} /> Tuzatilgan matn</h3>
                    <p className="corrected-text">{result.corrected}</p>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => speak(result.corrected)}>Talaffuz</button>
                  </div>

                  <div className="card">
                    <h3 style={{ marginTop: 0 }}>O‘zbekcha izohlar</h3>
                    <ul>{(result.explanations_uz || []).map((item) => <li key={item}>{item}</li>)}</ul>
                    {result.new_words?.length ? (
                      <div className="row row-wrap">
                        {result.new_words.map((word) => <button type="button" key={word.de} className="chip" onClick={() => saveWord(word)}><Plus size={13} /> {word.de} — {word.uz}</button>)}
                      </div>
                    ) : null}
                  </div>

                  <div className="card">
                    <h3 style={{ marginTop: 0 }}>Namuna javob</h3>
                    <p className="corrected-text">{result.model_answer}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
