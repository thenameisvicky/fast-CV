import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import type { ReactElement } from 'react';
import { api } from '@/api';
import { haptic } from '@/haptics';
import { receiveShare, useDraft } from '@/store/draft';
import { getPrefs, setPrefs } from '@/store/prefs';
import Craft from '../src/app/(tabs)/craft';
import Tracker from '../src/app/(tabs)/index';
import SignIn from '../src/app/sign-in';
import { ApiError } from '@jumpjob/shared';
import { resume, wire } from './fakes';

jest.mock('expo-secure-store', () => require('./fakes').secureStore);
jest.mock('expo-haptics', () => ({ ...jest.requireActual('expo-haptics'), performAndroidHapticsAsync: jest.fn(async () => {}) }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => false }) }));
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({ __esModule: true, default: ({ children }: any) => children }));
jest.mock('react-native-reanimated', () => require('./fakes').reanimated());

// before any test changes it
const defaultPrefs = getPrefs();
const buzz = Haptics.performAndroidHapticsAsync as jest.Mock;
const show = (ui: ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })}>{ui}</QueryClientProvider>);
beforeEach(() => {
  buzz.mockClear();
  setPrefs({ vibrate: true });
});

test('haptics are silent until switched on', () => {
  expect(defaultPrefs.vibrate).toBe(false);
  haptic('generated');
  setPrefs({ vibrate: false });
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
  expect(screen.getByRole('tab', { name: 'Saved, 1' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Move to Applied' }));
  await waitFor(() => expect(update).toHaveBeenCalledWith('1', { status: 'applied' }));
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Applied, 1' })).toBeTruthy());
  expect(screen.getByRole('tab', { name: 'Saved, 0' })).toBeTruthy();
  expect(buzz).toHaveBeenCalledTimes(1);
});

test('sign-in shows the server’s complaint beside its field', async () => {
  jest.spyOn(api, 'login').mockRejectedValue(new ApiError(422, 'validation_error', 'invalid', { email: 'invalid email' }));
  await show(<SignIn />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'nope');
  await fireEvent.press(screen.getAllByRole('button', { name: 'Log in' })[0]!);
  expect(await screen.findByText('invalid email')).toBeTruthy();
});

test('the password can be looked at, and the same form creates an account', async () => {
  const signup = jest.spyOn(api, 'signup').mockResolvedValue(undefined as never);
  await show(<SignIn />);
  const password = () => screen.getByLabelText('Password');
  expect(password().props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Show text' }));
  expect(password().props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole('tab', { name: 'Create account' }));
  await fireEvent.changeText(screen.getByLabelText('Email'), ' new@example.com ');
  await fireEvent.changeText(password(), 'password-123');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  await waitFor(() => expect(signup).toHaveBeenCalledWith('new@example.com', 'password-123'));
});

test('without credits, upgrade your plan opens the plans page', async () => {
  setPrefs({ mode: 'managed' });
  jest.spyOn(api, 'me').mockResolvedValue({ is_paid: false, credits_left: 0 } as never);
  jest.spyOn(api, 'resumes').mockResolvedValue([resume] as never);
  jest.spyOn(api, 'models').mockResolvedValue([] as never);
  await show(<Craft />);
  await fireEvent.press(await screen.findByText('upgrade your plan', {}, { timeout: 5000 }));
  expect(mockPush).toHaveBeenCalledWith('/plans');
});
