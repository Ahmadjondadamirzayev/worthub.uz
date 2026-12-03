/** Small image upload helper: Vercel Blob in production, local uploads/ in dev. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { put, del } = require('@vercel/blob');
const config = require('./config');

if (!config.blob.enabled) fs.mkdirSync(config.uploadDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.mimetype)) callback(null, true);
    else callback(new Error('Faqat rasm fayllari (PNG, JPG, WEBP) yuklanadi'));
  },
});

async function saveImage(file) {
  const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg';
  const name = `${crypto.randomBytes(12).toString('hex')}${ext}`;
  if (config.blob.enabled) {
    const blob = await put(name, file.buffer, { access: 'public', token: config.blob.token, contentType: file.mimetype });
    return blob.url;
  }
  await fs.promises.writeFile(path.join(config.uploadDir, name), file.buffer);
  return `/uploads/${name}`;
}

async function removeImage(url) {
  if (!url) return;
  if (url.startsWith('blob:')) return;
  if (config.blob.enabled && url.startsWith('https://')) {
    try { await del(url, { token: config.blob.token }); } catch { /* already gone */ }
    return;
  }
  if (url.startsWith('/uploads/')) {
    const name = path.basename(url);
    try { await fs.promises.unlink(path.join(config.uploadDir, name)); } catch { /* already gone */ }
  }
}

module.exports = { upload, saveImage, removeImage };
