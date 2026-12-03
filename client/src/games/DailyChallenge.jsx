import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Clock3, Flame, Target, Trophy } from 'lucide-react';
import { fold, haptic, shuffle, speak } from '../lib/utils';

const ROUND_TIME = 18;
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

function buildQuestions(words) {
  const list = Array.isArray(words) && words.length ? words : [];
  const answers = {
    uz: list.map((word) => (word ? word.uzbek : '')),
    de: list.map((word) => (word ? word.german : '')),
  };
  return list.map((word, index) => {
    const toUz = index % 2 === 0;
    const answer = toUz ? word.uzbek : word.german;
    const fallback = toUz ? ['kitob', 'stol', 'uy', 'suv'] : ['das Buch', 'der Tisch', 'das Haus', 'das Wasser'];
    const others = (toUz ? answers.uz : answers.de).filter((item) => fold(item) !== fold(answer));
    const distractors = shuffle([...new Set(others)]).slice(0, 3);
    while (distractors.length < 3) distractors.push(fallback[distractors.length]);
    return {
      word,
      toUz,
      prompt: toUz ? word.german : word.uzbek,
      answer,
      options: shuffle([answer, ...distractors]),
      hint: toUz ? 'Nemischa so‘zning ma’nosini tanlang' : 'O‘zbekcha ma’noga mos nemischa so‘zni tanlang',
    };
  });
}

export default function DailyChallenge({ words, onFinish, sound }) {
  const questions = useMemo(() => buildQuestions(words), [words]);
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState(ROUND_TIME);
  const [selected, setSelected] = useState(null);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [note, setNote] = useState('');
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const correctRef = useRef(0);
  const bestRef = useRef(0);
  const timers = useRef([]);

  const question = questions[index];

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const total = Math.max(1, questions.length);
    const score = clamp((correctRef.current / total) * 820 + Math.min(180, bestRef.current * 18));
    onFinish({ score, correct: correctRef.current, total });
  }, [onFinish, questions.length]);

  const next = useCallback(() => {
    if (finishedRef.current) return;
    if (index >= questions.length - 1) { finish(); return; }
    answeredRef.current = false;
    setIndex((value) => value + 1);
    setTime(ROUND_TIME);
    setSelected(null);
    setNote('');
  }, [index, questions.length, finish]);

  const answer = useCallback((position) => {
    if (answeredRef.current || finishedRef.current || !question) return;
    answeredRef.current = true;
    const choice = position === null ? null : question.options[position];
    const right = choice !== null && fold(choice) === fold(question.answer);
    setSelected(position === null ? -1 : position);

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
      setNote('To‘g‘ri!');
      haptic(14);
      if (sound) say(question.word.german, true);
    } else {
      setStreak(0);
      setNote(`To‘g‘ri javob: ${question.answer}`);
      haptic(45);
    }
    const id = setTimeout(next, right ? 620 : 1050);
    timers.current.push(id);
  }, [question, next, sound]);

  useEffect(() => {
    if (selected !== null || finishedRef.current) return undefined;
    const id = setInterval(() => setTime((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [index, selected]);

  useEffect(() => {
    if (time === 0 && selected === null && !finishedRef.current) answer(null);
  }, [time, selected, answer]);

  useEffect(() => {
    const onKey = (event) => {
      if (!/^[1-4]$/.test(event.key) || selected !== null) return;
      const position = Number(event.key) - 1;
      if (!question?.options[position]) return;
      event.preventDefault();
      answer(position);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, question, answer]);

  if (!question) {
    return <div className="game-stage"><p className="muted">Bugungi chaqiriq uchun so‘zlar topilmadi.</p></div>;
  }

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip"><CalendarDays size={14} /> Bugungi chaqiriq</span>
          <span className="stat-chip"><Target size={14} /> {index + 1} / {questions.length}</span>
          <span className="stat-chip"><Clock3 size={14} /> {time} s</span>
          <span className="stat-chip"><Flame size={14} /> Seriya ×{streak}</span>
        </div>
        <span className="small muted"><Trophy size={13} /> Eng yaxshi: {best}</span>
      </div>

      <div className="game-stage" style={{ gap: 18 }}>
        <div className="progress-track" style={{ width: '100%' }}>
          <div className="progress-fill" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>
        <span className="upper muted">{question.hint}</span>
        <div className="question-word">{question.prompt}</div>
        <div className="progress-track" style={{ width: '100%' }}>
          <div className="progress-fill" style={{ width: `${(time / ROUND_TIME) * 100}%`, background: time <= 5 ? 'var(--coral)' : 'var(--teal)' }} />
        </div>
        {note && <span className="pill">{note}</span>}

        <div className="answer-options">
          {question.options.map((option, position) => {
            const isAnswer = fold(option) === fold(question.answer);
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
                onClick={() => answer(position)}
              >
                <span style={{ opacity: .55, marginRight: 8 }}>{position + 1}.</span>{option}
              </button>
            );
          })}
        </div>
        <span className="small muted">Har kuni 10 ta yangi savol. 1–4 tugmalari bilan javob bering.</span>
      </div>
    </div>
  );
}
