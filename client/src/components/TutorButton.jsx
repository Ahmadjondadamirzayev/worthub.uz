/** “Tushuntir” — short Uzbek AI explanation for a wrong answer. */
import { useState } from 'react';
import { Bot, Loader2, Sparkles, X } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export default function TutorButton({ question, context, level = 'A1.1', small = false }) {
  const { auth, notify } = useApp();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function ask() {
    if (!auth?.user) {
      notify('Tushuntirish uchun tizimga kiring.', 'error');
      return;
    }
    setOpen(true);
    if (data) return;
    setLoading(true);
    setError('');
    try {
      const result = await api.post('/ai/tutor', { level, question, context });
      setData(result);
    } catch (requestError) {
      setError(requestError.message || 'AI hozir band.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <span className="tutor-inline">
      <button type="button" className={`btn btn-ghost ${small ? 'btn-sm' : ''}`} onClick={ask}>
        <Sparkles size={15} /> Tushuntir
      </button>
      {open && (
        <div className="tutor-pop" role="dialog" aria-label="AI tushuntirish">
          <div className="spread">
            <strong className="row" style={{ gap: 6 }}><Bot size={16} /> AI ustoz</strong>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Yopish"><X size={15} /></button>
          </div>
          {loading ? <p className="muted row" style={{ gap: 8 }}><Loader2 size={16} className="spin" /> Tushuntirilmoqda…</p> : null}
          {error ? <p className="form-error">{error}</p> : null}
          {data ? (
            <div className="stack" style={{ gap: 8 }}>
              <p style={{ margin: 0 }}>{data.explanation_uz}</p>
              {data.rule && <p className="small muted" style={{ margin: 0 }}>Qoida: {data.rule}</p>}
              {data.example_de && <p className="small" style={{ margin: 0 }}><strong>{data.example_de}</strong><br /><span className="muted">{data.example_uz}</span></p>}
              {data.degraded && <p className="small muted" style={{ margin: 0 }}>AI hozir band — avtomatik maslahat.</p>}
            </div>
          ) : null}
        </div>
      )}
    </span>
  );
}
