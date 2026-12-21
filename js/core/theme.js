import { store } from './store.js';
import { readableBrand } from './color.js';
// Para acrescentar um tema: uma linha aqui e um bloco em css/themes.css.
export const THEMES = [
  { id: 'mare', name: 'Maré', colors: ['#0d4045', '#f4b63f'] },
  { id: 'figo', name: 'Figo', colors: ['#4a2147', '#ff9b7a'] },
  { id: 'cobalto', name: 'Cobalto', colors: ['#1d3480', '#b9ec5b'] },
];
export function applyTheme(prefs = store.prefs()) {
  const root = document.documentElement;
  if (!THEMES.some((t) => t.id === prefs.theme)) prefs = { ...prefs, theme: THEMES[0].id };
  for (const k of ['theme', 'mode', 'radius', 'text']) root.dataset[k] = prefs[k];
  const custom = readableBrand(prefs.brandColor);
  custom ? root.style.setProperty('--marca', custom) : root.style.removeProperty('--marca');
  const brand = getComputedStyle(root).getPropertyValue('--marca').trim();
  document.querySelector('meta[name=theme-color]').content = brand;
}
export function startTheme() { applyTheme(); store.on('prefs', () => applyTheme()); }
