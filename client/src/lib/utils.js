/** Shared browser-side helpers: search folding, audio, effects, images. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';

export function fold(value) {
  return String(value ?? '')
    .normalize('NFKC').toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02bd`´‘’]/g, '')
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function foldAe(value) {
  return String(value ?? '')
    .normalize('NFKC').toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02bd`´‘’]/g, '')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Pronounce a German word with the browser's de-DE voice. */
export function speak(text) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || ''));
    utterance.lang = 'de-DE';
    utterance.rate = 0.86;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const german = voices.find((voice) => /^de[-_]?/i.test(voice.lang));
    if (german) utterance.voice = german;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function haptic(ms = 18) {
  try {
    // Browsers block vibration until the page has received a real user gesture.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch { /* unsupported */ }
}

/** Lightweight DOM confetti — no extra dependency, respects reduced motion. */
export function confetti(count = 26) {
  if (typeof document === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#ff5533', '#f6c445', '#0e8f82', '#2663d9', '#d43a6d'];
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('i');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.35}s`;
    piece.style.transform = `rotate(${Math.random() * 180}deg)`;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 2200);
  }
}

export function shuffle(list) {
  const array = [...list];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export function sample(list, size) {
  return shuffle(list).slice(0, size);
}

export function articleClass(article) {
  return article ? `article article-${article}` : 'article';
}

export function formatNumber(value) {
  return new Intl.NumberFormat('uz-UZ').format(Number(value || 0));
}

export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

/** Debounce any fast-changing value (search input). */
export function useDebounced(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Fetch a single optimised Unsplash image through the server proxy. */
export function useImage(query, { track = false } = {}) {
  const [image, setImage] = useState(null);
  const tracked = useRef(false);
  useEffect(() => {
    let active = true;
    setImage(null);
    if (!query) return () => { active = false; };
    api.get(`/images?query=${encodeURIComponent(query)}`)
      .then((data) => { if (active) setImage(data); })
      .catch(() => { if (active) setImage(null); });
    return () => { active = false; };
  }, [query]);
  useEffect(() => {
    if (track && image?.id && !tracked.current) {
      tracked.current = true;
      api.post('/images/track', { id: image.id }).catch(() => {});
    }
  }, [image, track]);
  return image;
}

/** Copy text to clipboard with a graceful fallback. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(String(text));
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = String(text);
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
