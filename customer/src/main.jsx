import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/material-symbols-outlined/fill.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/tailwind.css';
import App from './App';

try {
  const saved = localStorage.getItem('d2cabs-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved === 'dark' || (saved !== 'light' && prefersDark);
  if (isDark) {
    document.documentElement.classList.add('dark');
    document.documentElement.dataset.theme = 'dark';
  }
} catch {
  // ignore storage restrictions
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
