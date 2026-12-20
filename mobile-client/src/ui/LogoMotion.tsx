import { createContext, memo, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { CASE, SCENES, type Prop, type SceneName, type Step } from '@jumpjob/shared';
import { useTheme } from '@/theme/theme';
import { colors as themes } from '@/theme/tokens';

/** The logo's moving shapes, as letters. Made by scripts/logo-font.mjs from the web logo. */
export const LOGO_FONT = { JumpJobMotion: require('../../assets/logo-motion.otf') };
const ROCKET = 0xe100;
const FLAME = 0xe101;
const STREAKS = 0xe102;
const DOTS = 0xe103;
const INK = '#1b1b1d';
const PAPER = '#fffdf8';
const HOT = '#fff3c4';

/** `launch` is the logo arriving, `craft` keeps its lightning going, the rest are scenes. */
export type Loading = SceneName | 'launch' | 'craft';

/** On a green page the suitcase is light and the rocket green, as it is in the dark theme. */
const OnGreen = createContext(false);
function useLogoColors() {
  const { colors } = useTheme();
  const { logoCase, logoRocket } = useContext(OnGreen) ? themes.dark : colors;
  return { accent: colors.accent, logoCase, logoRocket };
}

/** Every place below is in the logo's own units; `u` is how big one is on this screen. */
type Unit = { u: number };
const box = (u: number, x: number, y: number, width: number, height: number): ViewStyle => ({
  position: 'absolute',
  left: x * u,
  top: y * u,
  width: width * u,
  height: height * u,
});

/** Where a thing is at a moment, between the two steps either side of it. */
function between(steps: Step[], t: number) {
  'worklet';
  let i = 1;
  while (i < steps.length - 1 && steps[i]!.at < t) i++;
  const a = steps[i - 1]!;
  const b = steps[i]!;
  const part = b.at > a.at ? Math.min(Math.max((t - a.at) / (b.at - a.at), 0), 1) : 1;
  const f = part * part * (3 - 2 * part);
  const mix = (from: number, to: number) => from + (to - from) * f;
  return {
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    turn: mix(a.turn ?? 0, b.turn ?? 0),
    scale: mix(a.scale ?? 1, b.scale ?? 1),
    show: mix(a.show ?? 1, b.show ?? 1),
  };
}

/** Moves what is inside it through the steps. */
function Moving({ u, clock, steps, style, children }: Unit & { clock: SharedValue<number>; steps: Step[]; style?: ViewStyle; children: ReactNode }) {
  const moved = useAnimatedStyle(() => {
    const at = between(steps, clock.value);
    return {
      opacity: at.show,
      transform: [{ translateX: at.x * u }, { translateY: at.y * u }, { rotate: `${at.turn}deg` }, { scale: at.scale }],
    };
  });
  return <Animated.View style={[styles.origin, style, moved]}>{children}</Animated.View>;
}

/** One shape of the font. A letter covers 360 by 360 units, from -80. */
const Letter = ({ u, code, color, x = 0, y = 0 }: Unit & { code: number; color: string; x?: number; y?: number }) => (
  <Text
    allowFontScaling={false}
    style={[
      box(u, -80 - x, -80 - y, 364, 360),
      { fontFamily: 'JumpJobMotion', fontSize: 360 * u, lineHeight: 360 * u, includeFontPadding: false, color },
    ]}
  >
    {String.fromCharCode(code)}
  </Text>
);

/** The suitcase; what is put inside is cut off at its edge. */
const Case = memo(function Case({ u, children }: Unit & { children?: ReactNode }) {
  const colors = useLogoColors();
  const strap = { borderRadius: 2.5 * u, backgroundColor: colors.accent };
  return (
    <>
      <View
        style={[
          box(u, 63.5, 23.5, 73, 40),
          { borderWidth: 13 * u, borderBottomWidth: 0, borderTopLeftRadius: 22.5 * u, borderTopRightRadius: 22.5 * u, borderColor: colors.logoCase },
        ]}
      />
      <View style={[box(u, 14, 54, 172, 130), { borderRadius: 24 * u, backgroundColor: colors.logoCase, overflow: 'hidden' }]}>{children}</View>
      <View style={[box(u, 37.5, 43.5, 21, 31), strap]} />
      <View style={[box(u, 141.5, 43.5, 21, 31), strap]} />
    </>
  );
});

const Rocket = ({ u, color, inside }: Unit & { color: string; inside?: boolean }) => {
  const { colors } = useTheme();
  const from = inside ? { x: 14, y: 54 } : {};
  return (
    <>
      <Letter u={u} code={ROCKET} color={color} {...from} />
      <Letter u={u} code={FLAME} color={colors.accent} {...from} />
    </>
  );
};

// The arrival: in fast, a step too far, yanked back, then still. The same moments as logo.css.
const FLY_MS = 1500;
const FLY: Step[] = [
  { at: 0, x: -190, y: 190 },
  { at: 0.28, x: 17, y: -17 },
  { at: 0.33, x: -9, y: 9 },
  { at: 0.38, x: 6, y: -6 },
  { at: 0.43, x: -3, y: 3 },
  { at: 0.48, x: 0, y: 0 },
  { at: 1, x: 0, y: 0 },
];
const HIT: Step[] = [
  { at: 0, x: 0, y: 0 },
  { at: 0.26, x: 0, y: 0 },
  { at: 0.29, x: 11, y: -9, turn: 5 },
  { at: 0.34, x: -6, y: 3, turn: -3 },
  { at: 0.39, x: 4, y: -2, turn: 1.5 },
  { at: 0.45, x: 0, y: 0 },
  { at: 1, x: 0, y: 0 },
];
const seen = (...moments: [at: number, show: number, scale?: number][]): Step[] => moments.map(([at, show, scale]) => ({ at, x: 0, y: 0, show, scale }));
const STREAK = seen([0, 0], [0.14, 0], [0.22, 1], [0.29, 1], [0.38, 0], [1, 0]);
const FLASH = seen([0, 0], [0.27, 0], [0.29, 0.95], [0.36, 0], [1, 0]);
const BURST = seen([0, 0, 0.5], [0.27, 0, 0.5], [0.31, 1, 0.7], [0.58, 0, 1.22], [1, 0, 1.22]);

const POSE_MS = 70;
const POSES = 8;
const ORBIT = [true, false, true, false];

/** Which held pose each of the four currents is in, or -1. They jump; nothing is tweened. */
function usePoses(on: boolean, loop: boolean) {
  const [poses, setPoses] = useState([-1, -1, -1, -1]);
  useEffect(() => {
    if (!on) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const now = Date.now() - start;
      setPoses(
        ORBIT.map((_, n) => {
          const first = now - 420 - n * 130;
          if (first >= 0 && first < POSES * POSE_MS) return Math.floor(first / POSE_MS);
          const again = now - 1600 - n * 700;
          if (!loop || again < 0) return -1;
          const k = Math.floor((again % 2800) / POSE_MS);
          return k < POSES ? k : -1;
        }),
      );
      if (!loop && now > FLY_MS) clearInterval(timer);
    }, POSE_MS);
    return () => clearInterval(timer);
  }, [on, loop]);
  return poses;
}

