/** Blog ro‘yxati: o‘zbek tilida nemis tili bo‘yicha maqolalar. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/blog')
      .then((data) => { if (active) setPosts(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Maqolalar yuklanmadi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  return (
    <>
      <SEOHead title="Nemis tili blogi" description="O‘zbek tilida nemis tili bo‘yicha maslahatlar, imtihonga tayyorlanish va o‘rganish strategiyalari." />
      <section className="section-sm">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow"><Newspaper size={15} /> Blog</span>
              <h1>Nemis tili blogi</h1>
              <p>Amaliy maslahatlar, imtihon tayyorlash va o‘rganish strategiyalari.</p>
            </div>
          </div>
          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-3">{[0, 1, 2].map((item) => <Skeleton key={item} height={190} />)}</div>
          ) : !posts.length ? (
            <EmptyState title="Maqolalar tez orada" text="Hozircha blog postlari yo‘q." icon={Newspaper} />
          ) : (
            <div className="grid grid-3">
              {posts.map((post) => (
                <Link key={post.slug} className="card grammar-card" to={`/blog/${post.slug}`}>
                  <span className="pill">{String(post.created_at).slice(0, 10)}</span>
                  <h3>{post.title}</h3>
                  <p className="muted">{post.description}</p>
                  <span className="row small" style={{ color: 'var(--coral)', fontWeight: 700 }}>O‘qish <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
