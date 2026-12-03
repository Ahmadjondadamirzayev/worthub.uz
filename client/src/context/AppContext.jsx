/** Global app state: auth, theme, settings, progress, favourites and toasts. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { t } from '../i18n';

const AppContext = createContext(null);
const THEME_KEY = 'worthub-theme';
const GUEST_FAVORITES = 'worthub-guest-favorites';

function initialTheme() {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [auth, setAuth] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState(initialTheme);
  const [toasts, setToasts] = useState([]);
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem(GUEST_FAVORITES) || '[]').map(Number); } catch { return []; }
  });
  const [progress, setProgress] = useState({});
  const [installEvent, setInstallEvent] = useState(null);
  const toastId = useRef(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const notify = useCallback((message, type = 'success') => {
    const id = ++toastId.current;
    setToasts((items) => [...items, { id, message, type }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3800);
  }, []);

  const dismissToast = useCallback((id) => setToasts((items) => items.filter((item) => item.id !== id)), []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.get('/auth/me');
      setAuth(data.user ? data : null);
      return data;
    } catch {
      setAuth(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    api.get('/site/settings').then(setSettings).catch(() => setSettings(null));
    refreshAuth();
    const onInstall = (event) => { event.preventDefault(); setInstallEvent(event); };
    window.addEventListener('beforeinstallprompt', onInstall);
    return () => window.removeEventListener('beforeinstallprompt', onInstall);
  }, [refreshAuth]);

  useEffect(() => {
    if (!auth?.user) return undefined;
    const beat = () => api.post('/auth/presence', {}).catch(() => {});
    beat();
    const timer = setInterval(beat, 60000);
    return () => clearInterval(timer);
  }, [auth?.user?.id]);

  useEffect(() => {
    if (!auth?.user) {
      setProgress({});
      return;
    }
    api.get('/me/progress').then(setProgress).catch(() => {});
    api.get('/me/favorites').then((rows) => setFavorites(rows.map((row) => Number(row.id)))).catch(() => {});
  }, [auth?.user?.id]);

  const login = useCallback(async (identifier, password) => {
    const data = await api.post('/auth/login', { identifier, password });
    setAuth(data);
    notify(data.message || t('notify.loggedIn'));
    return data;
  }, [notify]);

  const register = useCallback(async (payload) => {
    const data = await api.post('/auth/register', payload);
    setAuth(data);
    notify(data.message || t('notify.registered'));
    return data;
  }, [notify]);

  const logout = useCallback(async () => {
    await api.post('/auth/logout', {});
    setAuth(null);
    setProgress({});
    notify(t('notify.loggedOut'));
  }, [notify]);

  const toggleTheme = useCallback(() => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), []);

  const toggleFavorite = useCallback(async (wordId) => {
    const id = Number(wordId);
    const isFavorite = favorites.includes(id);
    setFavorites((items) => (isFavorite ? items.filter((item) => item !== id) : [...items, id]));
    if (auth?.user) {
      try {
        if (isFavorite) await api.delete(`/me/favorites/${id}`);
        else await api.post(`/me/favorites/${id}`, {});
      } catch (error) {
        notify(error.message, 'error');
      }
    } else {
      localStorage.setItem(GUEST_FAVORITES, JSON.stringify(favorites.filter((item) => item !== id).concat(isFavorite ? [] : [id])));
      notify(t('states.signInPrompt'));
    }
  }, [favorites, auth, notify]);

  const markProgress = useCallback(async (wordId, status, correct) => {
    setProgress((current) => ({
      ...current,
      [wordId]: { ...(current[wordId] || {}), status, word_id: wordId },
    }));
    if (!auth?.user) return null;
    try {
      const result = await api.post('/me/progress', { wordId, status, correct });
      return result;
    } catch (error) {
      notify(error.message, 'error');
      return null;
    }
  }, [auth, notify]);

  const saveScore = useCallback(async (game, score, lessonId = null) => {
    if (!auth?.user) return null;
    try {
      return await api.post('/me/scores', { game, score, lessonId });
    } catch (error) {
      notify(error.message || 'Natija saqlanmadi. Qayta urinib ko‘ring.', 'error');
      return null;
    }
  }, [auth, notify]);

  const updateGoal = useCallback(async (dailyGoal) => {
    if (!auth?.user) return null;
    const result = await api.post('/me/goal', { dailyGoal });
    setAuth((current) => ({ ...current, stats: { ...current.stats, daily_goal: dailyGoal } }));
    return result;
  }, [auth]);

  const installApp = useCallback(async () => {
    if (!installEvent) return false;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    return true;
  }, [installEvent]);

  const value = useMemo(() => ({
    settings, auth, authLoading, theme, toggleTheme, toasts, notify, dismissToast,
    favorites, toggleFavorite, progress, markProgress, saveScore, updateGoal,
    refreshAuth, login, register, logout, installEvent, installApp,
  }), [settings, auth, authLoading, theme, toggleTheme, toasts, notify, dismissToast,
    favorites, toggleFavorite, progress, markProgress, saveScore, updateGoal,
    refreshAuth, login, register, logout, installEvent, installApp]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
