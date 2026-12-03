import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Lightbulb } from 'lucide-react';
import { confetti, fold, haptic, shuffle, speak } from '../lib/utils';

const ROUNDS = 5;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const MAX_WRONG = 6;
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

const STAGES = [
  ' +----+\n |    |\n      |\n      |\n      |\n      |\n =========',
  ' +----+\n |    |\n O    |\n      |\n      |\n      |\n =========',
  ' +----+\n |    |\n O    |\n |    |\n      |\n      |\n =========',
  ' +----+\n |    |\n O    |\n/|    |\n      |\n      |\n =========',
  ' +----+\n |    |\n O    |\n/|\\   |\n      |\n      |\n =========',
  ' +----+\n |    |\n O    |\n/|\\   |\n/     |\n      |\n =========',
  ' +----+\n |    |\n O    |\n/|\\   |\n/ \\   |\n      |\n =========',
];

function buildRounds(list) {
  const source = Array.isArray(list) && list.length ? list : [{ id: 0, german: 'der Hund', lemma: 'Hund', uzbek: 'it' }];
  const suitable = source.filter((word) => {
    const length = String(word.lemma || word.german || '').replace(/^(der|die|das)\s+/i, '').length;
    return length >= 4 && length <= 12;
  });
  const usable = suitable.length ? suitable : source;
  const result = [];
  while (result.length < ROUNDS) result.push(...shuffle(usable));
  return result.slice(0, ROUNDS).map((word) => ({
    ...word,
    secret: String(word.lemma || word.german || 'Wort').replace(/^(der|die|das)\s+/i, '').trim(),
  }));
}

export default function Hangman({ words, onFinish, sound }) {
  const rounds = useMemo(() => buildRounds(words), [words]);
  const [round, setRound] = useState(0);
  const [guessed, setGuessed] = useState([]);
  const [correct, setCorrect] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState('');
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const correctRef = useRef(0);
  const streakRef = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const item = rounds[round];
  const secret = item?.secret || '';
  const foldedSecret = fold(secret);
  const wrong = guessed.filter((letter) => !foldedSecret.includes(letter)).length;
  const charRevealed = (char) => !/[a-zäöüß]/i.test(char)
    || guessed.some((letter) => fold(char).includes(letter));

  useEffect(() => {
    setGuessed([]);
    setRevealed(false);
    setNote('');
    answeredRef.current = false;
  }, [round]);

  useEffect(() => {
    if (interactedRef.current && sound && item) say(item.german, true);
  }, [round, sound, item]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ score: clamp((correctRef.current / rounds.length) * 1000), correct: correctRef.current, total: rounds.length });
  }, [onFinish, rounds.length]);

  const moveOn = useCallback((won) => {
    if (finishedRef.current) return;
    const id = setTimeout(() => {
      if (finishedRef.current) return;
      if (round >= rounds.length - 1) { finish(); return; }
      setRound((value) => value + 1);
    }, won ? 750 : 1300);
    timers.current.push(id);
  }, [round, rounds.length, finish]);

  const guess = useCallback((letter) => {
    if (answeredRef.current || guessed.includes(letter) || !secret) return;
    interactedRef.current = true;
    const nextGuessed = [...guessed, letter];
    setGuessed(nextGuessed);
    const isInWord = foldedSecret.includes(letter);
    const nextWrong = wrong + (isInWord ? 0 : 1);
    const won = secret.split('').every((char) => !/[a-zäöüß]/i.test(char)
      || nextGuessed.some((guess) => fold(char).includes(guess)));

    if (won) {
      answeredRef.current = true;
      correctRef.current += 1;
      setCorrect(correctRef.current);
      streakRef.current += 1;
      haptic(14);
      setNote('So‘z topildi!');
      if (streakRef.current >= 3) { confetti(18); setNote('Uchta so‘z ketma-ket! Ajoyib!'); }
      setRevealed(true);
      moveOn(true);
      return;
    }

    answeredRef.current = false;
    if (!isInWord) {
      haptic(45);
      if (nextWrong === 3) setNote(`Maslahat: ${item?.uzbek || ''}`);
      else if (nextWrong >= MAX_WRONG) {
        setNote(`To‘g‘ri so‘z: ${secret}`);
        setRevealed(true);
        answeredRef.current = true;
        streakRef.current = 0;
        moveOn(false);
      } else {
        setNote('Bu harf yo‘q');
      }
    } else {
      haptic(10);
      setNote('To‘g‘ri harf!');
    }
  }, [guessed, secret, foldedSecret, wrong, item, moveOn]);

  useEffect(() => {
    const onKey = (event) => {
      if (!/^[a-z]$/i.test(event.key)) return;
      const letter = event.key.toLowerCase();
      if (guessed.includes(letter)) return;
      event.preventDefault();
      guess(letter);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guessed, guess]);

  if (!item) return <div className="game-stage"><p className="muted">So‘zlar tugadi.</p></div>;

  const display = secret.split('').map((char, index) => (
    <span key={`${index}-${char}`} className="tile" style={{ minWidth: 42, background: revealed || charRevealed(char) ? 'var(--yellow)' : 'var(--paper-2)' }}>
      {revealed || charRevealed(char) ? char : '·'}
    </span>
  ));

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip">So‘z {round + 1} / {rounds.length}</span>
          <span className="stat-chip hearts">{'♥'.repeat(Math.max(0, MAX_WRONG - wrong))}</span>
          <span className="stat-chip">{correct} ta topildi</span>
        </div>
        <span className="small muted">{wrong} ta xato</span>
      </div>
      <div className="game-stage" style={{ gap: 16 }}>
        <div className="hangman-figure" style={{ fontSize: 'clamp(.8rem, 2vw, 1.05rem)', margin: '0 auto' }} aria-hidden="true">
          {STAGES[Math.min(MAX_WRONG, wrong)]}
        </div>
        <div className="row row-wrap" style={{ justifyContent: 'center', gap: 7 }} aria-label="Topiladigan so‘z">{display}</div>
        {wrong >= 3 && !revealed && (
          <span className="pill"><Lightbulb size={13} /> Maslahat: {item.uzbek}</span>
        )}
        {note && <span className="pill">{note}</span>}
        {revealed && <span className="pill">{item.uzbek}</span>}
        <div className="alphabet" style={{ maxWidth: 560, margin: '0 auto' }}>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              onClick={() => guess(letter)}
              disabled={guessed.includes(letter) || revealed}
              className={guessed.includes(letter) && !foldedSecret.includes(letter) ? 'wrong-letter' : undefined}
              style={guessed.includes(letter) && !foldedSecret.includes(letter) ? { color: 'var(--die)', borderColor: 'var(--die)' } : undefined}
              aria-label={`${letter.toUpperCase()} harfini taxmin qilish`}
            >
              {letter.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}><Heart size={12} /> 6 ta xato qilishga ruxsat. Klaviatura harflari ham ishlaydi.</p>
      </div>
    </div>
  );
}
