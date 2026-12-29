import { bmiOf, HEALTHY_FROM, HEALTHY_TO, isAdult, type Profile } from './profile';

export const ACTIVITIES = [
  { id: 'inactive', label: 'Inactive', detail: 'Sitting most of the day', factor: 1.2 },
  { id: 'light', label: 'Lightly active', detail: 'On your feet part of the day', factor: 1.375 },
  { id: 'active', label: 'Active', detail: 'Walking or standing most of the day', factor: 1.5 },
  { id: 'very', label: 'Very active', detail: 'Physical work, like construction', factor: 1.7 },
] as const;

export type Activity = (typeof ACTIVITIES)[number]['id'];

/** Kilograms a week. */
export const PACES = { gentle: 0.25, steady: 0.5 } as const;
export type Pace = keyof typeof PACES;

/** Energy in a kilogram of body weight, the usual planning figure. */
const KCAL_PER_KG = 7700;
/** What an hour of mixed training burns on top of resting, for each kilogram of body weight. */
const KCAL_PER_SESSION_KG = 5;
/** Cutting below these is generally only done with a doctor. */
const LOWEST_CUT = { female: 1200, male: 1500, unspecified: 1350 } as const;

/** Lightest and heaviest weight in the healthy BMI range, to 0.1 kg inside it. */
export function healthyWeights(heightCm: number) {
  const square = (heightCm / 100) ** 2;
  return {
    from: Math.ceil(HEALTHY_FROM * square * 10) / 10,
    to: Math.floor(HEALTHY_TO * square * 10) / 10,
  };
}

/** Under-18s are never given a fat-loss target. */
export function needsTarget(profile: Profile) {
  return profile.goal === 'muscle' || (profile.goal === 'fat' && isAdult(profile));
}

/** The weights that can be picked, or null when losing weight would leave the healthy range. */
export function targetLimits(profile: Profile) {
  const { goal, heightCm, weightKg } = profile;
  if (!heightCm || !weightKg) return null;
  if (goal === 'muscle') return { from: weightKg, to: Math.min(weightKg + 40, 250) };
  const { from } = healthyWeights(heightCm);
  const alreadyLow = bmiOf(heightCm, weightKg) <= HEALTHY_FROM || weightKg - from < 0.1;
  return alreadyLow ? null : { from, to: weightKg };
}

/** The chosen target, unless a later change to the goal, height or weight ruled it out. */
export function validTarget(profile: Profile) {
  const { targetKg, weightKg } = profile;
  const limits = needsTarget(profile) ? targetLimits(profile) : null;
  if (!limits || !targetKg || !weightKg) return undefined;
  const inside = targetKg >= limits.from - 0.05 && targetKg <= limits.to + 0.05;
  return inside && Math.abs(targetKg - weightKg) >= 0.05 ? targetKg : undefined;
}

export function paceOf(profile: Profile): Pace {
  return profile.pace ?? (profile.goal === 'muscle' ? 'gentle' : 'steady');
}

export function weeksToTarget(profile: Profile) {
  const target = validTarget(profile);
  if (!target || !profile.weightKg) return 0;
  return Math.ceil(Math.abs(target - profile.weightKg) / PACES[paceOf(profile)] - 0.001);
}

export function targetDate(weeks: number, today = new Date()) {
  const date = new Date(today);
  date.setDate(date.getDate() + weeks * 7);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

function ageOf(profile: Profile, today: Date) {
  const { birthYear = today.getFullYear() - 30, birthMonth, birthDay } = profile;
  const years = today.getFullYear() - birthYear;
  if (!birthMonth || !birthDay) return years;
  const before =
    today.getMonth() + 1 < birthMonth ||
    (today.getMonth() + 1 === birthMonth && today.getDate() < birthDay);
  return before ? years - 1 : years;
}

/**
 * Estimated calories a day: Mifflin-St Jeor for the body at rest, then the day, then training,
 * then the change needed to reach the target. Rounded to 50 because it is only an estimate.
 */
export function dailyCalories(profile: Profile, today = new Date()) {
  const { heightCm, weightKg, sex = 'unspecified', activity, trainingDays = 0 } = profile;
  if (!heightCm || !weightKg) return null;
  const bySex = { male: 5, female: -161, unspecified: -78 }[sex];
  const resting = 10 * weightKg + 6.25 * heightCm - 5 * ageOf(profile, today) + bySex;
  const factor = ACTIVITIES.find((item) => item.id === activity)?.factor ?? 1.2;
  const training = (trainingDays * KCAL_PER_SESSION_KG * weightKg) / 7;
  const steady = resting * factor + training;

  const target = validTarget(profile);
  const change = target ? (PACES[paceOf(profile)] * KCAL_PER_KG) / 7 : 0;
  const wanted = steady + (target && target < weightKg ? -change : change);
  // Never cut below a safe minimum, even if that makes the target slower to reach.
  const lowest = target && target < weightKg ? LOWEST_CUT[sex] : 0;
  return {
    calories: Math.round(Math.max(wanted, lowest) / 50) * 50,
    atMinimum: wanted < lowest,
  };
}

export function isComplete(profile: Profile | null) {
  if (!profile) return false;
  const { goal, birthYear, sex, heightCm, weightKg, activity, trainingDays } = profile;
  const answered =
    goal && birthYear && sex && heightCm && weightKg && activity && trainingDays !== undefined;
  return !!answered && (!needsTarget(profile) || validTarget(profile) !== undefined);
}
