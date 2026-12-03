/** AI practice certificates: eligibility, verification, QR and server-generated PDF. */
const express = require('express');
const crypto = require('node:crypto');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const config = require('../config');
const { all, get, run, getSettings } = require('../db');
const { requireUser } = require('../security');
const { t } = require('../i18n');

const router = express.Router();
const safe = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const num = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const siteUrl = (req) => config.siteUrl || `${req.protocol}://${req.get('host')}`;
const newCode = () => `WH-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

function serialize(row) {
  return row ? {
    id: row.id,
    name: row.name,
    score: Number(row.score),
    threshold: Number(row.threshold),
    code: row.code,
    issued_at: row.issued_at,
    level_title: row.level_title,
    level_slug: row.level_slug,
    revoked: Boolean(row.revoked),
    valid: !row.revoked,
    verify_url: `${config.siteUrl}/sertifikat/tekshirish/${row.code}`,
    pdf_url: `/api/certificates/${row.code}/pdf`,
    disclaimer: 'Worthub o‘quv sertifikati — rasmiy Goethe, telc yoki TestDaF sertifikati emas.',
  } : null;
}

async function findCertificate(code) {
  return get(`SELECT c.*, l.title AS level_title, l.slug AS level_slug FROM certificates c
    JOIN levels l ON l.id = c.level_id WHERE c.code = ?`, String(code || '').slice(0, 40));
}

router.get('/certificates/:code', safe(async (req, res) => {
  const row = await findCertificate(req.params.code);
  if (!row) return res.status(404).json({ error: t('validation.notFound'), valid: false });
  res.json(serialize(row));
}));

router.get('/certificates/:code/pdf', safe(async (req, res) => {
  const row = await findCertificate(req.params.code);
  if (!row || row.revoked) return res.status(404).json({ error: t('validation.notFound') });
  const verifyUrl = `${siteUrl(req)}/sertifikat/tekshirish/${row.code}`;
  const qr = await QRCode.toBuffer(verifyUrl, { margin: 1, width: 240, color: { dark: '#171a17', light: '#ffffff' } });
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0, info: {
    Title: `Worthub ${row.level_title} sertifikati`,
    Author: 'Worthub',
    Subject: 'Worthub o‘quv sertifikati',
  } });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="worthub-${row.level_slug}-${row.code}.pdf"`);
  doc.pipe(res);

  const W = doc.page.width;
  const H = doc.page.height;
  doc.rect(0, 0, W, H).fill('#f6f3ea');
  doc.rect(26, 26, W - 52, H - 52).lineWidth(3).stroke('#171a17');
  doc.rect(38, 38, W - 76, H - 76).lineWidth(1).stroke('#c22f15');
  doc.rect(38, 38, 12, H - 76).fill('#c22f15');
  doc.rect(W - 50, 38, 12, H - 76).fill('#0b756b');

  doc.fillColor('#171a17').font('Helvetica-Bold').fontSize(14).text('W O R T H U B', 76, 70, { characterSpacing: 2 });
  doc.font('Helvetica').fontSize(9).fillColor('#5b605b')
    .text('Nemis tilini o‘rganish platformasi · worthub.uz', 76, 92);

  doc.fillColor('#c22f15').font('Helvetica-Bold').fontSize(12).text('O‘QUV SERTIFIKATI', 76, 136, { characterSpacing: 3 });
  doc.fillColor('#171a17').font('Helvetica-Bold').fontSize(42).text(row.name, 76, 164, { width: W - 360 });
  doc.moveTo(76, 224).lineTo(W - 280, 224).lineWidth(1.5).stroke('#171a17');

  doc.font('Helvetica').fontSize(12).fillColor('#5b605b')
    .text('quyidagi darajani muvaffaqiyatli yakunlaganligi uchun taqdim etiladi:', 76, 240);
  doc.fillColor('#171a17').font('Helvetica-Bold').fontSize(34).text(`${row.level_title} darajasi`, 76, 266);
  doc.font('Helvetica').fontSize(13).fillColor('#3d423e')
    .text(`Daraja testi natijasi: ${row.score}%  ·  Talab: ${row.threshold}%`, 76, 314);
  doc.fontSize(11).fillColor('#5b605b')
    .text(`Berilgan sana: ${String(row.issued_at).slice(0, 10)}  ·  Sertifikat ID: ${row.code}`, 76, 340);

  doc.roundedRect(76, 390, W - 360, 68, 8).fill('#fffdf7').stroke('#dcd8cb');
  doc.fillColor('#5b605b').font('Helvetica-Oblique').fontSize(9)
    .text('Worthub o‘quv sertifikati (rasmiy Goethe/telc/TestDaF sertifikati emas). Bu hujjat faqat platformadagi o‘quv natijasini tasdiqlaydi va rasmiy imtihon natijasi hisoblanmaydi.', 90, 402, { width: W - 388 });

  doc.image(qr, W - 210, 126, { width: 140 });
  doc.fillColor('#5b605b').font('Helvetica').fontSize(8)
    .text('Tekshirish uchun QR kodni skanerlang', W - 235, 272, { width: 190, align: 'center' });
  doc.fillColor('#171a17').font('Helvetica-Bold').fontSize(9)
    .text(row.code, W - 235, 290, { width: 190, align: 'center' });

  doc.moveTo(W - 300, H - 102).lineTo(W - 76, H - 102).lineWidth(1).stroke('#171a17');
  doc.fillColor('#3d423e').font('Helvetica').fontSize(9)
    .text('Worthub o‘quv markazi', W - 300, H - 94, { width: 224, align: 'center' });
  doc.fillColor('#c22f15').font('Helvetica-Bold').fontSize(8)
    .text('worthub.uz', 76, H - 76, { characterSpacing: 1 });
  doc.end();
}));

