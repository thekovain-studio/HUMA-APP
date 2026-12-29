import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedReaction,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { bmiResult, HEALTHY_FROM, HEALTHY_TO } from './profile';
import { INK, LIGHT, MAX_TEXT, SCALE_Y, scaleAt, THIN, VIOLET } from './theme';

type Props = { bmi: number; adult: boolean; land: SharedValue<number>; landed: boolean };

/** The words of the result. The scale, the dot and the thread are drawn by the scene. */
export function BmiResult({ bmi, adult, land, landed }: Props) {
  const { width, height } = useSafeAreaFrame();
  const still = useReducedMotion();
  const [tenths, setTenths] = useState(0);
  const result = bmiResult(bmi);

  useAnimatedReaction(
    () => Math.round(bmi * 10 * land.get()),
    (now, before) => {
      if (now !== before) scheduleOnRN(setTenths, now);
    }
  );

  const spoken = adult
    ? `Your BMI is ${bmi.toFixed(1)}. ${result.label}. ${result.line} BMI doesn't account for muscle.`
    : `Your BMI is ${bmi.toFixed(1)}. BMI doesn't account for muscle.`;

  return (
    <>
      {landed && adult && (
        <Animated.View
          entering={still ? undefined : FadeIn.duration(500)}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          {[HEALTHY_FROM, HEALTHY_TO].map((edge) => (
            <Text
              key={edge}
              maxFontSizeMultiplier={1}
              style={[styles.edge, { top: height * SCALE_Y + 10, left: width * scaleAt(edge) - 25 }]}>
              {edge}
            </Text>
          ))}
        </Animated.View>
      )}
      <View
        style={[styles.column, { top: height * SCALE_Y + 26 }]}
        accessible={landed}
        accessibilityLabel={spoken}
        accessibilityLiveRegion="polite">
        <Text maxFontSizeMultiplier={1} style={[styles.number, { opacity: tenths > 0 ? 1 : 0 }]}>
          {(tenths / 10).toFixed(1)}
        </Text>
        {landed && (
          <Animated.View entering={still ? undefined : FadeIn.duration(500)} style={styles.words}>
            {adult && (
              <>
                <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.label}>
                  {result.label}
                </Text>
                <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.line}>
                  {result.line}
                </Text>
              </>
            )}
            <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.note}>
              BMI doesn&apos;t account for muscle.
            </Text>
          </Animated.View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', width: 50, textAlign: 'center', color: VIOLET, fontFamily: LIGHT, fontSize: 13 },
  column: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  number: { color: INK, fontFamily: THIN, fontSize: 54, lineHeight: 62 },
  words: { alignItems: 'center', gap: 4 },
  label: { color: INK, fontFamily: LIGHT, fontSize: 23 },
  line: { color: INK, opacity: 0.85, fontFamily: LIGHT, fontSize: 16, textAlign: 'center' },
  note: { color: INK, opacity: 0.65, fontFamily: LIGHT, fontSize: 13 },
});
