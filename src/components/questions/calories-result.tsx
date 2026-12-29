import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedReaction, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { dailyCalories, targetDate, validTarget, weeksToTarget } from './plan';
import { KG_PER_POUND, type Profile } from './profile';
import { INK, LIGHT, MAX_TEXT, THIN } from './theme';

type Props = { profile: Profile; land: SharedValue<number>; landed: boolean };

const withComma = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/, ',');

export function CaloriesResult({ profile, land, landed }: Props) {
  const { height } = useSafeAreaFrame();
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  const { calories, atMinimum } = dailyCalories(profile) ?? { calories: 0, atMinimum: false };

  useAnimatedReaction(
    () => Math.round((calories * land.get()) / 10) * 10,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShown, now);
    }
  );

  const target = validTarget(profile);
  let line = 'This keeps your weight where it is.';
  if (target && profile.weightKg) {
    const metric = profile.units === 'metric';
    const weight = `${(metric ? target : target / KG_PER_POUND).toFixed(1)} ${metric ? 'kg' : 'lb'}`;
    // At the safe minimum the chosen pace no longer holds, so don't promise a date.
    line = atMinimum
      ? `This is the lowest safe amount, so reaching ${weight} will take longer.`
      : `To reach ${weight} around ${targetDate(weeksToTarget(profile))}.`;
  }

  return (
    <View
      style={[styles.column, { top: height * 0.58 }]}
      accessible={landed}
      accessibilityLabel={`About ${calories} calories a day. ${line} This is an estimate based on your answers.`}
      accessibilityLiveRegion="polite">
      <Text maxFontSizeMultiplier={1} style={[styles.number, { opacity: shown > 0 ? 1 : 0 }]}>
        {withComma(shown)}
      </Text>
      {landed && (
        <Animated.View entering={still ? undefined : FadeIn.duration(500)} style={styles.words}>
          <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.unit}>
            calories a day
          </Text>
          <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.line}>
            {line}
          </Text>
          <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.note}>
            An estimate, based on your answers.
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  number: { color: INK, fontFamily: THIN, fontSize: 66, lineHeight: 76 },
  words: { alignItems: 'center', gap: 6 },
  unit: { color: INK, fontFamily: LIGHT, fontSize: 21 },
  line: { color: INK, opacity: 0.85, fontFamily: LIGHT, fontSize: 16, textAlign: 'center', marginTop: 8 },
  note: { color: INK, opacity: 0.65, fontFamily: LIGHT, fontSize: 13 },
});
