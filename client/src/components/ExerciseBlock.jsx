/** Universal auto-checked exercise renderer for grammar lessons and test parts. */
import { useMemo } from 'react';
import { Check, RotateCcw, Volume2 } from 'lucide-react';
import TutorButton from './TutorButton';
import { fold, speak } from '../lib/utils';

const asArray = (value) => (Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value]);

export function isCorrect(exercise, value) {
  const answer = exercise.answer ?? exercise.correct_answer;
  const type = exercise.type;
  if (type === 'mcq') return Number(value) === Number(answer);
  if (type === 'true_false') return String(value) === String(answer);
  if (type === 'ordering') {
    const given = asArray(value).map(fold);
    const expected = asArray(answer).map(fold);
    return given.length === expected.length && given.every((item, index) => item === expected[index]);
  }
  if (type === 'matching') {
    const expected = answer && typeof answer === 'object' ? answer : {};
    const given = value && typeof value === 'object' ? value : {};
    const keys = Object.keys(expected);
    return keys.length > 0 && keys.every((key) => fold(given[key]) === fold(expected[key]));
  }
  if (type === 'error_spotting') {
    const expected = answer && typeof answer === 'object' ? answer : {};
    const given = value && typeof value === 'object' ? value : {};
    return Number(given.index) === Number(expected.index)
      && (!expected.correction || fold(given.correction) === fold(expected.correction));
  }
  if (type === 'writing') return String(value || '').trim().split(/\s+/).filter(Boolean).length >= Number(exercise.data?.min_words || 40);
  if (type === 'speaking') {
    const checked = asArray(value?.checked || value).filter(Boolean);
    return checked.length >= Number(answer?.min_items || exercise.data?.checklist?.length || 2);
  }
  const targets = asArray(answer).map(fold);
  return targets.includes(fold(value));
}

