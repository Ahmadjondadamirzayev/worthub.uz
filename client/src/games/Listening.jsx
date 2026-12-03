import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Keyboard, RotateCw, Volume2 } from 'lucide-react';
import { fold, foldAe, haptic, shuffle, speak } from '../lib/utils';

const ROUNDS = 10;
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

function pool(list, size) {
  const source = Array.isArray(list) && list.length ? list : [{ id: 0, german: 'der Hund', lemma: 'Hund', uzbek: 'it' }];
  const result = [];
  while (result.length < size) result.push(...shuffle(source));
  return result.slice(0, size);
}

function buildRounds(list) {
  const source = pool(list, Math.max(ROUNDS, 5));
  return source.slice(0, ROUNDS).map((word) => {
    const others = source.filter((item) => fold(item.uzbek) !== fold(word.uzbek)).map((item) => item.uzbek);
    const fallback = ['stol', 'kitob', 'suv', 'uy'];
    const distractors = shuffle([...new Set(others)]).slice(0, 3);
    while (distractors.length < 3) distractors.push(fallback[distractors.length]);
    return { word, options: shuffle([word.uzbek, ...distractors]) };
  });
}

export default function Listening({ words, onFinish, sound }) {
  const rounds = useMemo(() => buildRounds(words), [words]);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState('choice');
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState('');
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [note, setNote] = useState('');
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const correctRef = useRef(0);
  const maxStreakRef = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const item = rounds[index];

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const score = clamp((correctRef.current / ROUNDS) * 1000 + Math.min(60, maxStreakRef.current * 6));
    onFinish({ score, correct: correctRef.current, total: ROUNDS });
  }, [onFinish]);

  const resolve = useCallback((isRight) => {
    if (answeredRef.current || finishedRef.current || !item) return;
    answeredRef.current = true;
    interactedRef.current = true;
    if (isRight) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      setStreak((value) => {
        const next = value + 1;
        maxStreakRef.current = Math.max(maxStreakRef.current, next);
        return next;
      });
      haptic(12);
      setNote('To‘g‘ri eshitdingiz!');
    } else {
      setStreak(0);
      haptic(45);
      setNote(`To‘g‘ri javob: ${item.word.uzbek}`);
      if (sound) say(item.word.german, true);
    }
    const id = setTimeout(() => {
      if (finishedRef.current) return;
      if (index >= rounds.length - 1) { finish(); return; }
      setIndex((value) => value + 1);
      setSelected(null);
      setTyped('');
      setNote('');
      answeredRef.current = false;
    }, isRight ? 680 : 1100);
    timers.current.push(id);
  }, [item, index, rounds.length, sound, finish]);

  useEffect(() => {
    if (interactedRef.current && sound && item) say(item.word.german, true);
  }, [index, sound, item]);

  useEffect(() => {
    const onKey = (event) => {
      if (mode !== 'choice' || !/^[1-4]$/.test(event.key) || selected !== null) return;
      const choice = Number(event.key) - 1;
      if (!item?.options[choice]) return;
      event.preventDefault();
      setSelected(choice);
      resolve(fold(item.options[choice]) === fold(item.word.uzbek));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, selected, item, resolve]);

  const submitType = (event) => {
    event.preventDefault();
    if (!typed.trim() || !item) return;
    const answer = typed.trim();
    const isRight = fold(answer) === fold(item.word.german)
      || foldAe(answer) === foldAe(item.word.german)
      || fold(answer) === fold(item.word.lemma || '')
      || foldAe(answer) === foldAe(item.word.lemma || '');
    setSelected(isRight ? 0 : -1);
    resolve(isRight);
  };

  const replay = () => {
    if (!item) return;
    interactedRef.current = true;
    say(item.word.german, true);
    haptic(10);
  };

  if (!item) return <div className="game-stage"><p className="muted">Tinglash tugadi.</p></div>;

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip">Savol {index + 1} / {ROUNDS}</span>
          <span className="stat-chip"><Headphones size={14} /> {correct} ta to‘g‘ri</span>
          {streak > 1 && <span className="stat-chip">Seriya ×{streak}</span>}
        </div>
        <div className="row" style={{ gap: 6 }}>
          {[['choice', 'Tanlash'], ['type', 'Yozish']].map(([value, label]) => (
            <button
              key={value}
              className={`btn btn-sm${mode === value ? ' btn-dark' : ' btn-ghost'}`}
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="game-stage" style={{ gap: 18 }}>
        <span className="upper muted">Eshitgan so‘zingizni toping</span>
        <button className="icon-btn" style={{ width: 74, height: 74, margin: '0 auto' }} onClick={replay} aria-label="Qayta eshitish">
          <Volume2 size={32} />
        </button>
        <button className="btn btn-sm btn-ghost" onClick={replay}><RotateCw size={15} /> Qayta eshitish</button>
        {!sound && <span className="pill">Tovush o‘chirilgan — eshitish uchun tugmani bosing.</span>}
        {note && <span className="pill">{note}</span>}

        {mode === 'choice' ? (
          <div className="answer-options">
            {item.options.map((option, position) => {
              const isAnswer = fold(option) === fold(item.word.uzbek);
              const className = [
                'answer-option',
                selected !== null && isAnswer ? 'correct' : '',
                selected === position ? 'wrong' : '',
              ].filter(Boolean).join(' ');
              return (
                <button
                  key={`${position}-${option}`}
                  className={className}
                  disabled={selected !== null}
                  onClick={() => { setSelected(position); resolve(isAnswer); }}
                >
                  <span style={{ opacity: .55, marginRight: 8 }}>{position + 1}.</span>{option}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={submitType} className="row" style={{ justifyContent: 'center', width: '100%' }}>
            <input
              type="text"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Eshitgan nemis so‘zini yozing…"
              aria-label="Eshitgan so‘z"
              autoComplete="off"
              spellCheck="false"
              disabled={selected !== null}
              style={{ maxWidth: 420, minHeight: 48, textAlign: 'center' }}
            />
            <button className="btn btn-primary" type="submit" disabled={!typed.trim() || selected !== null}>Tekshirish</button>
          </form>
        )}
        <p className="small muted" style={{ margin: 0 }}><Keyboard size={12} /> Tanlash rejimida 1–4 tugmalari ishlaydi.</p>
      </div>
    </div>
  );
}
