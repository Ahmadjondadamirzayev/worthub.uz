/** Namuna sertifikatlar: A1.1 va C1.2 uchun rasmiy bo‘lmagan ko‘rinish namunasi. */
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Download, QrCode, ShieldCheck } from 'lucide-react';
import SEOHead from '../components/SEOHead';

const SAMPLES = [
  { level: 'A1.1', title: 'Boshlang‘ich nemis tili', name: 'Aziza Karimova', score: 86, theme: 'coral' },
  { level: 'C1.2', title: 'Yuqori darajadagi nemis tili', name: 'Bekzod Alimov', score: 93, theme: 'teal' },
];

function SampleCertificate({ sample }) {
  return (
    <article className={`cert-sample cert-sample-${sample.theme}`}>
      <div className="cert-sample-top">
        <span className="cert-sample-logo">W O R T H U B</span>
        <span className="cert-sample-sub">Nemis tilini o‘rganish platformasi · worthub.uz</span>
      </div>
      <div className="cert-sample-body">
        <span className="cert-sample-kicker">O‘QUV SERTIFIKATI</span>
        <h2>{sample.name}</h2>
        <p className="cert-sample-note">quyidagi darajani muvaffaqiyatli yakunlaganligi uchun taqdim etiladi:</p>
        <strong className="cert-sample-level">{sample.level} — {sample.title}</strong>
        <p className="cert-sample-score">Daraja testi natijasi: {sample.score}% · Talab: 70%</p>
      </div>
      <div className="cert-sample-foot">
        <span>Sana: 2026-12-03 · ID: WH-NAMUNA-{sample.level.replace('.', '')}</span>
        <span className="cert-sample-qr"><QrCode size={46} strokeWidth={1.4} /></span>
      </div>
      <p className="cert-sample-disclaimer">
        Worthub o‘quv sertifikati (rasmiy Goethe/telc/TestDaF sertifikati emas). Bu hujjat faqat platformadagi o‘quv natijasini tasdiqlaydi.
      </p>
    </article>
  );
}

export default function CertificateSample() {
  return (
    <>
      <SEOHead
        title="Sertifikat namunasi"
        description="Worthub o‘quv sertifikatining A1.1 va C1.2 namunalari. Rasmiy Goethe, telc yoki TestDaF sertifikati emas."
      />
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 1040 }}>
          <Link className="back-link" to="/sertifikatlar"><ArrowLeft size={15} /> Sertifikatlar</Link>
          <div className="section-head" style={{ marginTop: 16 }}>
            <div>
              <span className="eyebrow"><Award size={15} /> Sertifikat namunasi</span>
              <h1>Sertifikat qanday ko‘rinadi?</h1>
              <p>Har bir daraja uchun bitta tasdiqlangan Worthub shabloni ishlatiladi. Quyida A1.1 va C1.2 namunalari.</p>
            </div>
            <Link className="btn btn-primary" to="/imtihon"><Download size={15} /> Daraja testini topshirish</Link>
          </div>
          <div className="warn-box" style={{ margin: '18px 0 26px' }}>
            <strong className="row" style={{ gap: 8 }}><ShieldCheck size={18} /> Rasmiy emas</strong>
            <p style={{ margin: '6px 0 0' }}>
              Bu namunalar faqat ko‘rib chiqish uchun. Hujjatda hech qanday rasmiy imtihon markazi logotipi, muhri yoki nomi ishlatilmaydi.
            </p>
          </div>
          <div className="stack" style={{ gap: 26 }}>
            {SAMPLES.map((sample) => <SampleCertificate key={sample.level} sample={sample} />)}
          </div>
          <p className="muted small" style={{ marginTop: 24 }}>
            Haqiqiy sertifikat faqat daraja testi natijasidan keyin yaratiladi va QR kodi orqali tekshiriladi.{' '}
            <Link to="/sertifikatlar" style={{ color: 'var(--teal)', fontWeight: 800 }}>Sertifikatlarim →</Link>
          </p>
        </div>
      </section>
    </>
  );
}
