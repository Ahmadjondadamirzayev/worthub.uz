import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, Heart, Keyboard, Timer, Zap } from 'lucide-react';
import { confetti, fold, foldAe, haptic, shuffle, speak } from '../lib/utils';

const WAVES = 5;
const BOTTOM = 338;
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

function makeWave(list, wave, mode) {
  const boss = wave % 3 === 2;
  const count = boss ? 7 : 5 + (wave % 2);
  const speed = (26 + wave * 11) * (boss ? 1.35 : 1);
  return pool(list, count).map((word, index) => ({
    uid: `${wave}-${index}-${word.id}`,
    word,
    label: mode === 'de-uz' ? word.german : word.uzbek,
    target: mode === 'de-uz' ? word.uzbek : word.german,
    y: -42 - index * 52,
    x: 4 + ((index * 19 + wave * 13) % 72),
    speed,
  }));
}

export default function WordRain({ words, onFinish, sound }) {
  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState('de-uz');
  const [wave, setWave] = useState(0);
  const [falling, setFalling] = useState([]);
  const [lives, setLives] = useState(3);
  const [correct, setCorrect] = useState(0);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const fallingRef = useRef([]);
  const livesRef = useRef(3);
  const correctRef = useRef(0);
  const totalRef = useRef(0);
  const finishedRef = useRef(false);
  const clearedRef = useRef(false);
  const interactedRef = useRef(false);
  const inputRef = useRef(null);
  const soundRef = useRef(sound);
  const timers = useRef([]);

  useEffect(() => { soundRef.current = sound; }, [sound]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const total = Math.max(1, totalRef.current);
    onFinish({ score: clamp((correctRef.current / total) * 1000), correct: correctRef.current, total });
  }, [onFinish]);

  const completeWave = useCallback(() => {
    if (clearedRef.current || finishedRef.current) return;
    clearedRef.current = true;
    if (wave % 3 === 2) { confetti(20); setNote('Boss to‘lqini yengildi!'); }
    const id = setTimeout(() => {
      if (finishedRef.current) return;
      if (wave + 1 >= WAVES) finish();
      else setWave((value) => value + 1);
    }, 480);
    timers.current.push(id);
  }, [wave, finish]);

  useEffect(() => {
    if (!started || finishedRef.current) return;
    const items = makeWave(words, wave, mode);
    fallingRef.current = items;
    setFalling(items);
    totalRef.current += items.length;
    clearedRef.current = false;
    setNote(wave % 3 === 2 ? 'Boss to‘lqini! Tezroq yozing!' : '');
    interactedRef.current = true;
    if (soundRef.current && wave > 0) say(items[0]?.word?.german, true);
    inputRef.current?.focus();
  }, [started, wave, mode, words]);

  useEffect(() => {
    if (!started) return undefined;
    let frame = 0;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      if (!finishedRef.current) {
        if (fallingRef.current.length) {
          const missed = [];
          const next = [];
          for (const item of fallingRef.current) {
            const y = item.y + item.speed * dt;
            if (y > BOTTOM) missed.push(item);
            else next.push({ ...item, y });
          }
          fallingRef.current = next;
          setFalling(next);

          if (missed.length) {
            livesRef.current = Math.max(0, livesRef.current - missed.length);
            setLives(livesRef.current);
            haptic(45);
            setNote(`${missed.length} ta so‘z ushlanmay qoldi`);
            if (livesRef.current <= 0) { finish(); return; }
          }
        }
        if (fallingRef.current.length === 0) completeWave();
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started, completeWave, finish]);

  const submit = (event) => {
    event.preventDefault();
    if (!started || finishedRef.current) return;
    const value = String(typed || '').trim();
    if (!value) return;
    const found = fallingRef.current.find((item) => fold(item.target) === fold(value) || foldAe(item.target) === foldAe(value));
    if (!found) {
      haptic(45);
      setNote('Noto‘g‘ri — yana urinib ko‘ring');
      setTyped('');
      inputRef.current?.focus();
      return;
    }
    const next = fallingRef.current.filter((item) => item.uid !== found.uid);
    fallingRef.current = next;
    setFalling(next);
    correctRef.current += 1;
    setCorrect(correctRef.current);
    haptic(12);
    setNote('To‘g‘ri!');
    setTyped('');
    if (sound) say(found.word.german, true);
    inputRef.current?.focus();
    if (next.length === 0) completeWave();
  };

  if (!started) {
    return (
      <div className="game-shell">
        <div className="game-stage">
          <CloudRain size={40} style={{ color: 'var(--teal)' }} />
          <h2 style={{ margin: 0 }}>So‘z yomg‘iri</h2>
          <p className="muted" style={{ margin: '0 auto', maxWidth: '50ch' }}>
            Tushayotgan so‘zlarning tarjimasini yozib ushlang. uchtadan ko‘p so‘z pastga tushsa, o‘yin tugaydi.
          </p>
          <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            {[['de-uz', 'Nemisdan o‘zbekchaga'], ['uz-de', 'O‘zbekchadan nemischaga']].map(([value, label]) => (
              <button
                key={value}
                className={`btn${mode === value ? ' btn-primary' : ' btn-ghost'}`}
                onClick={() => setMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="btn btn-lg btn-teal" onClick={() => {
            setStarted(true);
            timers.current.push(setTimeout(() => inputRef.current?.focus(), 0));
          }}>
            <Keyboard size={17} /> Boshlash
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip"><CloudRain size={14} /> To‘lqin {wave + 1} / {WAVES}</span>
          <span className="stat-chip hearts">{'♥'.repeat(lives)}</span>
          <span className="stat-chip"><Zap size={14} /> {correct} ta ushlandi</span>
          <span className="stat-chip"><Timer size={14} /> {mode === 'de-uz' ? 'DE → UZ' : 'UZ → DE'}</span>
        </div>
        {wave % 3 === 2 && <span className="pill" style={{ borderColor: 'var(--coral)', color: 'var(--coral)' }}>Boss to‘lqini</span>}
      </div>
      <div className="game-stage" style={{ gap: 14 }}>
        <div className="rain-field">
          {falling.map((item) => (
            <span
              key={item.uid}
              className="rain-word"
              style={{ top: Math.max(0, item.y), left: `${item.x}%`, whiteSpace: 'nowrap', fontSize: item.label.length > 16 ? '.8rem' : undefined }}
            >
              {item.label}
            </span>
          ))}
        </div>
        {note && <span className="pill">{note}</span>}
        <form onSubmit={submit} className="row" style={{ justifyContent: 'center', width: '100%' }}>
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={mode === 'de-uz' ? 'O‘zbekcha tarjimasini yozing…' : 'Nemis so‘zini yozing…'}
            aria-label="Javob yozish"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck="false"
            style={{ maxWidth: 420, minHeight: 48, textAlign: 'center' }}
          />
          <button className="btn btn-primary" type="submit" disabled={!typed.trim()}>Yuborish</button>
        </form>
        <p className="small muted" style={{ margin: 0 }}><Heart size={12} /> So‘z pastga tushishidan oldin Enter tugmasini bosing.</p>
      </div>
    </div>
  );
}
