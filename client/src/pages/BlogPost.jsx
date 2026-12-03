/** Bitta blog maqolasi. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Newspaper } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/blog/${encodeURIComponent(slug || '')}`)
      .then((data) => { if (active) setPost(data || null); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Maqola yuklanmadi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, reload]);

  const paragraphs = useMemo(() => String(post?.body || '').split(/\n{2,}/).map((part) => part.trim()).filter(Boolean), [post?.body]);

  if (error) return <section className="section-sm"><div className="container"><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div></section>;
  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={340} /></div></section>;
  if (!post) return <section className="section-sm"><div className="container"><EmptyState title="Maqola topilmadi" text="Bu blog posti mavjud emas." icon={Newspaper} /></div></section>;

  return (
    <>
      <SEOHead title={post.title} description={post.description} />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 820 }}>
          <nav className="small muted row" style={{ gap: 8 }} aria-label="Yo‘l">
            <Link to="/blog">Blog</Link><span>/</span><span className="bold">{post.title}</span>
          </nav>
          <article className="card" style={{ marginTop: 16 }}>
            <span className="upper" style={{ color: 'var(--coral)' }}>Maqola</span>
            <h1 style={{ margin: '8px 0 10px' }}>{post.title}</h1>
            <p className="muted">{post.description}</p>
            <div className="row small muted" style={{ gap: 12 }}>
              <span className="row" style={{ gap: 5 }}><CalendarDays size={14} /> {String(post.created_at).slice(0, 10)}</span>
              {(post.tags || []).map((tag) => <span key={tag} className="pill">{tag}</span>)}
            </div>
            <div className="prose" style={{ marginTop: 20 }}>
              {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </article>
          <Link className="btn btn-ghost" style={{ marginTop: 18 }} to="/blog"><ArrowLeft size={15} /> Barcha maqolalar</Link>
        </div>
      </section>
    </>
  );
}