function Lightning({ u, poses, near }: Unit & { poses: number[]; near: boolean }) {
  const { colors, scheme } = useTheme();
  const dark = scheme === 'dark';
  return poses.map((k, n) => {
    // an orbit is drawn twice: whole behind the case, and its near half in front of it
    if (k < 0 || (!near && !ORBIT[n])) return null;
    const code = 0xe000 + n * 8 + k + (near && ORBIT[n] ? 96 : 0);
    return (
      <View key={n} style={styles.origin}>
        <Letter u={u} code={code + 64} color={dark ? HOT : colors.accent} />
        {!dark && <Letter u={u} code={code} color={INK} />}
        <Letter u={u} code={code + 32} color={colors.accent} />
      </View>
    );
  });
}

function Arriving({ u, loop }: Unit & { loop: boolean }) {
  const colors = useLogoColors();
  const clock = useSharedValue(0);
  const poses = usePoses(true, loop);
  useEffect(() => {
    clock.value = withTiming(1, { duration: FLY_MS, easing: Easing.linear });
    return () => cancelAnimation(clock);
  }, [clock]);
  const whole = box(u, 0, 0, 200, 220);
  return (
    <>
      <Moving u={u} clock={clock} steps={BURST} style={whole}>
        <Letter u={u} code={DOTS} color={colors.accent} />
      </Moving>
      <Lightning u={u} poses={poses} near={false} />
      <Moving u={u} clock={clock} steps={STREAK}>
        <Letter u={u} code={STREAKS} color={colors.accent} />
      </Moving>
      <Moving u={u} clock={clock} steps={FLY}>
        <Rocket u={u} color={colors.logoCase} />
      </Moving>
      <Moving u={u} clock={clock} steps={HIT} style={whole}>
        <Case u={u}>
          {/* inside the case the rocket changes colour as it crosses the edge */}
          <Moving u={u} clock={clock} steps={FLY}>
            <Rocket u={u} color={colors.logoRocket} inside />
          </Moving>
          <Moving u={u} clock={clock} steps={FLASH} style={box(u, 0, 0, 172, 130)}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: HOT }]} />
          </Moving>
        </Case>
      </Moving>
      <Lightning u={u} poses={poses} near />
    </>
  );
}

