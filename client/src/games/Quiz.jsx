import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock3, Heart, Lightbulb, SkipForward, Sparkles, Zap } from 'lucide-react';
import { fold, haptic, shuffle, speak } from '../lib/utils';

const ROUNDS = 10;
const LIMIT = 20;
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

function pool(list, size) {
  const source = Array.isArray(list) && list.length ? list : [{ id: 0, german: 'der Hund', uzbek: 'it' }];
  const result = [];
  while (result.length < size) result.push(...shuffle(source));
  return result.slice(0, size);
}

function buildQuestions(list) {
  const source = pool(list, Math.max(ROUNDS, 5));
  return source.slice(0, ROUNDS).map((word, index) => {
    const toUz = index % 2 === 0;
    const answer = toUz ? word.uzbek : word.german;
    const fallback = toUz ? ['stol', 'kitob', 'suv', 'uy'] : ['der Tisch', 'das Buch', 'das Wasser', 'das Haus'];
    const others = source
      .filter((item) => fold(toUz ? item.uzbek : item.german) !== fold(answer))
      .map((item) => (toUz ? item.uzbek : item.german));
    const distractors = shuffle([...new Set(others)]).slice(0, 3);
    while (distractors.length < 3) distractors.push(fallback[distractors.length]);
    return {
      word,
      prompt: toUz ? word.german : word.uzbek,
      answer,
      options: shuffle([answer, ...distractors]),
      direction: toUz ? 'Nemisdan o‘zbekchaga' : 'O‘zbekchadan nemischaga',
    };
  });
}

export default function Quiz({ words, onFinish, sound }) {
  const [questions] = useState(() => buildQuestions(words));
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState(LIMIT);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState(null);
  const [hidden, setHidden] = useState([]);
  const [used50, setUsed50] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);
  const [note, setNote] = useState('');
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const livesRef = useRef(3);
  const correctRef = useRef(0);
  const maxComboRef = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const score = clamp((correctRef.current / ROUNDS) * 1000 + Math.min(100, maxComboRef.current * 10));
    onFinish({ score, correct: correctRef.current, total: ROUNDS });
  }, [onFinish]);

  const question = questions[index];

  const next = useCallback(() => {
    if (finishedRef.current) return;
    if (livesRef.current <= 0 || index >= questions.length - 1) { finish(); return; }
    answeredRef.current = false;
    setIndex((value) => value + 1);
    setTime(LIMIT);
    setSelected(null);
    setHidden([]);
    setNote('');
  }, [index, questions.length, finish]);

  const answer = useCallback((choice, skipped = false) => {
    if (answeredRef.current || finishedRef.current || selected !== null || !question) return;
    answeredRef.current = true;
    interactedRef.current = true;
    const isRight = !skipped && choice !== null && fold(question.options[choice]) === fold(question.answer);
    const marked = choice === null ? -1 : choice;

    if (isRight) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      const streak = combo + 1;
      setCombo(streak);
      maxComboRef.current = Math.max(maxComboRef.current, streak);
      haptic(12);
      setNote('To‘g‘ri!');
      if (streak % 5 === 0) { confetti(18); setNote('Ajoyib seriya! To‘g‘ri!'); }
    } else {
      if (!skipped) {
        livesRef.current = Math.max(0, livesRef.current - 1);
        setLives(livesRef.current);
      }
      setCombo(0);
      haptic(45);
      setNote(skipped ? `O‘tkazildi · ${question.answer}` : `Noto‘g‘ri · ${question.answer}`);
    }
    setSelected(marked);
    const id = setTimeout(next, isRight || skipped ? 680 : 950);
    timers.current.push(id);
  }, [selected, question, combo, next]);

  useEffect(() => {
    if (selected !== null || finishedRef.current) return undefined;
    const id = setInterval(() => setTime((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [index, selected]);

  useEffect(() => {
    if (time === 0 && selected === null && !finishedRef.current) answer(null);
  }, [time, selected, answer]);

  useEffect(() => {
    if (interactedRef.current && sound && question) say(question.word.german, true);
  }, [index, sound, question]);

  useEffect(() => {
    const onKey = (event) => {
      if (!/^[1-4]$/.test(event.key) || selected !== null) return;
      const choice = Number(event.key) - 1;
      if (hidden.includes(choice)) return;
      event.preventDefault();
      answer(choice);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, hidden, answer]);

  const useHalf = () => {
    if (used50 || selected !== null || !question) return;
    interactedRef.current = true;
    const wrong = question.options
      .map((option, position) => ({ option, position }))
      .filter((item) => fold(item.option) !== fold(question.answer))
      .map((item) => item.position);
    setHidden(shuffle(wrong).slice(0, 2));
    setUsed50(true);
    haptic(10);
  };

  const skip = () => {
    if (usedSkip || selected !== null) return;
    setUsedSkip(true);
    answer(null, true);
  };

  if (!question) return <div className="game-stage"><p className="muted">Savollar tugadi.</p></div>;

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip">Savol {index + 1} / {ROUNDS}</span>
          <span className="stat-chip hearts" aria-label={`${lives} ta jon`}>{'♥'.repeat(lives)}{'♡'.repeat(3 - lives)}</span>
          <span className="stat-chip"><Clock3 size={14} /> {time} s</span>
          <span className="stat-chip"><Zap size={14} /> Kombo ×{combo + 1}</span>
        </div>
        <span className="small muted">{question.direction}</span>
      </div>
      <div className="game-stage">
        <div className="progress-track" style={{ width: '100%' }}>
          <div className="progress-fill" style={{ width: `${(time / LIMIT) * 100}%` }} />
        </div>
        <span className="upper muted">{index % 2 === 0 ? 'Nemisdan o‘zbekchaga' : 'O‘zbekchadan nemischaga'}</span>
        <div className="question-word">{question.prompt}</div>
        {note && <span className="pill">{note}</span>}
        <div className="answer-options">
          {question.options.map((option, position) => {
            const isAnswer = fold(option) === fold(question.answer);
            const className = [
              'answer-option',
              selected !== null && isAnswer ? 'correct' : '',
              selected === position ? 'wrong' : '',
              hidden.includes(position) ? 'hidden-option' : '',
            ].filter(Boolean).join(' ');
            return (
              <button
                key={`${position}-${option}`}
                className={className}
                style={hidden.includes(position) ? { opacity: .22, pointerEvents: 'none' } : undefined}
                disabled={selected !== null || hidden.includes(position)}
                onClick={() => answer(position)}
              >
                <span style={{ opacity: .55, marginRight: 8 }}>{position + 1}.</span>{hidden.includes(position) ? '—' : option}
              </button>
            );
          })}
        </div>
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-ghost" onClick={useHalf} disabled={used50 || selected !== null}>
            <Lightbulb size={15} /> 50/50
          </button>
          <button className="btn btn-sm btn-ghost" onClick={skip} disabled={usedSkip || selected !== null}>
            <SkipForward size={15} /> O‘tkazish
          </button>
          <span className="small muted"><Sparkles size={12} /> 1–4 tugmalari bilan ham javob bering</span>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="pill"><Heart size={13} /> {correct} ta to‘g‘ri</span>
        </div>
      </div>
    </div>
  );
}
