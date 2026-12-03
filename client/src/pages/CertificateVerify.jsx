/** Ommaviy sertifikat tekshiruvi: QR kod shu sahifaga olib keladi. */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Download, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import SEOHead from '../components/SEOHead';
import { EmptyState, ErrorState, Skeleton } from '../components/States';

export default function CertificateVerify() {
  const { code } = useParams();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/certificates/${encodeURIComponent(code || '')}`)
      .then((data) => { if (active) setCertificate(data || null); })
      .catch((requestError) => { if (active) setError(requestError.status === 404 ? 'not-found' : requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [code, reload]);

  if (loading) return <section className="section-sm"><div className="container"><Skeleton height={280} /></div></section>;

  return (
    <>
      <SEOHead
        title={certificate ? `${certificate.code} — sertifikat tekshiruvi` : 'Sertifikat tekshiruvi'}
        description="Worthub sertifikatining haqiqiyligini QR kod yoki ID orqali tekshiring."
      />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 760 }}>
          <nav className="small muted row" style={{ gap: 8 }} aria-label="Yo‘l">
            <Link to="/">Bosh sahifa</Link><span>/</span><Link to="/sertifikatlar">Sertifikatlar</Link><span>/</span>
            <span className="bold">Tekshirish</span>
          </nav>

          {error === 'not-found' ? (
            <div style={{ marginTop: 20 }}>
              <EmptyState
                title="Sertifikat topilmadi"
                text="Kod xato kiritilgan yoki sertifikat bekor qilingan. Kodni qayta tekshiring."
                icon={AlertTriangle}
                action={<Link className="btn btn-primary" to="/sertifikatlar">Sertifikatlar</Link>}
              />
            </div>
          ) : error ? (
            <div style={{ marginTop: 20 }}><ErrorState message={error} onRetry={() => setReload((value) => value + 1)} /></div>
          ) : certificate ? (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="row" style={{ gap: 10 }}>
                {certificate.revoked ? <AlertTriangle size={30} color="var(--coral)" /> : <BadgeCheck size={32} color="var(--teal)" />}
                <div>
                  <span className="upper" style={{ color: certificate.revoked ? 'var(--coral)' : 'var(--teal)' }}>
                    {certificate.revoked ? 'Bekor qilingan' : 'Haqiqiy sertifikat'}
                  </span>
                  <h1 style={{ margin: '4px 0' }}>{certificate.level_title} darajasi</h1>
                </div>
              </div>
              <div className="stack" style={{ gap: 8, marginTop: 18 }}>
                <div className="spread part-row"><span className="muted">Egasi</span><strong>{certificate.name}</strong></div>
                <div className="spread part-row"><span className="muted">Natija</span><strong>{certificate.score}%</strong></div>
                <div className="spread part-row"><span className="muted">Talab</span><strong>{certificate.threshold}%</strong></div>
                <div className="spread part-row"><span className="muted">Berilgan sana</span><strong>{String(certificate.issued_at).slice(0, 10)}</strong></div>
                <div className="spread part-row"><span className="muted">Sertifikat ID</span><strong>{certificate.code}</strong></div>
              </div>
              {!certificate.revoked && (
                <a className="btn btn-primary" style={{ marginTop: 16 }} href={certificate.pdf_url} target="_blank" rel="noreferrer">
                  <Download size={15} /> PDF nusxasini ochish
                </a>
              )}
              <div className="info-box" style={{ marginTop: 18 }}>
                <strong className="row" style={{ gap: 8 }}><ShieldCheck size={17} /> Muhim</strong>
                <p style={{ margin: '6px 0 0' }}>
                  {certificate.disclaimer} Bu hujjat rasmiy imtihon natijasi emas va xalqaro tan olinishni bildirmaydi.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
