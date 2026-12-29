import * as Haptics from 'expo-haptics';

const { Soft, Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;

/** Gentle, spaced pulses that get closer and stronger, stopping as the light turns white. */
function pulses() {
  const list: { at: number; style: Haptics.ImpactFeedbackStyle }[] = [];
  const end = 2500;
  let at = 0;
  while (at < end) {
    const progress = at / end;
    const style = progress < 0.25 ? Soft : progress < 0.5 ? Light : progress < 0.8 ? Medium : Heavy;
    list.push({ at, style });
    at += 240 - 170 * progress;
  }
  return list;
}

/** Starts the rumble and returns a function that stops it. */
export function startLaunchHaptics() {
  const timers = pulses().map(({ at, style }) =>
    setTimeout(() => {
      // Phones without a vibration motor just stay quiet.
      Haptics.impactAsync(style).catch(() => {});
    }, at)
  );
  return () => timers.forEach(clearTimeout);
}
