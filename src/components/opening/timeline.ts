/** Opening sequence, in seconds. It runs for ten, leaving time to play with the energy. */
export const LINES = [
  { text: ['Want to change', 'your life?'], start: 0.9, end: 3.5 },
  { text: ['Start with', 'today.'], start: 3.5, end: 5.8 },
  { text: ['One rep.', 'One meal.'], start: 5.8, end: 8.1 },
] as const;

export const BRAND = 'HUMA';
export const BRAND_START = 8.2;
/** The brand is fully in and the button can be pressed. */
export const SETTLED = 10;

/** Seconds the finished scene waits before moving on by itself. */
export const AUTO_START = 10;

const FADE = 0.5;

function ramp(t: number, from: number, to: number) {
  'worklet';
  const x = Math.min(Math.max((t - from) / (to - from), 0), 1);
  return x * x * (3 - 2 * x);
}

export function lineOpacity(t: number, start: number, end: number) {
  'worklet';
  return ramp(t, start, start + FADE) * (1 - ramp(t, end - FADE, end));
}

export function brandOpacity(t: number) {
  'worklet';
  return ramp(t, BRAND_START, SETTLED - 0.5);
}

/** How far the energy has poured out of the door, 0 to 1. */
export function pourProgress(t: number) {
  'worklet';
  return ramp(t, 0.5, 4.2);
}

/** How lit the door and its halo are, 0 to 1. */
export function doorGlow(t: number) {
  'worklet';
  return ramp(t, 0, 1.4);
}

/** Extra brightness in the energy as the brand arrives. */
export function surge(t: number) {
  'worklet';
  return ramp(t, 7.8, 9) * (1 - 0.7 * ramp(t, 9, 11));
}

/** Seconds from the swipe to the next screen. */
export const LAUNCH = 3;
/** Seconds into the launch when the light is almost white. */
export const CLEARING = 2.45;

/** Words clear out of the way as the door lifts. `launch` is seconds since the swipe. */
export function wordsDuringLaunch(launch: number) {
  'worklet';
  return 1 - ramp(launch, 0, 0.6);
}

/** Heavy at first, then gone: how far the door has climbed, in artwork heights. */
export function doorRise(launch: number) {
  'worklet';
  return 0.42 * Math.pow(launch, 2.4);
}

/** Distance the energy has rushed. It keeps accelerating until the end. */
export function rushDistance(launch: number) {
  'worklet';
  return 1.1 * Math.pow(launch, 2.6);
}
