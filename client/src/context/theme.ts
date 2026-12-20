export type Theme = 'light' | 'dark';
const KEY = 'jumpjob.theme';

export const currentTheme = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem(KEY, theme);
}

/** Runs before the page paints, so a dark theme does not flash white. Light is the default. */
export const THEME_SCRIPT = `if(localStorage.getItem('${KEY}')==='dark')document.documentElement.classList.add('dark')`;
