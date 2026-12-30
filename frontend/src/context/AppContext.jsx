import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../lib/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const refreshSite = useCallback(async () => {
    try {
      const [sRes, secRes] = await Promise.all([api.get('/settings'), api.get('/sections')]);
      setSettings(sRes.data);
      setSections(secRes.data);
      applyTheme(sRes.data);
      if (sRes.data?.seo?.defaultMetaTitle) document.title = sRes.data.seo.defaultMetaTitle;
    } catch (err) {
      console.error('Failed to load site settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refreshSite(); }, [refreshSite]);

  const value = { settings, sections, loading, refreshSite, notify, toasts };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  return useContext(AppContext);
}

function applyTheme(s) {
  if (!s) return;
  const root = document.documentElement;
  const t = s.theme || {};
  const h = s.nav || {};
  const f = s.footer || {};
  root.style.setProperty('--brand-primary', t.primaryColor || '#0a6b5b');
  root.style.setProperty('--brand-secondary', t.secondaryColor || '#f4a261');
  root.style.setProperty('--brand-bg', t.backgroundColor || '#ffffff');
  root.style.setProperty('--brand-text', t.textColor || '#1f2937');
  root.style.setProperty('--brand-font', t.fontFamily || 'Inter, Arial, sans-serif');
  root.style.setProperty('--brand-font-size', `${t.baseFontSize || 16}px`);
  root.style.setProperty('--brand-radius', `${t.borderRadius || 10}px`);
  root.style.setProperty('--brand-container', `${t.containerWidth || 1200}px`);
  root.style.setProperty('--brand-section-space', `${t.sectionSpacing || 64}px`);
  root.style.setProperty('--nav-bg', h.backgroundColor || '#ffffff');
  root.style.setProperty('--nav-text', h.textColor || '#1f2937');
  root.style.setProperty('--nav-height', `${h.height || 72}px`);
  root.style.setProperty('--nav-spacing', `${h.spacing || 16}px`);
  root.style.setProperty('--nav-logo-size', `${h.logoSize || 54}px`);
  root.style.setProperty('--btn-bg', t.buttonBg || t.primaryColor || '#0a6b5b');
  root.style.setProperty('--btn-text', t.buttonText || '#ffffff');
  root.style.setProperty('--footer-bg', f.backgroundColor || '#0f2f2a');
  root.style.setProperty('--footer-text', f.textColor || '#e5f4f1');
}