const StillLogo = ({ u }: Unit) => {
  const colors = useLogoColors();
  return (
    <Case u={u}>
      <Rocket u={u} color={colors.logoRocket} inside />
    </Case>
  );
};

const SIZE: Record<Prop['kind'], [number, number]> = { sheet: [66, 84], coin: [38, 38], key: [78, 40], bar: [22, 104], ring: [20, 20], dot: [20, 20] };

function Thing({ u, kind }: Unit & { kind: Prop['kind'] }) {
  const { colors } = useTheme();
  const gold = { backgroundColor: colors.accent, borderColor: INK, borderWidth: 3 * u };
  const round = { borderRadius: 100 * u };
  if (kind === 'sheet') {
    return (
      <View style={[styles.fill, { backgroundColor: PAPER, borderColor: INK, borderWidth: 3 * u, borderRadius: 6 * u, padding: 9 * u, gap: 8 * u }]}>
        {[26, 42, 42, 30].map((width, i) => (
          <View key={i} style={{ width: width * u, height: 4 * u, borderRadius: 2 * u, backgroundColor: INK, opacity: 0.45 }} />
        ))}
      </View>
    );
  }
  if (kind === 'key') {
    return (
      <>
        <View style={[box(u, 0, 14, 44, 12), gold]} />
        <View style={[box(u, 4, 23, 8, 12), gold]} />
        <View style={[box(u, 16, 23, 8, 10), gold]} />
        <View style={[box(u, 38, 0, 40, 40), round, { borderWidth: 12 * u, borderColor: colors.accent }]} />
      </>
    );
  }
  if (kind === 'ring') return <View style={[styles.fill, round, { borderWidth: 3 * u, borderColor: colors.secondary, opacity: 0.6 }]} />;
  return (
    <View style={[styles.fill, gold, kind === 'bar' ? { borderRadius: 4 * u } : round]}>
      {kind === 'coin' && <View style={[styles.fill, round, { margin: 5 * u, borderWidth: 3 * u, borderColor: INK, opacity: 0.45 }]} />}
    </View>
  );
}

function Playing({ u, name }: Unit & { name: SceneName }) {
  const { ms, case: moves, props } = SCENES[name];
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.value = 0;
    clock.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [clock, ms]);
  const layer = (front: boolean) =>
    props
      .filter((p) => !!p.front === front)
      .map((p, i) => {
        const [w, h] = SIZE[p.kind];
        return (
          <Moving key={i} u={u} clock={clock} steps={p.steps} style={box(u, -w / 2, -h / 2, w, h)}>
            <Thing u={u} kind={p.kind} />
          </Moving>
        );
      });
  return (
    <>
      {layer(false)}
      <Moving u={u} clock={clock} steps={moves} style={box(u, -CASE.x, -CASE.y, CASE.x * 2, CASE.y * 2)}>
        <StillLogo u={u} />
      </Moving>
      {layer(true)}
    </>
  );
}

export function LogoMotion({ size, action, onGreen = false }: { size: number; action: Loading; onGreen?: boolean }) {
  const still = useReducedMotion();
  const u = size / 184;
  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {/* the logo's drawing starts at 8, 15 */}
      <View style={{ position: 'absolute', left: -8 * u, top: -15 * u }}>
        <OnGreen value={onGreen}>
          {still ? <StillLogo u={u} /> : action === 'launch' || action === 'craft' ? <Arriving key={action} u={u} loop={action === 'craft'} /> : <Playing key={action} u={u} name={action} />}
        </OnGreen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: 0, top: 0 },
  fill: { flex: 1 },
});
