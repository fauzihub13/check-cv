'use client';

import { useEffect, useState } from 'react';
import { PixelMoonIcon, PixelSunIcon } from './PixelIcons';

const STORAGE_KEY = 'periksa-cv-theme';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  function toggle() {
    const nextDark = !dark;
    setDark(nextDark);
    if (nextDark) {
      document.documentElement.dataset.theme = 'dark';
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem(STORAGE_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      id="theme-toggle"
      aria-pressed={dark}
      aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      title={dark ? 'Mode terang' : 'Mode gelap'}
      onClick={toggle}
    >
      {dark ? <PixelSunIcon /> : <PixelMoonIcon />}
      <span className="theme-toggle-label">{dark ? 'Terang' : 'Gelap'}</span>
    </button>
  );
}
