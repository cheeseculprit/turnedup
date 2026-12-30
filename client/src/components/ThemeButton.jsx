import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from './Icon.jsx';

const root = document.documentElement;
const barColor = (dark) => { document.querySelector('meta[name=theme-color]').content = dark ? '#211b36' : '#ffcb2e'; };
barColor(root.dataset.theme === 'dark');

export function ThemeButton() {
  const [dark, setDark] = useState(root.dataset.theme === 'dark');

  function change(e) {
    const next = !dark;
    const apply = () => {
      root.dataset.theme = next ? 'dark' : 'light';
      barColor(next);
      flushSync(() => setDark(next));
    };
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* it still changes, it just isn't remembered */ }

    // Older browsers, and people who asked for less motion, get a plain switch.
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    // The light shrinks into the button when it goes off, and spreads from it when it comes on.
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    root.style.setProperty('--lamp', `${x}px ${y}px`);
    root.style.setProperty('--reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    document.startViewTransition(apply).ready.catch(() => { /* a second tap cut this one short */ });
  }
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button type="button" className="theme" aria-label={label} title={label} onClick={change}>
      <Icon key={String(dark)} name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
