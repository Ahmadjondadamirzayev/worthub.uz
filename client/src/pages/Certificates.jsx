/** Sertifikatlar: daraja testi natijasidan PDF olish, yuklab olish va bekor qilish. */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award, CheckCircle2, Download, ExternalLink, Loader2, LockKeyhole, Send, Share2, ShieldCheck, Trash2,
} from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useApp } from '../context/AppContext';

const DEFAULT_THRESHOLD = 70;

export default function Certificates() {
  const { auth, authLoading, notify, settings } = useApp();
  const threshold = Number(settings?.certificate_threshold) || DEFAULT_THRESHOLD;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [issuing, setIssuing] = useState(0);

  const load = useCallback(() => {
    if (!auth?.user) { setLoading(false); return undefined; }
    let active = true;
    setLoading(true);
    Promise.all([api.get('/me/certificates'), api.get('/me/attempts')])
      .then(([certificates, attempts]) => {
        if (!active) return;
        setData({ certificates: Array.isArray(certificates) ? certificates : [], attempts: Array.isArray(attempts) ? attempts : [] });
      })
      .catch((requestError) => { if (active) setError(requestError.message || 'Ma’lumot yuklanmadi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [auth?.user?.id]);

  useEffect(() => load(), [load, reload]);

  async function issue(attemptId) {
    setIssuing(attemptId);
    try {
      const result = await api.post('/me/certificates', { attempt_id: attemptId });
      notify(result.already_issued ? 'Bu daraja uchun sertifikat allaqachon mavjud.' : 'Sertifikat yaratildi.');
      setReload((value) => value + 1);
    } catch (requestError) {
      notify(requestError.message, 'error');
    } finally {
      setIssuing(0);
    }
  }

  async function revoke(certificate) {
    if (!window.confirm(`${certificate.level_title} sertifikatini bekor qilmoqchimisiz? Havola haqiqiy bo‘lmay qoladi.`)) return;
    try {
      await api.delete(`/me/certificates/${certificate.id}`);
      notify('Sertifikat bekor qilindi.');
      setReload((value) => value + 1);
    } catch (requestError) { notify(requestError.message, 'error'); }
  }

  const certificates = data?.certificates || [];
  const attempts = (data?.attempts || []).filter((attempt) => attempt.kind === 'level');
  const eligible = attempts.filter((attempt) => Number(attempt.percent) >= threshold
    && !certificates.some((certificate) => !certificate.revoked && certificate.level_slug === attempt.level_slug));

  if (authLoading) return <section className="section-sm"><div className="container"><Skeleton height={280} /></div></section>;

  if (!auth?.user) {
    return (
      <>
        <SEOHead title="Sertifikatlar" description="Worthub daraja testini topshirib o‘quv sertifikatiga ega bo‘ling." />
        <section className="section-sm">
          <div className="container">
            <EmptyState
              title="Sertifikatlar uchun tizimga kiring"
              text="Daraja testi natijangiz hisobingizga bog‘lanadi. Sertifikatni istalgan vaqtda yuklab olishingiz mumkin."
              icon={LockKeyhole}
              action={<Link className="btn btn-primary" to="/kirish">Kirish</Link>}
            />
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SEOHead title="Sertifikatlar" description="Worthub o‘quv sertifikatlari: daraja testi natijasi, PDF va QR tekshiruv. Rasmiy Goethe/telc/TestDaF sertifikati emas." />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 980 }}>
          <div className="section-head">
            <div>
              <span className="eyebrow"><Award size={15} /> Sertifikatlar</span>
              <h1>O‘quv sertifikatlaringiz</h1>
              <p>Daraja testini kamida {threshold}% bilan topshiring va PDF sertifikat oling.</p>
            </div>
            <div className="row row-wrap">
              <Link className="btn btn-ghost" to="/sertifikat-namunasi">Sertifikat namunasi</Link>
              <Link className="btn btn-ghost" to="/imtihon">Daraja testlari</Link>
            </div>
          </div>

          <div className="warn-box" style={{ marginBottom: 24 }}>
            <strong className="row" style={{ gap: 8 }}><ShieldCheck size={18} /> Muhim izoh</strong>
            <p style={{ margin: '6px 0 0' }}>
              Worthub o‘quv sertifikati rasmiy Goethe, telc yoki TestDaF sertifikati emas. U faqat platformadagi
              o‘quv natijasini tasdiqlaydi.
            </p>
          </div>

          {error ? <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /> : loading ? (
            <div className="grid grid-2">{[0, 1].map((item) => <Skeleton key={item} height={190} />)}</div>
          ) : (
            <div className="stack" style={{ gap: 28 }}>
              <section>
                <h2>Olingan sertifikatlar</h2>
                {!certificates.length ? (
                  <EmptyState title="Hali sertifikat yo‘q" text="Daraja testini topshirib, quyidagi ro‘yxatdan sertifikat oling." icon={Award} />
                ) : (
                  <div className="grid grid-2">
                    {certificates.map((certificate) => (
                      <article key={certificate.id} className={`card certificate-card${certificate.revoked ? ' revoked' : ''}`}>
                        <div className="spread">
                          <span className={`pill${certificate.revoked ? '' : ' pill-teal'}`}>
                            {certificate.revoked ? 'Bekor qilingan' : 'Haqiqiy'}
                          </span>
                          <span className="small muted">{String(certificate.issued_at).slice(0, 10)}</span>
                        </div>
                        <h3 style={{ margin: '10px 0 4px' }}>{certificate.level_title}</h3>
                        <p className="muted small" style={{ margin: 0 }}>{certificate.name} · {certificate.score}%</p>
                        <p className="tiny muted" style={{ marginTop: 8 }}>ID: {certificate.code}</p>
                        <div className="row row-wrap" style={{ marginTop: 12 }}>
                          {!certificate.revoked && (
                            <a className="btn btn-primary btn-sm" href={certificate.pdf_url} target="_blank" rel="noreferrer">
                              <Download size={14} /> PDF yuklab olish
                            </a>
                          )}
                          <Link className="btn btn-ghost btn-sm" to={`/sertifikat/tekshirish/${certificate.code}`}>
                            <ExternalLink size={14} /> Tekshirish
                          </Link>
                          {!certificate.revoked && (
                            <>
                              <a
                                className="btn btn-ghost btn-sm"
                                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(certificate.verify_url)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Share2 size={14} /> LinkedIn
                              </a>
                              <a
                                className="btn btn-ghost btn-sm"
                                href={`https://t.me/share/url?url=${encodeURIComponent(certificate.verify_url)}&text=${encodeURIComponent(`${certificate.name} — ${certificate.level_title} Worthub o‘quv sertifikati`)}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Send size={14} /> Telegram
                              </a>
                            </>
                          )}
                          {!certificate.revoked && (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => revoke(certificate)}>
                              <Trash2 size={14} /> Bekor qilish
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h2>Sertifikat olish mumkin</h2>
                {!eligible.length ? (
                  <p className="muted">
                    {attempts.length
                      ? `Hozircha ${threshold}% dan yuqori daraja testi natijasi yo‘q.`
                      : 'Avval daraja testini topshiring.'}{' '}
                    <Link to="/imtihon" style={{ color: 'var(--teal)', fontWeight: 800 }}>Imtihon markazi →</Link>
                  </p>
                ) : (
                  <div className="stack" style={{ gap: 12 }}>
                    {eligible.map((attempt) => (
                      <div key={attempt.id} className="card spread" style={{ gap: 14, flexWrap: 'wrap' }}>
                        <div>
                          <span className="pill pill-teal"><CheckCircle2 size={13} /> {attempt.percent}%</span>
                          <h3 style={{ margin: '8px 0 4px' }}>{attempt.level_title} daraja testi</h3>
                          <p className="small muted" style={{ margin: 0 }}>{attempt.title} · {String(attempt.submitted_at).slice(0, 10)}</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={() => issue(attempt.id)} disabled={issuing === attempt.id}>
                          {issuing === attempt.id ? <><Loader2 size={15} className="spin" /> Yaratilmoqda…</> : <><Award size={15} /> Sertifikat olish</>}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
