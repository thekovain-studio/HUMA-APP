export const GOALS = [
  { id: 'muscle', label: 'Build muscle' },
  { id: 'fat', label: 'Lose fat' },
  { id: 'strength', label: 'Get stronger' },
  { id: 'food', label: 'Eat better' },
  { id: 'health', label: 'Feel healthier' },
] as const;

export const SEXES = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'unspecified', label: 'Prefer not to say' },
] as const;

export type Goal = (typeof GOALS)[number]['id'];
export type Sex = (typeof SEXES)[number]['id'];
export type Units = 'metric' | 'imperial';

/** Everything is kept in metric; `units` only decides how it is shown. */
export type Profile = {
  goal?: Goal;
  birthYear?: number;
  /** Only when the full birthday was given. Month is 1 to 12. */
  birthMonth?: number;
  birthDay?: number;
  sex?: Sex;
  units: Units;
  heightCm?: number;
  weightKg?: number;
  /** When the weight was entered, so it can be the first point on the BIO chart. */
  weightAt?: string;
};

export const CM_PER_INCH = 2.54;
export const KG_PER_POUND = 0.45359237;

export const HEALTHY_FROM = 18.5;
export const HEALTHY_TO = 24.9;

/** To one decimal, so the label always agrees with the number on screen. */
export function bmiOf(heightCm: number, weightKg: number) {
  const metres = heightCm / 100;
  return Math.round((weightKg / (metres * metres)) * 10) / 10;
}

/** How the figure on screen is reshaped: 0 girth and 1 tall is the artwork as drawn. */
export function bodyShape(heightCm: number, weightKg: number) {
  const clamp = (value: number, from: number, to: number) => Math.min(Math.max(value, from), to);
  return {
    girth: clamp((bmiOf(heightCm, weightKg) - 22) / 14, -0.45, 1),
    tall: clamp(0.82 + ((heightCm - 130) / 70) * 0.18, 0.78, 1),
  };
}

export function bmiResult(bmi: number) {
  const range = `${HEALTHY_FROM} to ${HEALTHY_TO}`;
  if (bmi < 18.5) {
    return { label: 'Underweight', line: `Let's build you up to the healthy range, ${range}.` };
  }
  if (bmi < 25) {
    return { label: 'Healthy', line: "You're in the healthy range. Let's keep you there." };
  }
  if (bmi < 30) {
    return { label: 'Overweight', line: `We can get you to the healthy range, ${range}.` };
  }
  return { label: 'Obese', line: `We'll get there step by step. The healthy range is ${range}.` };
}

/** With only a year, someone counts as under 18 until the year they turn 18 is over. */
export function isAdult(profile: Profile, today = new Date()) {
  const { birthYear, birthMonth, birthDay } = profile;
  if (!birthYear) return false;
  const years = today.getFullYear() - birthYear;
  if (!birthMonth || !birthDay) return years > 18;
  const month = today.getMonth() + 1;
  const hadBirthday =
    month > birthMonth || (month === birthMonth && today.getDate() >= birthDay);
  return (hadBirthday ? years : years - 1) >= 18;
}

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function defaultUnits(): Units {
  const region = Intl.DateTimeFormat().resolvedOptions().locale.split('-').pop();
  return region === 'US' || region === 'LR' ? 'imperial' : 'metric';
}

export function isComplete(profile: Profile | null) {
  return !!(
    profile?.goal &&
    profile.birthYear &&
    profile.sex &&
    profile.heightCm &&
    profile.weightKg
  );
}
