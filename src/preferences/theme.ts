import { readStored, writeStored } from '../storage';

const KEY = 'efb.theme.v1';
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

const parse = (raw: unknown) => THEMES.find((theme) => theme === raw) ?? null;
const darkQuery = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)');

export const chosenTheme = (): Theme => readStored(KEY, parse) ?? 'system';

/** Puts the theme on the page; the stylesheet does the rest. */
export function applyTheme(theme: Theme = chosenTheme()): void {
  const dark = theme === 'dark' || (theme === 'system' && darkQuery()?.matches === true);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12141c' : '#ffffff');
}

export function chooseTheme(theme: Theme): void {
  writeStored(KEY, theme);
  applyTheme(theme);
}

/** Applies the theme and keeps following the phone when it switches. */
export function watchTheme(): void {
  applyTheme();
  darkQuery()?.addEventListener('change', () => applyTheme());
}
