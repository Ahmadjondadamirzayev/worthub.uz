/** Generate PWA PNG icons without any image dependency (pure Node + zlib). */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};

function distance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function makeIcon(size, maskable) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const scale = maskable ? 0.72 : 0.84;
  const inset = (1 - scale) / 2;
  const points = [0.16, 0.34, 0.5, 0.66, 0.84].map((x, index) => [
    size * (inset + x * scale),
    size * (inset + (index % 2 === 0 ? 0.23 : 0.77) * scale),
  ]);
  const weight = size * (maskable ? 0.055 : 0.07);
  let offset = 0;
  for (let y = 0; y < size; y += 1) {
    raw[offset++] = 0; // filter: none
    for (let x = 0; x < size; x += 1) {
      let coral = false;
      for (let i = 0; i < points.length - 1; i += 1) {
        if (distance(x, y, ...points[i], ...points[i + 1]) < weight / 2) { coral = true; break; }
      }
      const [r, g, b] = coral ? [255, 85, 51] : [23, 26, 23];
      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = path.resolve(__dirname, '../client/public');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'icon-192.png'), makeIcon(192, false));
fs.writeFileSync(path.join(out, 'icon-512.png'), makeIcon(512, false));
fs.writeFileSync(path.join(out, 'icon-maskable-512.png'), makeIcon(512, true));
console.log('Generated 3 PWA icons in client/public/');