export default function ExerciseBlock({ exercise, index, value, onChange, checked, result, showAnswer, disabled, level = 'A1.1', tutor = true }) {
  const data = exercise.data || {};
  const options = data.options || [];
  const sentenceWords = useMemo(() => String(data.sentence || '').trim().split(/\s+/).filter(Boolean), [data.sentence]);
  const state = checked ? (result ?? isCorrect(exercise, value)) : null;

  const footer = checked ? (
    <div className={`exercise-feedback ${state ? 'ok' : 'bad'}`}>
      <strong>{state ? 'To‘g‘ri!' : 'Xato.'}</strong>
      {!state && showAnswer && (
        <span className="muted">
          {' '}To‘g‘ri javob: {Array.isArray(exercise.answer) ? exercise.answer.join(' / ') : exercise.type === 'mcq' ? options[exercise.answer] : exercise.type === 'true_false' ? (exercise.answer ? 'To‘g‘ri' : 'Noto‘g‘ri') : typeof exercise.answer === 'object' ? JSON.stringify(exercise.answer) : String(exercise.answer ?? '')}
        </span>
      )}
      {exercise.explanation && <p style={{ margin: '6px 0 0' }}>{exercise.explanation}</p>}
      {!state && tutor && (
        <div style={{ marginTop: 8 }}>
          <TutorButton level={level} question={exercise.prompt} context={exercise.explanation || ''} small />
        </div>
      )}
    </div>
  ) : null;

  let body = null;
  if (exercise.type === 'mcq') {
    body = (
      <div className="exercise-options">
        {options.map((option, optionIndex) => (
          <button
            type="button" key={option}
            className={`option${Number(value) === optionIndex ? ' selected' : ''}${checked && Number(exercise.answer) === optionIndex ? ' correct' : ''}${checked && Number(value) === optionIndex && Number(value) !== Number(exercise.answer) ? ' wrong' : ''}`}
            onClick={() => !disabled && onChange(optionIndex)}
          >
            <span className="option-key">{String.fromCharCode(65 + optionIndex)}</span>{option}
          </button>
        ))}
      </div>
    );
  } else if (exercise.type === 'true_false') {
    body = (
      <div className="row" style={{ gap: 10 }}>
        {[['To‘g‘ri', true], ['Noto‘g‘ri', false]].map(([label, bool]) => (
          <button type="button" key={label} className={`option${value === bool ? ' selected' : ''}`} onClick={() => !disabled && onChange(bool)}>{label}</button>
        ))}
      </div>
    );
  } else if (exercise.type === 'ordering') {
    const picked = asArray(value);
    const pool = (data.items || []).filter((item) => !picked.includes(item));
    body = (
      <div className="stack" style={{ gap: 10 }}>
        <div className="ordering-line">
          {picked.length ? picked.map((item, itemIndex) => (
            <button type="button" key={`${item}-${itemIndex}`} className="chip" onClick={() => !disabled && onChange(picked.filter((_, i) => i !== itemIndex))}>{item}</button>
          )) : <span className="muted">So‘zlarni tartib bilan bosing</span>}
          {picked.length > 0 && !disabled && <button type="button" className="chip chip-ghost" onClick={() => onChange([])}><RotateCcw size={13} /> Tozalash</button>}
        </div>
        <div className="ordering-line">
          {pool.map((item) => <button type="button" key={item} className="chip" onClick={() => !disabled && onChange([...picked, item])}>{item}</button>)}
        </div>
      </div>
    );
  } else if (exercise.type === 'matching') {
    const given = value && typeof value === 'object' ? value : {};
    body = (
      <div className="stack" style={{ gap: 8 }}>
        {(data.left || []).map((left) => (
          <label key={left} className="matching-row">
            <span>{left}</span>
            <select value={given[left] || ''} disabled={disabled} onChange={(event) => onChange({ ...given, [left]: event.target.value })}>
              <option value="">tanlang…</option>
              {(data.right || []).map((right) => <option key={right} value={right}>{right}</option>)}
            </select>
          </label>
        ))}
      </div>
    );
  } else if (exercise.type === 'error_spotting') {
    const given = value && typeof value === 'object' ? value : {};
    body = (
      <div className="stack" style={{ gap: 10 }}>
        <div className="ordering-line">
          {sentenceWords.map((word, wordIndex) => (
            <button type="button" key={`${word}-${wordIndex}`} className={`chip${Number(given.index) === wordIndex ? ' selected' : ''}`} onClick={() => !disabled && onChange({ ...given, index: wordIndex })}>{word}</button>
          ))}
          <button type="button" className={`chip${Number(given.index) === -1 ? ' selected' : ''}`} onClick={() => !disabled && onChange({ ...given, index: -1 })}>Xato yo‘q</button>
        </div>
        <input className="input" placeholder="To‘g‘ri variant (agar xato bo‘lsa)" value={given.correction || ''} disabled={disabled} onChange={(event) => onChange({ ...given, correction: event.target.value })} />
      </div>
    );
  } else if (exercise.type === 'writing') {
    const words = String(value || '').trim().split(/\s+/).filter(Boolean).length;
    const min = Number(data.min_words || 40);
    body = (
      <div className="stack" style={{ gap: 6 }}>
        <textarea className="input" rows={7} disabled={disabled} value={value || ''} placeholder="Javobingizni nemis tilida yozing…" onChange={(event) => onChange(event.target.value)} />
        <span className="small muted">{words} / {min} so‘z</span>
      </div>
    );
  } else if (exercise.type === 'speaking') {
    const checkedItems = asArray(value?.checked || value);
    body = (
      <div className="stack" style={{ gap: 8 }}>
        <p className="muted" style={{ margin: 0 }}>{exercise.prompt}</p>
        {(data.checklist || ['To‘liq gap bilan javob berdim', 'Kamida bitta savol berdim']).map((item, itemIndex) => (
          <label key={item} className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={Boolean(checkedItems[itemIndex])} disabled={disabled}
              onChange={(event) => {
                const next = [...checkedItems];
                next[itemIndex] = event.target.checked;
                onChange({ checked: next });
              }} />
            <span>{item}</span>
          </label>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="row" style={{ gap: 8 }}>
        <input className="input" disabled={disabled} value={value || ''} placeholder={data.hint || 'javob…'} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
        {data.hint && <span className="pill">{data.hint}</span>}
      </div>
    );
  }

  return (
    <article className={`exercise-card${checked ? (state ? ' is-ok' : ' is-bad') : ''}`}>
      <div className="spread" style={{ alignItems: 'flex-start', gap: 12 }}>
        <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
          <span className="exercise-num">{index + 1}</span>
          <div>
            <p className="exercise-prompt">{exercise.prompt}</p>
            {data.hint && exercise.type !== 'gap_fill' && <span className="pill">{data.hint}</span>}
          </div>
        </div>
        {exercise.type !== 'speaking' && (
          <button type="button" className="icon-btn" title="Talaffuz" onClick={() => speak(data.sentence || exercise.prompt)}><Volume2 size={16} /></button>
        )}
      </div>
      <div style={{ marginTop: 12 }}>{body}</div>
      {footer}
      {checked && state && <span className="visually-hidden"><Check size={12} /> to‘g‘ri</span>}
    </article>
  );
}
