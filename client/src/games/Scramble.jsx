import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Lightbulb, SkipForward, Sparkles } from 'lucide-react';
import { confetti, fold, foldAe, haptic, shuffle, speak } from '../lib/utils';

const ROUNDS = 8;
const EXTRA = ['ä', 'ö', 'ü', 'ß'];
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
  const usable = pool(list, ROUNDS).map((word) => {
    const lemma = String(word.lemma || word.german || '').replace(/^(der|die|das)\s+/i, '').trim();
    return { ...word, target: lemma };
  }).filter((word) => word.target.length >= 3 && word.target.length <= 16);
  return usable.length ? usable : pool(list, ROUNDS).map((word, index) => ({ ...word, target: `wort${index + 1}` }));
}

export default function Scramble({ words, onFinish, sound }) {
  const rounds = useMemo(() => buildRounds(words), [words]);
  const [round, setRound] = useState(0);
  const [available, setAvailable] = useState([]);
  const [built, setBuilt] = useState('');
  const [note, setNote] = useState('');
  const [hints, setHints] = useState(0);
  const [correct, setCorrect] = useState(0);
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const correctRef = useRef(0);
  const hintRef = useRef(0);
  const streakRef = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const item = rounds[round];
  const target = item?.target || '';

  useEffect(() => {
    if (!target) return;
    setAvailable(shuffle(target.split('')).map((char, position) => ({ uid: `${round}-${position}`, char })));
    setBuilt('');
    setNote('');
    answeredRef.current = false;
  }, [round, target]);

  useEffect(() => {
    if (interactedRef.current && sound && item) say(item.word?.german || item.german, true);
  }, [round, sound, item]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish({
      score: clamp((correctRef.current / rounds.length) * 1000 - hintRef.current * 8),
      correct: correctRef.current,
      total: rounds.length,
    });
  }, [onFinish, rounds.length]);

  const advance = useCallback((wasCorrect) => {
    if (finishedRef.current) return;
    if (!wasCorrect) { streakRef.current = 0; setNote(`To‘g‘ri so‘z: ${target}`); }
    const id = setTimeout(() => {
      if (finishedRef.current) return;
      if (round >= rounds.length - 1) { finish(); return; }
      setRound((value) => value + 1);
    }, wasCorrect ? 600 : 1100);
    timers.current.push(id);
  }, [round, rounds.length, target, finish]);

  const same = (a, b) => fold(a) === fold(b) || foldAe(a) === foldAe(b);

  useEffect(() => {
    if (!target || answeredRef.current || !built) return;
    if (foldAe(built).length <= foldAe(target).length && same(built, target) && built.length === target.length) {
      answeredRef.current = true;
      interactedRef.current = true;
      correctRef.current += 1;
      setCorrect(correctRef.current);
      streakRef.current += 1;
      haptic(14);
      setNote('To‘g‘ri yig‘dingiz!');
      if (streakRef.current >= 3) { confetti(16); setNote('Uchta so‘z ketma-ket! Ajoyib!'); }
      advance(true);
    }
  }, [built, target, advance]);

  const pick = (uid) => {
    if (answeredRef.current) return;
    const tile = available.find((item) => item.uid === uid);
    if (!tile) return;
    interactedRef.current = true;
    setAvailable((items) => items.filter((entry) => entry.uid !== uid));
    setBuilt((value) => value + tile.char);
  };

  const undo = () => {
    if (answeredRef.current || !built) return;
    interactedRef.current = true;
    const last = built.slice(-1);
    setBuilt(built.slice(0, -1));
    setAvailable((items) => [...items, { uid: `back-${Date.now()}-${Math.random()}`, char: last }]);
  };

  const hint = () => {
    if (answeredRef.current || built.length >= target.length) return;
    interactedRef.current = true;
    const letter = target[built.length];
    const tileIndex = available.findIndex((tile) => same(tile.char, letter));
    if (tileIndex >= 0) setAvailable((items) => items.filter((_, position) => position !== tileIndex));
    setBuilt((value) => value + letter);
    setHints((value) => value + 1);
    hintRef.current += 1;
    haptic(10);
  };

  const skip = () => {
    if (answeredRef.current) return;
    answeredRef.current = true;
    interactedRef.current = true;
    haptic(45);
    advance(false);
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Backspace') { event.preventDefault(); undo(); return; }
      if (event.key === 'Enter') { skip(); return; }
      if (!/^[a-zäöüß]$/i.test(event.key)) return;
      const tile = available.find((entry) => same(entry.char, event.key));
      if (tile) { event.preventDefault(); pick(tile.uid); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!item) return <div className="game-stage"><p className="muted">So‘zlar tugadi.</p></div>;

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip">So‘z {round + 1} / {rounds.length}</span>
          <span className="stat-chip"><Sparkles size={14} /> {correct} ta yig‘ildi</span>
          <span className="stat-chip"><Lightbulb size={14} /> {hints} maslahat</span>
        </div>
        <span className="small muted">Harflarga bosing yoki klaviatura tugmalaridan foydalaning</span>
      </div>
      <div className="game-stage">
        <span className="upper muted">Topishmoq</span>
        <div className="question-word" style={{ fontSize: 'clamp(1.4rem, 3vw, 2.2rem)' }}>{item.uzbek || item.word?.uzbek}</div>
        <div
          className="row row-wrap"
          style={{ justifyContent: 'center', minHeight: 62, padding: 10, border: '2px dashed var(--line)', borderRadius: 14, margin: '0 auto', maxWidth: 520 }}
          aria-label="Yig‘ilgan so‘z"
        >
          {built ? built.split('').map((char, position) => (
            <span key={`${position}-${char}`} className="tile" style={{ background: 'var(--yellow)' }}>{char}</span>
          )) : <span className="muted">Bu yerga harflarni qo‘ying…</span>}
        </div>
        <div className="row row-wrap" style={{ justifyContent: 'center' }}>
          {available.map((tile) => (
            <button key={tile.uid} className="tile" onClick={() => pick(tile.uid)} disabled={answeredRef.current}>{tile.char}</button>
          ))}
        </div>
        <div className="row row-wrap" style={{ justifyContent: 'center' }}>
          <span className="tiny muted">Qo‘shimcha harflar:</span>
          {EXTRA.map((char) => (
            <button
              key={char}
              className="tile"
              style={{ minWidth: 42, background: 'var(--paper)' }}
              onClick={() => {
                interactedRef.current = true;
                setBuilt((value) => value + char);
              }}
              disabled={answeredRef.current}
            >
              {char}
            </button>
          ))}
        </div>
        {note && <span className="pill">{note}</span>}
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-ghost" onClick={undo}><Delete size={15} /> Orqaga</button>
          <button className="btn btn-sm btn-ghost" onClick={hint}><Lightbulb size={15} /> Maslahat</button>
          <button className="btn btn-sm btn-ghost" onClick={skip}><SkipForward size={15} /> O‘tkazish</button>
        </div>
      </div>
    </div>
  );
}
