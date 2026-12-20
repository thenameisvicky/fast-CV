import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import type { ReactElement } from 'react';
import { api } from '@/api';
import { haptic } from '@/haptics';
import { receiveShare, useDraft } from '@/store/draft';
import { setPrefs } from '@/store/prefs';
import Tracker from '../src/app/(tabs)/tracker';
import SignIn from '../src/app/sign-in';
import { ApiError } from '@jumpjob/shared';
import { wire } from './fakes';

jest.mock('expo-secure-store', () => require('./fakes').secureStore);
jest.mock('expo-haptics', () => ({ ...jest.requireActual('expo-haptics'), performAndroidHapticsAsync: jest.fn(async () => {}) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => false }) }));
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({ __esModule: true, default: ({ children }: any) => children }));
jest.mock('react-native-reanimated', () => {
  const { ScrollView, View } = require('react-native');
  return {
    __esModule: true,
    default: { ScrollView, View },
    interpolate: () => 0,
    useAnimatedScrollHandler: () => () => {},
    useAnimatedStyle: () => ({}),
    useSharedValue: (value: number) => ({ value }),
    useReducedMotion: () => true,
    withRepeat: (v: number) => v,
    withTiming: (v: number) => v,
  };
});

const buzz = Haptics.performAndroidHapticsAsync as jest.Mock;
const show = (ui: ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}>{ui}</QueryClientProvider>);
beforeEach(() => {
  buzz.mockClear();
  setPrefs({ haptics: true });
});

test('haptics are silent when switched off', () => {
  haptic('generated');
  setPrefs({ haptics: false });
  haptic('generated');
  expect(buzz).toHaveBeenCalledTimes(1);
});

test('a shared link fills the link, shared text fills the job', async () => {
  const seen: ReturnType<typeof useDraft>[] = [];
  function Probe() {
    seen.push(useDraft());
    return null;
  }
  receiveShare('Platform Engineer at Acme https://jobs.example/1');
  await render(<Probe />);
  expect(seen.at(-1)).toEqual({ jobText: '', jobUrl: 'https://jobs.example/1' });
  const posting = `We are hiring a platform engineer. ${'You will run our services. '.repeat(5)}`;
  receiveShare(posting);
  await waitFor(() => expect(seen.at(-1)!.jobText).toBe(posting.trim()));
});

test('a job moved from the tracker changes stage, with one buzz', async () => {
  let status = 'saved';
  jest.spyOn(api, 'wires').mockImplementation(async () => [wire('1', status)] as never);
  const update = jest.spyOn(api, 'updateWire').mockImplementation(async (_id, changes) => {
    status = changes.status!;
    return {} as never;
  });
  await show(<Tracker />);
  await screen.findByText('Engineer 1');
  // a screen reader reaches the swipe actions by name
  await fireEvent(screen.getByTestId('swipe-row'), 'accessibilityAction', { nativeEvent: { actionName: 'Applied' } });
  await waitFor(() => expect(update).toHaveBeenCalledWith('1', { status: 'applied' }));
  await waitFor(() => expect(screen.queryByText('Engineer 1')).toBeNull());
  expect(buzz).toHaveBeenCalledTimes(1);
});

test('sign-in shows the server’s complaint beside its field', async () => {
  jest.spyOn(api, 'login').mockRejectedValue(new ApiError(422, 'validation_error', 'invalid', { email: 'invalid email' }));
  await show(<SignIn />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'nope');
  await fireEvent.press(screen.getAllByRole('button', { name: 'Log in' })[0]!);
  expect(await screen.findByText('invalid email')).toBeTruthy();
});
