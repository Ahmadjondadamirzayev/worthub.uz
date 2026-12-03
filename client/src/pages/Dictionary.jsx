import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, RotateCcw, Search, X } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, WordSkeleton } from '../components/States';
import WordCard from '../components/WordCard';
import { t } from '../i18n';
import { formatNumber, useDebounced } from '../lib/utils';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const PAGE_SIZE = 24;

const KIND_OPTIONS = [
  { value: 'noun', label: 'Ot' },
  { value: 'verb', label: 'Fe’l' },
  { value: 'adjective', label: 'Sifat' },
  { value: 'phrase', label: 'Ibora' },
  { value: 'other', label: 'Boshqa' },
];

const ARTICLE_OPTIONS = [
  { value: 'der', label: 'der' },
  { value: 'die', label: 'die' },
  { value: 'das', label: 'das' },
];

/** Instant bidirectional dictionary with filters, alphabet navigation and pagination. */
export default function Dictionary() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('search') || '');
  const [letter, setLetter] = useState(() => searchParams.get('letter') || '');
  const [level, setLevel] = useState(() => searchParams.get('level') || '');
  const [lesson, setLesson] = useState(() => searchParams.get('lesson') || '');
  const [kind, setKind] = useState('');
  const [article, setArticle] = useState('');
  const [sort, setSort] = useState('german');
  const [view, setView] = useState('list');
  const [page, setPage] = useState(1);
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [visibleItems, setVisibleItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedQuery = useDebounced(query, 250);

  // Keep the address bar in sync so a search can be shared or bookmarked.
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery.trim()) next.set('search', debouncedQuery.trim());
    if (letter) next.set('letter', letter);
    if (level) next.set('level', level);
    if (lesson) next.set('lesson', lesson);
    if (searchParams.toString() !== next.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [debouncedQuery, letter, level, lesson, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    api.get('/levels')
      .then((rows) => { if (active) setLevels(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (active) setLevels([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!level) { setLessons([]); return undefined; }
    const selected = levels.find((item) => item.slug === level || String(item.id) === level);
    if (!selected) return undefined;
    let active = true;
    api.get(`/lessons?level_id=${encodeURIComponent(selected.id)}`)
      .then((rows) => { if (active) setLessons(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (active) setLessons([]); });
    return () => { active = false; };
  }, [level, levels]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (debouncedQuery.trim()) params.set('search', debouncedQuery.trim());
    if (letter) params.set('letter', letter);
    if (level) params.set('level', level);
    if (lesson) params.set('lesson_id', lesson);
    if (kind) params.set('kind', kind);
    if (article) params.set('article', article);

    setLoading(true);
    setError('');
    api.get(`/words?${params.toString()}`, { signal: controller.signal })
      .then((result) => {
        if (!active) return;
        const payload = result || { items: [], total: 0, pages: 1 };
        setData(payload);
        setVisibleItems((current) => (
          page === 1 ? (payload.items || []) : [...current, ...(payload.items || [])]
        ));
      })
      .catch((err) => {
        if (active && err?.name !== 'AbortError') setError(err.message || t('states.error'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [debouncedQuery, letter, level, lesson, kind, article, sort, page, reloadKey]);

  const change = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const reset = () => {
    setQuery('');
    setLetter('');
    setLevel('');
    setLesson('');
    setKind('');
    setArticle('');
    setPage(1);
  };

  const hasFilters = Boolean(query || letter || level || lesson || kind || article);
  const activeLetter = letter;

  return (
    <>
      <SEOHead
        title={t('dict.title')}
        description="Worthub lug‘atida 385 dan ortiq nemis so‘zini o‘zbekcha tarjimasi, misollari va talaffuzi bilan toping."
      />
      <section className="section">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>So‘z boyligi</span>
          <h1>{t('dict.title')}</h1>
          <p className="muted" style={{ maxWidth: '58ch' }}>{t('dict.subtitle')}</p>

          <form className="search-box" role="search" onSubmit={(event) => event.preventDefault()} style={{ marginTop: 24 }}>
            <label className="visually-hidden" htmlFor="dict-search">{t('actions.search')}</label>
            <Search size={19} aria-hidden="true" />
            <input
              id="dict-search"
              type="search"
              value={query}
              placeholder={t('dict.placeholder')}
              onChange={(event) => {
                setQuery(event.target.value);
                if (letter) setLetter('');
                setPage(1);
              }}
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Qidiruvni tozalash"
                onClick={() => change(setQuery, '')}
              >
                <X size={16} />
              </button>
            )}
          </form>

          <div className="alphabet" style={{ marginTop: 18 }} aria-label="Alfavit bo‘yicha qidirish">
            {LETTERS.map((letter) => (
              <button
                key={letter}
                type="button"
                className={activeLetter === letter ? 'active' : ''}
                aria-pressed={activeLetter === letter}
                aria-label={`${letter} harfi bilan boshlangan so‘zlar`}
                onClick={() => {
                  setLetter((current) => (current === letter ? '' : letter));
                  setPage(1);
                }}
              >
                {letter}
              </button>
            ))}
          </div>

          <div className="filter-bar" style={{ marginTop: 20 }}>
            <div className="field">
              <label htmlFor="dict-level">Daraja</label>
              <select
                id="dict-level"
                value={level}
                onChange={(event) => {
                  setLevel(event.target.value);
                  setLesson('');
                  setPage(1);
                }}
              >
                <option value="">{t('dict.allLevels')}</option>
                {levels.map((item) => (
                  <option key={item.id} value={item.slug}>{item.title}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="dict-lesson">Dars</label>
              <select
                id="dict-lesson"
                value={lesson}
                onChange={(event) => change(setLesson, event.target.value)}
                disabled={!level || lessons.length === 0}
              >
                <option value="">{t('dict.allLessons')}</option>
                {lessons.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.number ? `${item.number}-dars · ` : ''}{item.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="dict-kind">So‘z turi</label>
              <select id="dict-kind" value={kind} onChange={(event) => change(setKind, event.target.value)}>
                <option value="">{t('dict.allKinds')}</option>
                {KIND_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="dict-article">Artikl</label>
              <select id="dict-article" value={article} onChange={(event) => change(setArticle, event.target.value)}>
                <option value="">{t('dict.allArticles')}</option>
                {ARTICLE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="dict-sort">Tartib</label>
              <select id="dict-sort" value={sort} onChange={(event) => change(setSort, event.target.value)}>
                <option value="german">Nemischa bo‘yicha</option>
                <option value="uzbek">O‘zbekcha bo‘yicha</option>
              </select>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={!hasFilters}>
              <RotateCcw size={15} /> Tozalash
            </button>
          </div>

          <div className="spread" style={{ marginTop: 22 }}>
            <p className="small muted" aria-live="polite">
              <strong className="bold">{formatNumber(data.total)}</strong> {t('dict.results')}
            </p>
            <div className="row" role="group" aria-label="Ko‘rinishni tanlash">
              <button
                type="button"
                className={`icon-btn${view === 'list' ? ' active' : ''}`}
                aria-label={t('dict.list')}
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
              >
                <List size={17} />
              </button>
              <button
                type="button"
                className={`icon-btn${view === 'grid' ? ' active' : ''}`}
                aria-label={t('dict.grid')}
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
              >
                <LayoutGrid size={17} />
              </button>
            </div>
          </div>

          <div style={{ marginTop: 16 }} aria-busy={loading && page === 1}>
            {loading && page === 1 ? (
              <WordSkeleton count={6} />
            ) : error ? (
              <ErrorState message={error} onRetry={() => { setPage(1); setReloadKey((value) => value + 1); }} />
            ) : visibleItems.length === 0 ? (
              <EmptyState
                title="So‘z topilmadi"
                text={t('dict.empty')}
                action={hasFilters ? <button className="btn btn-primary" onClick={reset}>Filtrlarni tozalash</button> : null}
              />
            ) : (
              <>
                {view === 'grid' ? (
                  <div className="grid grid-3">
                    {visibleItems.map((word) => <WordCard key={word.id} word={word} view="grid" />)}
                  </div>
                ) : (
                  <div className="stack">
                    {visibleItems.map((word) => <WordCard key={word.id} word={word} view="list" />)}
                  </div>
                )}
                {page < (data.pages || 1) && (
                  <div className="center" style={{ marginTop: 24 }}>
                    <button className="btn btn-primary" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading}>
                      {loading ? 'Yuklanmoqda…' : 'Yana yuklash'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
