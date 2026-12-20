export type Theme = 'light' | 'dark';
const KEY = 'jumpjob.theme';

export const currentTheme = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

export function setTheme(theme: Theme) {
  const change = () => document.documentElement.classList.toggle('dark', theme === 'dark');
  // a cross-fade where the browser can do one
  if (document.startViewTransition) document.startViewTransition(() => void change());
  else change();
  localStorage.setItem(KEY, theme);
}

/** Runs before the page paints, so a dark theme does not flash white. Light is the default. */
export const THEME_SCRIPT = `if(localStorage.getItem('${KEY}')==='dark')document.documentElement.classList.add('dark')`;
