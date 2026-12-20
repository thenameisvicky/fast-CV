import { receiveShare } from '@/store/draft';

/**
 * Links from outside, before the router sees them. Neither has a screen of its own:
 * jumpjob://share?text=... is another app's share button, and jumpjob://auth is the browser coming back
 * from Google or GitHub (finished by whoever opened it).
 * A share leads to Craft and a sign-in leads home.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  const link = /^(?:jumpjob:\/\/|\/)\/?(share|auth)\/?(?:\?(.*))?$/.exec(path);
  if (!link) return path;
  const text = link[1] === 'share' && new URLSearchParams(link[2]).get('text');
  if (!text) return '/';
  receiveShare(text);
  return '/craft';
}
