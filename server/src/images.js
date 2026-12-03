/** Server-side Unsplash proxy. The access key never leaves the server. */
const config = require('./config');
const { get, run } = require('./db');

const TTL = 7 * 24 * 60 * 60 * 1000;
const FALLBACK = { url: null, photographer: '', photographerUrl: '', id: '', attribution: '' };

function optimise(raw) {
  const separator = raw.includes('?') ? '&' : '?';
  return `${raw}${separator}w=800&auto=format&fit=crop&q=75`;
}

/** Search Unsplash, cache the result, and return fields safe for the browser. */
async function searchImage(rawQuery) {
  const query = String(rawQuery || '').trim().slice(0, 120);
  if (!query) return FALLBACK;

  const cached = await get('SELECT * FROM images_cache WHERE query = ?', query);
  if (cached && Date.now() - Number(cached.created_at) < TTL && cached.url) {
    return {
      url: cached.url,
      photographer: cached.photographer,
      photographerUrl: cached.photographer_url,
      id: cached.unsplash_id,
      attribution: `Foto: ${cached.photographer} / Unsplash`,
    };
  }

  if (!config.unsplash.accessKey) return FALLBACK;

  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&client_id=${encodeURIComponent(config.unsplash.accessKey)}`;
    const response = await fetch(url, { headers: { 'Accept-Version': 'v1' }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) return FALLBACK;
    const data = await response.json();
    const photo = data?.results?.[0];
    if (!photo) {
      await run('INSERT OR REPLACE INTO images_cache (query, url, photographer, photographer_url, unsplash_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        query, '', '', '', '', Date.now());
      return FALLBACK;
    }
    const image = {
      url: optimise(photo.urls.raw),
      photographer: photo.user?.name || 'Unsplash',
      photographerUrl: photo.user?.links?.html || 'https://unsplash.com',
      id: photo.id || '',
      attribution: `Foto: ${photo.user?.name || 'Unsplash'} / Unsplash`,
    };
    await run('INSERT OR REPLACE INTO images_cache (query, url, photographer, photographer_url, unsplash_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      query, image.url, image.photographer, image.photographerUrl, image.id, Date.now());
    return image;
  } catch {
    return FALLBACK;
  }
}

/** Unsplash guidelines: notify the API when a returned photo is actually used. */
async function trackDownload(id) {
  if (!config.unsplash.accessKey || !id) return false;
  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/${encodeURIComponent(id)}/download?client_id=${encodeURIComponent(config.unsplash.accessKey)}`,
      { method: 'POST', signal: AbortSignal.timeout(5000) }
    );
    return response.ok;
  } catch {
    return false;
  }
}

module.exports = { searchImage, trackDownload };
