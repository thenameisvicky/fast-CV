import type { TextStyle } from 'react-native';

/** Emerald pine, ochre gold, warm alabaster, obsidian: the same values as the dashboard. */
export const colors = {
  light: {
    background: '#fbf7ef',
    surface: '#fffdf8',
    muted: '#f1e8d7',
    text: '#1b1b1d',
    secondary: '#665f51',
    border: '#e2d7c2',
    primary: '#1f6f54',
    onPrimary: '#fbf7ef',
    accent: '#caa228',
    destructive: '#a8321f',
    scrim: 'rgba(0,0,0,0.4)',
  },
  dark: {
    background: '#131315',
    surface: '#1b1b1d',
    muted: '#29282a',
    text: '#f1e8d7',
    secondary: '#b3aa99',
    border: '#363436',
    primary: '#1f6f54',
    onPrimary: '#fbf7ef',
    accent: '#caa228',
    destructive: '#f08a78',
    scrim: 'rgba(0,0,0,0.65)',
  },
};
export type Colors = typeof colors.light;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { s: 8, m: 12, l: 20 } as const;
/** Android's smallest comfortable target. */
export const TOUCH = 48;
export const MOTION_MS = 200;
/** Text keeps growing with the system setting up to here, where fixed rows would break. */
export const MAX_FONT_SCALE = 2;

/** System font, Material sizes. */
export const type = {
  largeTitle: { fontSize: 32, lineHeight: 40, fontWeight: '600' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  headline: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  callout: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  footnote: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  caption: { fontSize: 11, lineHeight: 16, fontWeight: '500' },
} satisfies Record<string, TextStyle>;
export type TypeRole = keyof typeof type;
