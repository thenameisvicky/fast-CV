/** The phone's secure store, in memory. Jest mocks expo-secure-store with this. */
export const secure = new Map<string, string>();
export const secureStore = {
  getItemAsync: async (k: string) => secure.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void secure.set(k, v),
  deleteItemAsync: async (k: string) => void secure.delete(k),
};

export const resume = {
  id: 'r1',
  name: 'Backend',
  is_template: false,
  updated_at: '2026-12-01T00:00:00Z',
  content: { name: 'Asha Rao', summary: { id: 's1', text: 'Backend engineer.' } },
};

export const wire = (id: string, status: string) => ({
  id,
  status,
  created_at: '2026-12-01T00:00:00Z',
  title: `Engineer ${id}`,
  company: 'Acme',
  mode: 'byo',
  provider: 'gemini',
  model: 'm',
  job_url: null,
  contact: null,
});

/** The animation library, standing still: it needs the phone. Every entering and exiting style is a chain that ignores its settings. */
export function reanimated() {
  const { ScrollView, View } = require('react-native');
  const { createRef } = require('react');
  const chain: unknown = new Proxy(() => {}, { get: () => () => chain });
  return {
    __esModule: true,
    default: { ScrollView, View, createAnimatedComponent: (component: unknown) => component },
    Easing: { linear: 0, cubic: 0, out: () => 0 },
    FadeIn: chain,
    FadeInDown: chain,
    FadeOut: chain,
    LinearTransition: chain,
    cancelAnimation: () => {},
    interpolate: () => 0,
    useAnimatedRef: () => createRef(),
    useAnimatedScrollHandler: () => () => {},
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => true,
    useSharedValue: (value: number) => ({ value }),
    withRepeat: (v: number) => v,
    withTiming: (v: number) => v,
  };
}
