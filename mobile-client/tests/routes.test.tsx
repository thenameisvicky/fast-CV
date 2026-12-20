import { act, renderHook, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { auth } from '@/api/session';
import { useDraft } from '@/store/draft';
import { redirectSystemPath } from '../src/app/+native-intent';
import { secure } from './fakes';

jest.mock('expo-secure-store', () => require('./fakes').secureStore);
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
// only where the app lands matters here, and the animated page frame cannot run under Jest
jest.mock('@/ui/Screen', () => ({ Screen: ({ children }: any) => children }));
jest.mock('@/ui/States', () => ({ Skeleton: () => null, ErrorState: () => null, Notice: () => null, Empty: () => null }));

const settle = () => act(async () => void (await jest.advanceTimersByTimeAsync(2000)));

// the real screens and layouts, as the phone loads them
test('start, sign in and sign out each land on a real screen', async () => {
  secure.clear();
  await renderRouter('./src/app');
  await settle();
  expect(screen).toHavePathname('/sign-in');
  expect(screen.getByLabelText('Email')).toBeTruthy();

  await act(async () => auth.set({ status: 'in' }));
  await settle();
  expect(screen).toHavePathname('/');

  await act(async () => auth.set({ status: 'out' }));
  await settle();
  expect(screen).toHavePathname('/sign-in');
}, 60_000);

test('links from outside lead home, and shared text is kept', async () => {
  const link = (path: string) => redirectSystemPath({ path, initial: true });
  expect(link('jumpjob://auth?code=1&state=2')).toBe('/');
  expect(link('jumpjob://share?text=https%3A%2F%2Fjobs.example%2F9')).toBe('/');
  expect(link('jumpjob://model')).toBe('jumpjob://model');
  expect(link('exp://192.168.1.2:8081')).toBe('exp://192.168.1.2:8081');

  const { result } = await renderHook(useDraft);
  expect(result.current.jobUrl).toBe('https://jobs.example/9');
});
