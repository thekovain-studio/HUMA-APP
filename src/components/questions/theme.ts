export const INK = '#2B2A35';
export const VIOLET = '#8258EE';
export const THIN = 'Outfit_200ExtraLight';
export const LIGHT = 'Outfit_300Light';
/** Keeps large system text from pushing the controls off these fixed layouts. */
export const MAX_TEXT = 1.2;

/** The BMI scale, as shares of the screen. */
export const SCALE_LEFT = 0.11;
export const SCALE_RIGHT = 0.89;
export const SCALE_Y = 0.62;

const LOWEST = 15;
const HIGHEST = 40;

/** Where a BMI sits across the screen, 0 to 1. Extreme values rest at the ends. */
export function scaleAt(bmi: number) {
  const share = Math.min(Math.max((bmi - LOWEST) / (HIGHEST - LOWEST), 0), 1);
  return SCALE_LEFT + share * (SCALE_RIGHT - SCALE_LEFT);
}
