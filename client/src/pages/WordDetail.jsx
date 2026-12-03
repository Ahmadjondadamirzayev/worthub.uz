/** So‘z tafsiloti: ma’no, misollar, talaffuz, rasm, sevimlilar va natija. */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Check, CheckCircle2, Copy, Heart, Volume2,
} from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton, WordSkeleton } from '../components/States';
import WordCard, { kindLabel } from '../components/WordCard';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { articleClass, confetti, copyText, haptic, speak, useImage } from '../lib/utils';

export default function WordDetail() {
  const { id, slug } = useParams();
  const { auth, favorites, toggleFavorite, progress, markProgress, notify } = useApp();
  const [word, setWord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const image = useImage(word?.kind === 'noun' ? word?.image_query : null, { track: true });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const endpoint = slug ? `/words/slug/${encodeURIComponent(slug)}` : `/words/${encodeURIComponent(id || '')}`;
    api.get(endpoint)
      .then((data) => { if (active) setWord(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, slug, reload]);

  if (loading) {
    return (
      <section className="section">
        <div className="container" aria-hidden="true">
          <div className="card">
            <div className="detail-hero">
              <div className="stack">
                <Skeleton height={18} width={130} />
                <Skeleton height={56} width="80%" />
                <Skeleton height={22} width="45%" />
                <Skeleton height={16} count={3} />
                <Skeleton height={46} width={280} />
              </div>
              <Skeleton height={380} />
            </div>
          </div>
          <div style={{ marginTop: 36 }}><WordSkeleton count={4} /></div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />
        </div>
      </section>
    );
  }

  if (!word) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            title="So‘z topilmadi"
            text="Bunday so‘z lug‘atda yo‘q. Boshqa so‘z qidiring yoki lug‘atga qayting."
            action={<Link className="btn btn-primary" to="/lugat">Lug‘atga qaytish</Link>}
          />
        </div>
      </section>
    );
  }

  const related = Array.isArray(word.related) ? word.related : [];
  const isFavorite = favorites.includes(Number(word.id));
  const isKnown = progress[word.id]?.status === 'known' || word.progress?.status === 'known';
  const fullGerman = word.german || word.lemma || '';
  const initial = String(word.lemma || fullGerman || 'W').trim().charAt(0).toUpperCase() || 'W';
  const showImage = word.kind === 'noun' && Boolean(image?.url);

  const onFavorite = async () => {
    const wasFavorite = isFavorite;
    await toggleFavorite(word.id);
    if (auth?.user) notify(wasFavorite ? 'Sevimlilardan o‘chirildi' : 'Sevimlilarga qo‘shildi');
    haptic();
  };

  const onKnown = async () => {
    if (!auth?.user) {
      notify(t('states.signInPrompt'), 'info');
      return;
    }
    haptic();
    await markProgress(word.id, 'known', true);
    confetti();
    notify('Bilaman deb belgilandi');
  };

  const onCopy = async () => {
    const ok = await copyText(`${fullGerman} — ${word.uzbek || ''}`.trim());
    notify(ok ? t('actions.copied') : 'Nusxalab bo‘lmadi');
    haptic();
  };

  return (
    <>
      <SEOHead
        title={`${word.lemma || fullGerman} — ${word.uzbek || 'tarjima'}`}
        description={`${fullGerman} so‘zining o‘zbekcha tarjimasi, misollari va talaffuzi. Worthub lug‘ati.`}
      />

      <section className="section-sm">
        <div className="container">
          <Link className="btn btn-ghost btn-sm" to="/lugat">
            <ArrowLeft size={15} /> Lug‘atga qaytish
          </Link>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="card">
            <div className="detail-hero" style={{ gap: 36 }}>
              <div className="stack" style={{ gap: 18 }}>
                <div className="row row-wrap" style={{ gap: 10 }}>
                  <span className="kind-chip">{kindLabel(word.kind)}</span>
                  {isKnown && <span className="pill" style={{ color: 'var(--das)' }}><CheckCircle2 size={13} /> Bilaman</span>}
                </div>

                <div className="row row-wrap" style={{ gap: 12 }}>
                  {word.article && <span className={articleClass(word.article)}>{word.article}</span>}
                  <h1 className="detail-word" style={{ margin: 0 }}>{word.lemma || fullGerman}</h1>
                </div>
                {word.plural_ending && <span className="plural">Plural: {word.plural_ending}</span>}

                <div>
                  <span className="upper muted">O‘zbekcha ma’nosi</span>
                  <p className="detail-word" style={{ fontSize: 'clamp(1.3rem, 2.6vw, 2.1rem)', margin: '6px 0 0' }}>
                    {word.uzbek}
                  </p>
                </div>

                {(word.example_de || word.example_uz) && (
                  <div className="stack" style={{ gap: 8 }}>
                    {word.example_de && (
                      <p className="card" style={{ padding: '14px 18px', margin: 0 }}>
                        <span className="upper muted" style={{ display: 'block', fontSize: '.65rem' }}>Nemis tilida</span>
                        <strong>{word.example_de}</strong>
                      </p>
                    )}
                    {word.example_uz && (
                      <p className="muted" style={{ margin: 0 }}>
                        <span className="upper" style={{ fontSize: '.65rem' }}>O‘zbek tilida</span><br />
                        {word.example_uz}
                      </p>
                    )}
                  </div>
                )}

                <div className="row row-wrap">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => { speak(fullGerman); haptic(); }}
                  >
                    <Volume2 size={17} /> {t('actions.listen')}
                  </button>
                  <button
                    type="button"
                    className={`btn${isFavorite ? ' btn-teal' : ''}`}
                    onClick={onFavorite}
                    aria-pressed={isFavorite}
                  >
                    <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                    {isFavorite ? 'Sevimlilarda' : t('actions.addFavorite')}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={onCopy}>
                    <Copy size={16} /> {t('actions.copy')}
                  </button>
                </div>

                {auth?.user ? (
                  <button
                    type="button"
                    className={`btn${isKnown ? ' btn-ghost' : ''}`}
                    style={{ alignSelf: 'flex-start' }}
                    onClick={onKnown}
                    disabled={isKnown}
                  >
                    <Check size={17} /> {isKnown ? 'Bilaman deb belgilangan' : t('actions.markKnown')}
                  </button>
                ) : (
                  <div className="card row row-wrap" style={{ padding: 14, borderColor: 'var(--yellow)', alignSelf: 'flex-start' }}>
                    <span className="small">{t('states.signInPrompt')}</span>
                    <Link className="btn btn-sm" to="/kirish">{t('states.signInAction')}</Link>
                  </div>
                )}
              </div>

              <div className="stack">
                {showImage ? (
                  <>
                    <img className="detail-image" src={image.url} alt={word.lemma || fullGerman} />
                    <p className="attribution">
                      <a href={image.photographerUrl || 'https://unsplash.com'} target="_blank" rel="noreferrer">
                        {image.attribution || `${image.photographer} / Unsplash`}
                      </a>
                    </p>
                  </>
                ) : (
                  <div className="detail-image-fallback" aria-hidden="true">{initial}</div>
                )}
              </div>
            </div>
          </div>

          <div className="section-head" style={{ marginTop: 40, marginBottom: 20 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>Bir darsdagi so‘zlar</h2>
              <p>Bu so‘zga yaqin bo‘lgan boshqa so‘zlar bilan ham tanishing.</p>
            </div>
          </div>

          {related.length ? (
            <div className="grid grid-3">
              {related.map((item) => <WordCard key={item.id} word={item} view="grid" />)}
            </div>
          ) : (
            <EmptyState
              title="Qo‘shimcha so‘zlar yo‘q"
              text="Bu darsdagi boshqa so‘zlar hali qo‘shilmagan. Lug‘atdan yangi so‘zlar izlang."
              icon={CheckCircle2}
              action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish</Link>}
            />
          )}
        </div>
      </section>
    </>
  );
}
