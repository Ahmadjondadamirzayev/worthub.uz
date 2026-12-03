import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'Worthub';

/** Per-page document title + Open Graph metadata. */
export default function SEOHead({ title, description, image = '/og-image.svg' }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const fullTitle = title ? `${title} — ${SITE}` : `${SITE} — Nemis–o‘zbek lug‘ati`;
    const desc = description || 'Worthub bilan nemis tilini o‘yinlar, lug‘at va aqlli takrorlash orqali o‘rganing.';
    document.title = fullTitle;
    const setMeta = (selector, attr, value, content) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attr, value);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[property="og:url"]', 'property', 'og:url', `${window.location.origin}${pathname}`);
    setMeta('meta[property="og:image"]', 'property', 'og:image', `${window.location.origin}${image}`);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  }, [title, description, image, pathname]);
  return null;
}
