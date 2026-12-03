/** AI Suhbat: matn/ovozli nemis suhbati, o‘zbekcha fikr-mulohaza va saqlangan tarix. */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot, ChevronDown, Loader2, Mic, MicOff, Plus, Send, Sparkles, Trash2, Volume2, X,
} from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/States';
import { useApp } from '../context/AppContext';
import { speak } from '../lib/utils';

const LEVELS = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'B1.1', 'B1.2', 'B2.1', 'B2.2', 'C1.1', 'C1.2'];
const SCENARIOS = [
  ['tanishuv', 'Tanishuv'], ['kafe', 'Kafeda buyurtma'], ['sayohat', 'Sayohat va aeroport'],
  ['ish', 'Ish suhbati'], ['shifokor', 'Shifokorda'], ['ta’lim', 'Universitetda'],
  ['kundalik', 'Kundalik hayot'], ['fikr', 'Fikr bildirish'],
];
const EXAM_MODES = ['', 'Goethe Sprechen', 'telc Sprechen', 'TestDaF mündlicher Ausdruck'];

export default function AIChat() {
  const { auth, authLoading, notify } = useApp();
  const [level, setLevel] = useState('A1.1');
  const [scenario, setScenario] = useState('tanishuv');
  const [examMode, setExamMode] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [summary, setSummary] = useState('');
  const [sessions, setSessions] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const recognition = useRef(null);
  const endRef = useRef(null);

  const loadSessions = () => {
    if (!auth?.user) return;
    api.get('/me/ai/sessions').then((rows) => setSessions(Array.isArray(rows) ? rows : [])).catch(() => {});
  };
  useEffect(loadSessions, [auth?.user?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => () => {
    try { recognition.current?.stop(); } catch { /* noop */ }
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    if (!auth?.user) { notify('AI Suhbat uchun tizimga kiring.', 'error'); return; }
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setSending(true);
    try {
      const result = await api.post('/ai/chat', {
        level, scenario: SCENARIOS.find(([key]) => key === scenario)?.[1] || scenario,
        exam_mode: examMode, session_id: sessionId,
        messages: next.map((message) => ({ role: message.role, content: message.content })),
      });
      setSessionId(result.session_id);
      setDegraded(Boolean(result.degraded));
      setMessages((current) => [...current, { role: 'assistant', content: result.reply, feedback: result.feedback, degraded: result.degraded }]);
      loadSessions();
    } catch (requestError) {
      notify(requestError.message || 'AI hozir band. Keyinroq urinib ko‘ring.', 'error');
    } finally { setSending(false); }
  }

  function toggleMic() {
    if (listening) { try { recognition.current?.stop(); } catch { /* noop */ } setListening(false); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { notify('Brauzeringiz ovozli kiritishni qo‘llamaydi. Matn bilan davom eting.', 'error'); return; }
    const instance = new Recognition();
    instance.lang = 'de-DE';
    instance.interimResults = true;
    instance.continuous = false;
    instance.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(' ');
      setInput(transcript);
    };
    instance.onend = () => setListening(false);
    instance.onerror = () => { setListening(false); notify('Ovozni eshitmadim. Qayta urinib ko‘ring.', 'error'); };
    recognition.current = instance;
    instance.start();
    setListening(true);
  }

  async function addWord(word) {
    if (!auth?.user) return;
    try {
      const result = await api.post('/me/srs/add', { word: word.de });
      notify(result.message || `${word.de} takrorlashga qo‘shildi.`);
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  async function makeSummary() {
    if (!sessionId) return;
    try {
      const result = await api.post(`/me/ai/sessions/${sessionId}/summary`, {});
      setSummary(result.summary);
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  async function openSession(id) {
    try {
      const data = await api.get(`/me/ai/sessions/${id}`);
      setSessionId(id);
      setLevel(data.level || level);
      setScenario((SCENARIOS.find(([, label]) => label === data.scenario)?.[0]) || scenario);
      setExamMode(data.exam_mode || '');
      setSummary(data.summary || '');
      setMessages((data.messages || []).map((message) => ({
        role: message.role, content: message.content, feedback: message.feedback,
      })));
      setHistoryOpen(false);
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  async function deleteSession(id) {
    try {
      await api.delete(`/me/ai/sessions/${id}`);
      if (id === sessionId) { setSessionId(null); setMessages([]); setSummary(''); }
      loadSessions();
      notify('Suhbat o‘chirildi.');
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  if (authLoading) return <section className="section-sm"><div className="container"><Loader2 className="spin" /></div></section>;
  if (!auth?.user) {
    return (
      <>
        <SEOHead title="AI Suhbat" description="Nemis tilida AI bilan matn va ovozli suhbat." />
        <section className="section-sm"><div className="container"><EmptyState title="AI Suhbat uchun kirish" text="Suhbat tarixi va natijalar hisobingizga bog‘lanadi." icon={Bot} action={<Link className="btn btn-primary" to="/kirish">Kirish</Link>} /></div></section>
      </>
    );
  }

  return (
    <>
      <SEOHead title="AI Suhbat — nemis tilida mashq" description="Daraja, vaziyat va imtihon rejimini tanlab, nemis tilida AI bilan suhbatlashing." />
      <section className="section-sm chat-page">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow"><Sparkles size={15} /> AI Suhbat</span><h1>Nemis tilida suhbat</h1><p>Yozing yoki gapiring. Har bir javobda qisqa o‘zbekcha tahlil beriladi.</p></div>
            <button type="button" className="btn btn-ghost" onClick={() => setHistoryOpen((value) => !value)}><ChevronDown size={16} /> Tarix ({sessions.length})</button>
          </div>

          {historyOpen && (
            <div className="card history-panel">
              {!sessions.length ? <p className="muted">Hozircha saqlangan suhbat yo‘q.</p> : sessions.map((session) => (
                <div key={session.id} className="spread history-row">
                  <button type="button" className="link-btn" onClick={() => openSession(session.id)}>
                    <strong>{session.title || 'Suhbat'}</strong>
                    <span className="small muted">{session.message_count} xabar · {String(session.created_at).slice(0, 16)}</span>
                  </button>
                  <button type="button" className="icon-btn" onClick={() => deleteSession(session.id)} aria-label="O‘chirish"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          )}

          <div className="chat-layout">
            <aside className="card chat-settings">
              <h3 style={{ marginTop: 0 }}>Suhbat sozlamalari</h3>
              <label className="field-label">Daraja
                <select className="input" value={level} onChange={(event) => setLevel(event.target.value)}>{LEVELS.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
              <label className="field-label">Vaziyat
                <select className="input" value={scenario} onChange={(event) => setScenario(event.target.value)}>{SCENARIOS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
              </label>
              <label className="field-label">Imtihon rejimi
                <select className="input" value={examMode} onChange={(event) => setExamMode(event.target.value)}>{EXAM_MODES.map((item) => <option key={item || 'none'} value={item}>{item || 'Yo‘q'}</option>)}</select>
              </label>
              <button type="button" className="btn" onClick={() => { setMessages([]); setSessionId(null); setSummary(''); }}><Plus size={15} /> Yangi suhbat</button>
              <button type="button" className="btn btn-ghost" onClick={makeSummary} disabled={!sessionId}><Sparkles size={15} /> Xulosa</button>
              <p className="small muted" style={{ marginTop: 14 }}>AI xato qilishi mumkin. Bu rasmiy imtihon baholovchisi emas.</p>
            </aside>

            <div className="card chat-box">
              {degraded && <div className="info-box small">AI hozir band — avtomatik mashq javoblari ko‘rsatilmoqda.</div>}
              <div className="chat-messages" aria-live="polite">
                {!messages.length && (
                  <div className="chat-empty">
                    <Bot size={30} />
                    <h3>Salom! Los geht’s.</h3>
                    <p className="muted">“Hallo, ich heiße …” deb boshlang. Yoki mikrofonni bosing va nemis tilida gapiring.</p>
                  </div>
                )}
                {messages.map((message, index) => (
                  <div key={index} className={`chat-bubble ${message.role}`}>
                    <div className="bubble-text">{message.content}</div>
                    {message.role === 'assistant' && (
                      <div className="row" style={{ gap: 6, marginTop: 6 }}>
                        <button type="button" className="icon-btn" onClick={() => speak(message.content)} aria-label="Talaffuz"><Volume2 size={15} /></button>
                      </div>
                    )}
                    {message.feedback && (
                      <details className="feedback">
                        <summary>O‘zbekcha tahlil <ChevronDown size={14} /></summary>
                        <div className="stack" style={{ gap: 6 }}>
                          {message.feedback.correction && <p style={{ margin: 0 }}><strong>Tuzatish:</strong> {message.feedback.correction}</p>}
                          {message.feedback.rule && <p className="small muted" style={{ margin: 0 }}><strong>Qoida:</strong> {message.feedback.rule}</p>}
                          {message.feedback.better && <p className="small" style={{ margin: 0 }}><strong>Yaxshiroq:</strong> {message.feedback.better}</p>}
                          {message.feedback.new_words?.length ? (
                            <div className="row row-wrap">
                              {message.feedback.new_words.map((word) => (
                                <button type="button" key={word.de} className="chip" onClick={() => addWord(word)}>+ {word.de} — {word.uz}</button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </details>
                    )}
                    {message.degraded && <span className="small muted">AI hozir band — avtomatik javob.</span>}
                  </div>
                ))}
                {sending && <div className="chat-bubble assistant typing"><span /><span /><span /></div>}
                <div ref={endRef} />
              </div>

              {summary && <div className="info-box chat-summary"><strong>Xulosa:</strong> {summary}</div>}

              <form className="chat-input" onSubmit={(event) => { event.preventDefault(); send(); }}>
                <button type="button" className={`icon-btn mic${listening ? ' listening' : ''}`} onClick={toggleMic} aria-label="Ovozli kiritish">{listening ? <MicOff size={19} /> : <Mic size={19} />}</button>
                <input className="input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={listening ? 'Gapiring…' : 'Nemischa yozing yoki mikrofonni bosing…'} maxLength={1200} aria-label="Xabar" />
                <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>{sending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}</button>
              </form>
              {listening && <div className="waveform playing" aria-hidden="true">{Array.from({ length: 30 }, (_, index) => <i key={index} style={{ height: `${10 + ((index * 13) % 26)}px` }} />)}</div>}
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>Suhbat matnlari hisobingizda saqlanadi. Istalgan vaqtda o‘chirishingiz mumkin. Ovoz yozib olinmaydi.</p>
        </div>
      </section>
    </>
  );
}
