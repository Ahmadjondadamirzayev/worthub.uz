import { Link } from 'react-router-dom';
import { Check, Copy, Heart, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { articleClass, copyText, haptic, speak } from '../lib/utils';

/** Shared dictionary word representation used on many pages. */
export default function WordCard({ word, view = 'list', compact = false }) {
  const { favorites, toggleFavorite, notify, progress } = useApp();
  const favorite = favorites.includes(Number(word.id));
  const learned = progress[word.id]?.status === 'known';
  const article = word.article ? <span className={articleClass(word.article)}>{word.article}</span> : null;

  const actions = (
    <div className="word-actions">
      <button className="icon-btn" aria-label={`${word.german} talaffuzi`} title="Talaffuz" onClick={() => { speak(word.german); haptic(); }}>
        <Volume2 size={17} />
      </button>
      <button className="icon-btn" aria-label="Nusxalash" title="Nusxalash" onClick={async () => { await copyText(`${word.german} — ${word.uzbek}`); notify('Nusxalandi'); }}>
        <Copy size={16} />
      </button>
      <button className={`icon-btn${favorite ? ' active' : ''}`} aria-label="Sevimlilar" aria-pressed={favorite} title="Sevimlilar" onClick={() => toggleFavorite(word.id)}>
        <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
      </button>
      {learned && <span className="pill" title="Bilaman"><Check size={13} /> Bilaman</span>}
    </div>
  );

  if (view === 'grid') {
    return (
      <article className="word-grid-item">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="kind-chip">{kindLabel(word.kind)}</span>
          {learned && <span className="pill" style={{ color: 'var(--das)' }}><Check size={12} /> Bilaman</span>}
        </div>
        <Link to={`/soz/${word.id}`} className="word-de">
          {article}<strong>{word.lemma || word.german}</strong>
        </Link>
        {word.plural_ending && <span className="plural">Plural: {word.plural_ending}</span>}
        <div className="word-uz">{word.uzbek}</div>
        {!compact && actions}
      </article>
    );
  }

  return (
    <article className="word-row">
      <div>
        <Link to={`/soz/${word.id}`} className="word-de">
          {article}<strong>{word.lemma || word.german}</strong>
          {word.plural_ending && <span className="plural">, {word.plural_ending}</span>}
        </Link>
        {!compact && <div className="kind-chip" style={{ marginTop: 4 }}>{kindLabel(word.kind)}</div>}
      </div>
      <div className="word-uz">{word.uzbek}</div>
      {actions}
    </article>
  );
}

export function kindLabel(kind) {
  return ({
    noun: 'Ot', verb: 'Fe’l', adjective: 'Sifat', phrase: 'Ibora', other: 'Boshqa',
  })[kind] || 'So‘z';
}
