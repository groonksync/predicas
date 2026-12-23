import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Mostrar barra de scroll solo mientras se mueve y ocultarla automáticamente
if (typeof window !== 'undefined') {
  const timers = new WeakMap<EventTarget, number>();
  document.addEventListener(
    'scroll',
    (e) => {
      const target = e.target;
      const el = target === document ? document.documentElement : (target as HTMLElement | null);
      if (!el || !el.classList) return;
      el.classList.add('is-scrolling');
      const prev = timers.get(el);
      if (prev) window.clearTimeout(prev);
      const t = window.setTimeout(() => {
        el.classList.remove('is-scrolling');
        timers.delete(el);
      }, 900);
      timers.set(el, t);
    },
    { capture: true, passive: true }
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
