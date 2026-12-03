import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Volume2 } from 'lucide-react';
import { haptic, speak } from '../lib/utils';

const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const scoreFor = (correct, total) => Math.max(0, Math.min(1000, Math.round((correct / Math.max(1, total)) * 1000)));

export default function Flashcards({ words, onFinish, sound }) {
  const deck = useMemo(() => (Array.isArray(words) && words.length ? words : []).slice(0, 16), [words]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answers, setAnswers] = useState({});
  const [note, setNote] = useState('');
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const dragRef = useRef(null);

  const word = deck[index];
  const known = useMemo(() => Object.values(answers).filter(Boolean).length, [answers]);
  const again = useMemo(() => Object.values(answers).filter((value) => value === false).length, [answers]);

  const advance = useCallback((isKnown) => {
    if (finishedRef.current || !word) return;
    interactedRef.current = true;
    const nextAnswers = { ...answers, [index]: isKnown };
    setAnswers(nextAnswers);
    setNote(isKnown ? 'Bilaman' : 'Yana takrorlayman');
    haptic(isKnown ? 12 : 35);

    if (index + 1 >= deck.length) {
      finishedRef.current = true;
      const correct = Object.values(nextAnswers).filter(Boolean).length;
      onFinish({ score: scoreFor(correct, deck.length), correct, total: deck.length });
      return;
    }
    setIndex((value) => value + 1);
    setFlipped(false);
  }, [word, answers, index, deck.length, onFinish]);

  useEffect(() => {
    if (interactedRef.current && sound && word) say(word.german, true);
  }, [index, sound, word]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight') { event.preventDefault(); advance(true); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); advance(false); }
      else if (event.code === 'Space') {
        event.preventDefault();
        interactedRef.current = true;
        setFlipped((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  if (!word) return <div className="game-stage"><p className="muted">Kartochkalar tugadi.</p></div>;

  const onPointerDown = (event) => { dragRef.current = event.clientX; };
  const onPointerUp = (event) => {
    const start = dragRef.current;
    dragRef.current = null;
    if (start == null) return;
    const dx = event.clientX - start;
    if (dx > 65) advance(true);
    else if (dx < -65) advance(false);
    else {
      interactedRef.current = true;
      setFlipped((value) => !value);
    }
  };

  const progress = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip">Karta {index + 1} / {deck.length}</span>
          <span className="stat-chip"><Check size={14} style={{ color: 'var(--das)' }} /> {known}</span>
          <span className="stat-chip"><RotateCcw size={14} style={{ color: 'var(--coral)' }} /> {again}</span>
        </div>
        <span className="small muted">Klaviatura: ← / → va bo‘shliq tugmasi</span>
      </div>

      <div className="game-stage" style={{ gap: 18 }}>
        <div className="progress-track" style={{ width: '100%' }} aria-label={`${progress}%`}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div
          className={`flashcard${flipped ? ' flipped' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Kartochkani aylantirish"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onKeyDown={(event) => { if (event.key === 'Enter') setFlipped((value) => !value); }}
          style={{ touchAction: 'pan-y' }}
        >
          <div className="flashcard-inner">
            <div className="flashcard-face">
              <div className="stack" style={{ placeItems: 'center', gap: 8 }}>
                <span className="upper muted">Nemis so‘zi</span>
                <div className="question-word">{word.german}</div>
                {word.plural_ending && <span className="plural">Ko‘plik: {word.plural_ending}</span>}
                <button
                  className="btn btn-sm btn-ghost"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => { event.stopPropagation(); say(word.german, true); }}
                >
                  <Volume2 size={15} /> Eshitish
                </button>
              </div>
            </div>
            <div className="flashcard-face back">
              <div className="stack" style={{ placeItems: 'center', gap: 8 }}>
                <span className="upper" style={{ color: 'rgba(255,255,255,.8)' }}>O‘zbekcha ma‘nosi</span>
                <div className="question-word" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.4rem)' }}>{word.uzbek}</div>
                {word.example_uz && <p style={{ margin: 0, maxWidth: '38ch', opacity: .95 }}>{word.example_uz}</p>}
                {word.example_de && <p className="small" style={{ margin: 0, maxWidth: '38ch', opacity: .8 }}>{word.example_de}</p>}
              </div>
            </div>
          </div>
        </div>

        {note && <span className="pill">{note}</span>}

        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-ghost"
            disabled={index === 0}
            onClick={() => { setIndex((value) => Math.max(0, value - 1)); setFlipped(false); setNote(''); }}
          >
            <ArrowLeft size={17} /> Oldingi
          </button>
          <button className="btn btn-primary btn-lg" onClick={() => advance(true)}>
            <Check size={18} /> Bilaman <ArrowRight size={17} />
          </button>
          <button className="btn btn-ghost" onClick={() => advance(false)}>
            <RotateCcw size={16} /> Yana
          </button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Kartani bosing — tarjima chiqadi. O‘ngga suring — bilaman, chapga — yana takrorlayman.
        </p>
      </div>
    </div>
  );
}
