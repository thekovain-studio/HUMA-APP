/** The five sections in the order the thread visits them. `dot` is in artwork pixels. */
export const SECTIONS = [
  { name: 'MUSC', label: 'Workouts', line: 'Every rep, remembered.', dot: [412, 318] },
  { name: 'NUTRI', label: 'Food and calories', line: 'Know what fuels you.', dot: [505, 465] },
  { name: 'HYDRA', label: 'Water', line: 'Stay in flow.', dot: [362, 525] },
  { name: 'BIO', label: 'Body metrics', line: 'See yourself change.', dot: [409, 275] },
  { name: 'REST', label: 'Sleep and recovery', line: 'Grow while you rest.', dot: [528, 322] },
] as const;

/** Story position: 0 to 4 are the sections, 5 is the whole body and the HUMA name. */
export const END = SECTIONS.length;
export const END_NAME = 'HUMA';
export const END_LINE = 'All of you. One place.';

/** Milliseconds for the thread to travel from one section to the next. */
export const TRAVEL_MS = 1200;
/** Milliseconds for the figure to weave itself together. */
export const WEAVE_MS = 2600;

export function ramp(t: number, from: number, to: number) {
  'worklet';
  const x = Math.min(Math.max((t - from) / (to - from), 0), 1);
  return x * x * (3 - 2 * x);
}

/** How brightly a section is lit: full on arrival, a faint glow afterwards, all back at the end. */
export function sectionLight(index: number, position: number) {
  'worklet';
  const arrived = ramp(position, index - 0.4, index);
  const settled = arrived * (1 - 0.8 * ramp(position, index, index + 0.6));
  return settled + (0.75 - settled) * ramp(position, END - 0.5, END);
}

/** Words are only up while the thread is at, or very near, their section. */
export function wordsLight(index: number, position: number) {
  'worklet';
  return 1 - ramp(Math.abs(position - index), 0.1, 0.42);
}
