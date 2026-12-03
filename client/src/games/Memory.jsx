import { useEffect, useRef, useState } from 'react';
import { Clock3, Move, Sparkles } from 'lucide-react';
import { confetti, haptic, shuffle, speak } from '../lib/utils';

const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

function makeDeck(list, pairCount) {
  const source = Array.isArray(list) && list.length ? list : [{ id: 0, german: 'der Hund', uzbek: 'it' }];
  const picked = [];
  const rotated = shuffle(source);
  while (picked.length < pairCount) picked.push(...rotated);
  return shuffle(picked.slice(0, pairCount).flatMap((word, index) => [
    { uid: `${index}-de`, id: `${word.id}-${index}`, text: word.german, side: 'de', word },
    { uid: `${index}-uz`, id: `${word.id}-${index}`, text: word.uzbek, side: 'uz', word },
  ]));
}

export default function Memory({ words, onFinish, sound }) {
  const [pairs, setPairs] = useState(6);
  const [started, setStarted] = useState(false);
  const [cards, setCards] = useState([]);
  const [open, setOpen] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState('');
  const timers = useRef([]);
  const finishedRef = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!started || finishedRef.current) return undefined;
    const id = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [started]);

  const start = (count) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    finishedRef.current = false;
    setPairs(count);
    setCards(makeDeck(words, count));
    setOpen([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);
    setNote('');
    setStarted(true);
  };

  const flip = (card) => {
    if (!started || finishedRef.current || open.length >= 2 || open.includes(card.uid) || matched.includes(card.id)) return;
    if (card.side === 'de') say(card.text, sound);
    const next = [...open, card.uid];
    setOpen(next);
    if (next.length < 2) return;

    setMoves((value) => value + 1);
    const first = cards.find((item) => item.uid === next[0]);
    const second = cards.find((item) => item.uid === next[1]);
    const isMatch = first?.id === second?.id;

    if (isMatch) {
      haptic(14);
      setNote('Juftlik topildi!');
      const newMatched = [...matched, first.id];
      setMatched(newMatched);
      setOpen([]);
      if (newMatched.length === pairs) {
        confetti(28);
        const id = setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const efficiency = Math.max(0.4, pairs / Math.max(moves + 1, pairs));
          onFinish({ score: clamp(1000 * efficiency), correct: newMatched.length, total: pairs });
        }, 650);
        timers.current.push(id);
      }
    } else {
      haptic(45);
      setNote('Mos kelmadi, yana urinib ko‘ring');
      const id = setTimeout(() => setOpen([]), 850);
      timers.current.push(id);
    }
  };

  if (!started) {
    return (
      <div className="game-shell">
        <div className="game-stage">
          <span className="upper" style={{ color: 'var(--coral)' }}>Juftlikni top</span>
          <h2 style={{ margin: 0 }}>Qancha juftlik xohlaysiz?</h2>
          <p className="muted" style={{ margin: '0 auto', maxWidth: '46ch' }}>
            Nemis so‘zi va uning o‘zbekcha ma‘nosini juftlash. Ko‘proq juftlik — ko‘proq ball.
          </p>
          <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            {[4, 6, 8].map((count) => (
              <button key={count} className={`btn btn-lg${count === 6 ? ' btn-primary' : ' btn-ghost'}`} onClick={() => start(count)}>
                {count} juftlik
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip"><Move size={14} /> Harakat: {moves}</span>
          <span className="stat-chip"><Clock3 size={14} /> {seconds} soniya</span>
          <span className="stat-chip"><Sparkles size={14} /> {matched.length} / {pairs}</span>
        </div>
        <span className="small muted">So‘zga bosing</span>
      </div>
      <div className="game-stage">
        {note && <span className="pill">{note}</span>}
        <div className="memory-grid">
          {cards.map((card) => {
            const revealed = open.includes(card.uid) || matched.includes(card.id);
            return (
              <button
                key={card.uid}
                className={`memory-card${revealed ? ' flipped' : ''}${matched.includes(card.id) ? ' matched' : ''}`}
                style={{ transform: 'none', fontSize: card.text.length > 16 ? '.7rem' : undefined }}
                onClick={() => flip(card)}
                aria-label={revealed ? card.text : 'Yopiq karta'}
              >
                {revealed ? card.text : '?'}
              </button>
            );
          })}
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn btn-sm btn-ghost" onClick={() => start(pairs)}>Qaytadan aralashtirish</button>
        </div>
      </div>
    </div>
  );
}
