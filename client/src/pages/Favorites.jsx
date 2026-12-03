/** Sevimli so‘zlar sahifasi: faqat tizimga kirgan foydalanuvchilar uchun. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Heart } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Loader, WordSkeleton } from '../components/States';
import WordCard from '../components/WordCard';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';

export default function Favorites() {
  const { auth, authLoading } = useApp();
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const signedIn = Boolean(auth?.user);

  useEffect(() => {
    if (!signedIn) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError('');
    api.get('/me/favorites')
      .then((data) => { if (active) setWords(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || t('states.error')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [signedIn, reload]);

  return (
    <>
      <SEOHead
        title={t('nav.favorites')}
        description="Worthub sevimlilar ro‘yxati: saqlagan nemis–o‘zbek so‘zlaringiz bir joyda."
      />

      <section className="section-sm">
        <div className="container">
          <span className="upper" style={{ color: 'var(--coral)' }}>Shaxsiy ro‘yxat</span>
          <h1 style={{ marginTop: 10 }}>{t('nav.favorites')}</h1>
          <p className="muted" style={{ maxWidth: '58ch' }}>
            {signedIn
              ? 'Yurakcha bilan saqlagan so‘zlaringiz bu yerda to‘planadi. Ularni takrorlash va o‘yinlarda ishlatish mumkin.'
              : 'So‘zlarni saqlash va ularga istalgan vaqtda qaytish uchun hisobingizga kiring.'}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          {authLoading ? (
            <Loader full />
          ) : !signedIn ? (
            <EmptyState
              title="Avval tizimga kiring"
              text="Sevimlilar ro‘yxati hisobingizga bog‘lanadi. Kirish orqali saqlangan so‘zlaringizni ko‘rasiz."
              icon={Heart}
              action={
                <div className="row row-wrap" style={{ justifyContent: 'center' }}>
                  <Link className="btn btn-primary" to="/kirish">{t('states.signInAction')}</Link>
                  <Link className="btn btn-ghost" to="/royxatdan-otish">Ro‘yxatdan o‘tish</Link>
                </div>
              }
            />
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />
          ) : loading ? (
            <WordSkeleton count={5} />
          ) : words.length ? (
            <>
              <div className="spread" style={{ marginBottom: 18 }}>
                <span className="small muted">{words.length} ta so‘z saqlangan</span>
                <Link className="btn btn-sm btn-ghost" to="/lugat">Yana so‘z qidirish <BookOpen size={14} /></Link>
              </div>
              <div className="stack">
                {words.map((word) => <WordCard key={word.id} word={word} view="list" />)}
              </div>
            </>
          ) : (
            <EmptyState
              title="Hali sevimli so‘z yo‘q"
              text="Lug‘atda so‘z topib, yurakcha tugmasini bosing — u bu yerda paydo bo‘ladi."
              icon={Heart}
              action={<Link className="btn btn-primary" to="/lugat">Lug‘atga o‘tish</Link>}
            />
          )}
        </div>
      </section>
    </>
  );
}
