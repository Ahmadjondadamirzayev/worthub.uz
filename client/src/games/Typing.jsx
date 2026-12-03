import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock3, Flame, Keyboard, Volume2, X } from 'lucide-react';
import { fold, foldAe, haptic, shuffle, speak } from '../lib/utils';

const DURATION = 45;
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

/** Accept the full dictionary cell, the bare lemma, or an ae/oe/ue spelling. */
function isCorrect(answer, word) {
  const value = fold(answer);
  if (!value) return false;
  const variants = [word.german, word.german?.replace(/^(der|die|das)\s+/i, ''), word.lemma]
    .filter(Boolean)
    .flatMap((item) => [fold(item), foldAe(item), fold(String(item).split(',')[0])]);
  return variants.includes(value) || variants.includes(foldAe(answer));
}

export default function Typing({ words, onFinish, sound }) {
  const deck = useMemo(() => {
    const source = Array.isArray(words) && words.length ? words : [];
    return shuffle(source);
  }, [words]);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [time, setTime] = useState(DURATION);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState(null);
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const bestRef = useRef(0);
  const inputRef = useRef(null);
  const timers = useRef([]);

  const word = deck[index % Math.max(1, deck.length)];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const score = clamp((correctRef.current / Math.max(1, correctRef.current + wrongRef.current)) * 760
      + Math.min(240, correctRef.current * 24 + bestRef.current * 8));
    onFinish({ score, correct: correctRef.current, total: Math.max(1, correctRef.current + wrongRef.current) });
  }, [onFinish]);

  useEffect(() => {
    if (finishedRef.current) return undefined;
    const id = setInterval(() => setTime((value) => {
      if (value <= 1) {
        clearInterval(id);
        finish();
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [finish]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [index]);

  const next = useCallback(() => {
    answeredRef.current = false;
    setState(null);
    setTyped('');
    setIndex((value) => value + 1);
  }, []);

  const submit = (event) => {
    event?.preventDefault();
    if (answeredRef.current || finishedRef.current || !word) return;
    const answer = typed.trim();
    if (!answer) return;
    answeredRef.current = true;
    const right = isCorrect(answer, word);
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      setStreak((value) => {
        const nextStreak = value + 1;
        setBest((bestValue) => {
          const bestNext = Math.max(bestValue, nextStreak);
          bestRef.current = bestNext;
          return bestNext;
        });
        return nextStreak;
      });
      setState('right');
      haptic(12);
      if (sound) say(word.german, true);
    } else {
      wrongRef.current += 1;
      setWrong(wrongRef.current);
      setStreak(0);
      setState('wrong');
      haptic(45);
    }
    const id = setTimeout(next, right ? 520 : 1000);
    timers.current.push(id);
  };

  const skip = () => {
    if (answeredRef.current || finishedRef.current) return;
    answeredRef.current = true;
    wrongRef.current += 1;
    setWrong(wrongRef.current);
    setStreak(0);
    setState('wrong');
    const id = setTimeout(next, 900);
    timers.current.push(id);
  };

  if (!word) return <div className="game-stage"><p className="muted">So‘zlar topilmadi.</p></div>;

  const progress = Math.round((time / DURATION) * 100);

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip"><Clock3 size={14} /> {time} s</span>
          <span className="stat-chip"><Check size={14} style={{ color: 'var(--das)' }} /> {correct}</span>
          <span className="stat-chip"><X size={14} style={{ color: 'var(--coral)' }} /> {wrong}</span>
          <span className="stat-chip"><Flame size={14} /> Seriya ×{streak}</span>
        </div>
        <span className="small muted">Eng uzun seriya: {best}</span>
      </div>

      <div className="game-stage" style={{ gap: 18 }}>
        <div className="progress-track" style={{ width: '100%' }} aria-label={`${progress}% vaqt qoldi`}>
          <div className="progress-fill" style={{ width: `${progress}%`, background: time <= 10 ? 'var(--coral)' : undefined }} />
        </div>

        <span className="upper muted">O‘zbekcha ma’nosi</span>
        <div className="question-word" style={{ fontSize: 'clamp(1.5rem, 3.4vw, 2.5rem)' }}>{word.uzbek}</div>
        <button className="btn btn-sm btn-ghost" onClick={() => { if (sound) say(word.german, true); }}>
          <Volume2 size={15} /> Eshitish
        </button>

        <form onSubmit={submit} className="stack" style={{ width: '100%', maxWidth: 560, margin: '0 auto', gap: 12 }}>
          <label htmlFor="typing-answer" className="small muted" style={{ textAlign: 'center' }}>
            Nemischa yozing (artiklni ham yozishingiz mumkin)
          </label>
          <input
            id="typing-answer"
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="masalan: die Straße"
            aria-label="Nemischa javob"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            disabled={state !== null}
            style={{
              minHeight: 58,
              textAlign: 'center',
              fontSize: '1.25rem',
              borderColor: state === 'right' ? 'var(--das)' : state === 'wrong' ? 'var(--coral)' : undefined,
            }}
          />
          <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" type="submit" disabled={!typed.trim() || state !== null}>
              Tekshirish
            </button>
            <button className="btn btn-ghost" type="button" onClick={skip} disabled={state !== null}>
              O‘tkazish
            </button>
          </div>
        </form>

        {state === 'right' && <span className="pill" style={{ color: 'var(--das)' }}><Check size={14} /> To‘g‘ri!</span>}
        {state === 'wrong' && <span className="pill" style={{ color: 'var(--coral)' }}><X size={14} /> To‘g‘ri javob: {word.german}</span>}
        <p className="small muted" style={{ margin: 0 }}><Keyboard size={12} /> Enter — tekshirish. 45 soniyada qancha so‘z yozasiz?</p>
      </div>
    </div>
  );
}
