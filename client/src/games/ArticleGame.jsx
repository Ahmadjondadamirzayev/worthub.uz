import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Timer } from 'lucide-react';
import { articleClass, haptic, shuffle, speak } from '../lib/utils';

const ROUNDS = 12;
const ARTICLES = ['der', 'die', 'das'];
const say = (text, enabled) => {
  if (!enabled) return;
  try { speak(text); } catch { /* audio is optional */ }
};
const clamp = (value) => Math.max(0, Math.min(1000, Math.round(value)));

function detectArticle(value) {
  const first = String(value || '').trim().toLowerCase().split(/\s+/)[0];
  return ARTICLES.includes(first) ? first : null;
}

function buildRounds(list) {
  const source = Array.isArray(list) && list.length ? list : [{ id: 0, german: 'der Hund', lemma: 'Hund', article: 'der', kind: 'noun' }];
  const nouns = source.filter((word) => detectArticle(word.article) || detectArticle(word.german));
  const usable = nouns.length ? nouns : source;
  const picked = [];
  const rotated = shuffle(usable);
  while (picked.length < ROUNDS) picked.push(...rotated);
  return picked.slice(0, ROUNDS).map((word, index) => {
    const article = detectArticle(word.article) || detectArticle(word.german) || ARTICLES[index % 3];
    const lemma = String(word.lemma || word.german || 'So‘z').replace(/^(der|die|das)\s+/i, '');
    return { word, article, display: `${article} ${lemma}` };
  });
}

const STAGES = [
  '  +----+\n  |    |\n       |\n       |\n       |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n       |\n       |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n  |    |\n       |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n /|    |\n       |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n /|\\   |\n       |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n /|\\   |\n /     |\n       |\n =========',
  '  +----+\n  |    |\n  O    |\n /|\\   |\n / \\   |\n       |\n =========',
];

export default function ArticleGame({ words, onFinish, sound }) {
  const rounds = useMemo(() => buildRounds(words), [words]);
  const [round, setRound] = useState(0);
  const [lives, setLives] = useState(3);
  const [correct, setCorrect] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [note, setNote] = useState('');
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const interactedRef = useRef(false);
  const livesRef = useRef(3);
  const correctRef = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ score: clamp((correctRef.current / ROUNDS) * 1000), correct: correctRef.current, total: ROUNDS });
  }, [onFinish]);

  const item = rounds[round];
  const delay = Math.max(1500, 4200 - round * 190);
  const wrongGuesses = lives < 3;

  const resolve = useCallback((article) => {
    if (answeredRef.current || finishedRef.current || !item) return;
    answeredRef.current = true;
    interactedRef.current = true;
    const right = article === item.article;
    setChosen(article);
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      haptic(12);
      setNote('To‘g‘ri!');
      if (correctRef.current % 4 === 0) { haptic(30); setNote('Ajoyib seriesiz!'); }
    } else {
      livesRef.current = Math.max(0, livesRef.current - 1);
      setLives(livesRef.current);
      haptic(45);
      setNote(`To‘g‘ri javob: ${item.article}`);
    }
    const id = setTimeout(() => {
      if (finishedRef.current) return;
      if (livesRef.current <= 0 || round >= rounds.length - 1) { finish(); return; }
      setRound((value) => value + 1);
      setChosen(null);
      setNote('');
      answeredRef.current = false;
    }, 720);
    timers.current.push(id);
  }, [item, round, rounds.length, finish]);

  useEffect(() => {
    if (finishedRef.current) return undefined;
    const id = setTimeout(() => resolve(null), delay);
    return () => clearTimeout(id);
  }, [round, delay, resolve]);

  useEffect(() => {
    if (interactedRef.current && sound && item) say(item.word.german, true);
  }, [round, sound, item]);

  useEffect(() => {
    const onKey = (event) => {
      const position = ['1', '2', '3'].indexOf(event.key);
      if (position < 0 || chosen !== null) return;
      event.preventDefault();
      resolve(ARTICLES[position]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chosen, resolve]);

  if (!item) return <div className="game-stage"><p className="muted">So‘zlar tugadi.</p></div>;

  return (
    <div className="game-shell">
      <div className="game-topbar">
        <div className="row">
          <span className="stat-chip"> Bosqich {round + 1} / {ROUNDS}</span>
          <span className="stat-chip hearts">{'♥'.repeat(lives)}{'♡'.repeat(3 - lives)}</span>
          <span className="stat-chip"><Timer size={14} /> {(delay / 1000).toFixed(1)} s</span>
          <span className="stat-chip">{correct} ta to‘g‘ri</span>
        </div>
        {round % 3 === 2 && <span className="pill" style={{ borderColor: 'var(--coral)', color: 'var(--coral)' }}>Tezlashtirilgan bosqich</span>}
      </div>
      <div className="game-stage" style={{ gap: 12 }}>
        <div style={{ height: 8, width: '100%', border: '1.5px solid var(--line)', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
          <motion.div
            key={round}
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: delay / 1000, ease: 'linear' }}
            style={{ height: '100%', background: 'var(--coral)' }}
          />
        </div>
        <span className="upper muted">Qaysi artikl?</span>
        <motion.div
          key={`word-${round}`}
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: [0, 34], opacity: 1 }}
          transition={{ duration: delay / 1000, ease: 'linear' }}
          className="question-word"
        >
          {item.display.replace(/^(der|die|das)\s+/, '')}
        </motion.div>
        <div className="hangman-figure" aria-hidden="true" style={{ margin: '0 auto', color: wrongGuesses ? 'var(--coral)' : 'var(--muted)' }}>
          {STAGES[3 - lives]}
        </div>
        {note && <span className="pill">{note}</span>}
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          {ARTICLES.map((article, position) => (
            <button
              key={article}
              className={`btn btn-lg${chosen === article ? (article === item.article ? ' btn-teal' : ' btn-ghost') : ' btn-ghost'}`}
              style={{ minWidth: 110 }}
              disabled={chosen !== null}
              onClick={() => resolve(article)}
            >
              <span className={articleClass(article)}>{article}</span>
              <span className="tiny muted">{position + 1}</span>
            </button>
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}>1, 2, 3 tugmalari bilan ham javob berishingiz mumkin.</p>
      </div>
    </div>
  );
}