router.get('/me/certificates', requireUser, safe(async (req, res) => {
  const rows = await all(`SELECT c.*, l.title AS level_title, l.slug AS level_slug FROM certificates c
    JOIN levels l ON l.id = c.level_id WHERE c.user_id = ? ORDER BY c.id DESC`, req.user.id);
  res.json(rows.map(serialize));
}));

router.post('/me/certificates', requireUser, safe(async (req, res) => {
  const attemptId = num(req.body?.attempt_id);
  if (!attemptId) return res.status(400).json({ error: 'Daraja testi urinishini tanlang.' });
  const attempt = await get(`SELECT a.*, t.kind, t.slug AS test_slug, l.id AS level_id, l.title AS level_title, l.slug AS level_slug
    FROM attempts a JOIN tests t ON t.id = a.test_id JOIN levels l ON l.id = t.level_id
    WHERE a.id = ? AND a.user_id = ? AND a.status = 'submitted'`, attemptId, req.user.id);
  if (!attempt) return res.status(404).json({ error: t('validation.notFound') });
  if (attempt.kind !== 'level') return res.status(400).json({ error: 'Sertifikat faqat daraja testi natijasi asosida beriladi.' });
  const settings = await getSettings();
  const threshold = Number(settings.certificate_threshold || 70);
  const percent = Number(attempt.max_score) ? Math.round((Number(attempt.score) / Number(attempt.max_score)) * 100) : 0;
  if (percent < threshold) {
    return res.status(400).json({ error: `Sertifikat uchun kamida ${threshold}% kerak. Sizning natijangiz: ${percent}%.` });
  }
  const existing = await get('SELECT * FROM certificates WHERE user_id = ? AND level_id = ? AND revoked = 0',
    req.user.id, attempt.level_id);
  if (existing) {
    return res.json({ ...serialize({ ...existing, level_title: attempt.level_title, level_slug: attempt.level_slug }), already_issued: true });
  }
  const name = String(req.body?.name || req.user.name || req.user.username).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80);
  const code = newCode();
  const info = await run(`INSERT INTO certificates (user_id, level_id, attempt_id, name, score, threshold, code)
    VALUES (?, ?, ?, ?, ?, ?, ?)`, req.user.id, attempt.level_id, attempt.id, name, percent, threshold, code);
  await run('INSERT INTO ai_usage (user_id, kind, model, ok) VALUES (?, ?, ?, 1)', req.user.id, 'certificate', 'pdf');
  const row = await get(`SELECT c.*, l.title AS level_title, l.slug AS level_slug FROM certificates c
    JOIN levels l ON l.id = c.level_id WHERE c.id = ?`, Number(info.lastInsertRowid));
  res.status(201).json(serialize(row));
}));

router.delete('/me/certificates/:id', requireUser, safe(async (req, res) => {
  const row = await get('SELECT id FROM certificates WHERE id = ? AND user_id = ?', num(req.params.id), req.user.id);
  if (!row) return res.status(404).json({ error: t('validation.notFound') });
  await run("UPDATE certificates SET revoked = 1, revoked_at = datetime('now') WHERE id = ?", row.id);
  res.json({ ok: true, message: 'Sertifikat bekor qilindi. Tekshirish havolasi endi haqiqiy emas.' });
}));

module.exports = router;
