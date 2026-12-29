import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import {
  healthyWeights,
  paceOf,
  targetDate,
  targetLimits,
  validTarget,
  weeksToTarget,
  type Pace,
} from './plan';
import { bmiOf, HEALTHY_FROM, isAdult, KG_PER_POUND, type Profile } from './profile';
import { Ruler } from './ruler';
import { INK, LIGHT, MAX_TEXT, THIN } from './theme';

const PER_POUND = 5;
const PER_KG = 10;

type Props = { profile: Profile; onChange: (change: Partial<Profile>) => void };

export function TargetQuestion({ profile, onChange }: Props) {
  const { width, height } = useSafeAreaFrame();
  const { weightKg = 0, heightCm = 0 } = profile;
  const metric = profile.units === 'metric';
  const limits = targetLimits(profile);

  if (!limits) {
    return (
      <View style={[styles.column, styles.stop, { top: height * 0.6 }]}>
        <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.stopText}>
          {bmiOf(heightCm, weightKg) < HEALTHY_FROM
            ? "You're already underweight"
            : "You're already at the bottom of the healthy range"}
          , so losing weight isn&apos;t safe. Pick a different goal.
        </Text>
      </View>
    );
  }

  const perUnit = metric ? PER_KG : PER_POUND;
  const unit = metric ? 'kg' : 'lb';
  const toMarks = (kg: number) => (metric ? kg : kg / KG_PER_POUND) * perUnit;
  const now = Math.round(toMarks(weightKg));
  const target = validTarget(profile);
  const mark = target ? Math.round(toMarks(target)) : now;
  const low = profile.goal === 'muscle' ? now : Math.ceil(toMarks(limits.from) - 0.001);
  const high = profile.goal === 'muscle' ? Math.floor(toMarks(limits.to)) : now;
  const healthy = healthyWeights(heightCm);

  const text = (mark / perUnit).toFixed(1);
  const weeks = weeksToTarget(profile);
  const paces: { id: Pace; label: string }[] = [
    { id: 'gentle', label: metric ? 'Gentle, 0.25 kg a week' : 'Gentle, ½ lb a week' },
    { id: 'steady', label: metric ? 'Steady, 0.5 kg a week' : 'Steady, 1 lb a week' },
  ];

  return (
    <View style={[styles.column, { top: height * 0.555 }]}>
      <View style={styles.weight}>
        <Text maxFontSizeMultiplier={1} style={[styles.value, !target && styles.unset]}>
          {text}
        </Text>
        <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.unit}>
          {unit}
        </Text>
      </View>
      <Ruler
        label="Target weight"
        spoken={`${text} ${metric ? 'kilograms' : 'pounds'}`}
        length={width}
        min={metric ? 200 : 250}
        max={metric ? 3000 : 3250}
        major={perUnit}
        mark={mark}
        limits={[low, high]}
        band={isAdult(profile) ? [toMarks(healthy.from), toMarks(healthy.to)] : undefined}
        markLabel={(value) => String(value / perUnit)}
        onChange={(value) =>
          onChange({ targetKg: metric ? value / PER_KG : (value / PER_POUND) * KG_PER_POUND })
        }
      />
      <View style={styles.paces} accessibilityRole="radiogroup">
        {paces.map((pace) => (
          <Choice
            key={pace.id}
            label={pace.label}
            size={14}
            selected={pace.id === paceOf(profile)}
            onPress={() => onChange({ pace: pace.id })}
          />
        ))}
      </View>
      <Text
        maxFontSizeMultiplier={MAX_TEXT}
        style={styles.date}
        accessibilityLiveRegion="polite">
        {weeks > 0
          ? `About ${weeks} ${weeks === 1 ? 'week' : 'weeks'}, around ${targetDate(weeks)}`
          : `Now ${(now / perUnit).toFixed(1)} ${unit}. Slide to your target.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  stop: { paddingHorizontal: 40 },
  stopText: { color: INK, fontFamily: LIGHT, fontSize: 19, lineHeight: 27, textAlign: 'center' },
  weight: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  value: { color: INK, fontFamily: THIN, fontSize: 46 },
  unset: { opacity: 0.4 },
  unit: { color: INK, opacity: 0.75, fontFamily: LIGHT, fontSize: 16 },
  paces: { flexDirection: 'row' },
  date: { color: INK, opacity: 0.8, fontFamily: LIGHT, fontSize: 15, marginTop: 2 },
});
