import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import { CM_PER_INCH, KG_PER_POUND, type Profile } from './profile';
import { Ruler } from './ruler';
import { INK, LIGHT, MAX_TEXT, THIN } from './theme';

/** Where the rulers rest before they are touched. */
export const START_CM = 170;
export const START_KG = 70;

/** Pounds move in steps of 0.2, kilograms in steps of 0.1. */
const PER_POUND = 5;
const PER_KG = 10;

const feet = (inches: number) => `${Math.floor(inches / 12)}′ ${inches % 12}″`;

type Props = { profile: Profile; onChange: (change: Partial<Profile>) => void };

export function SizeQuestion({ profile, onChange }: Props) {
  const { width, height } = useSafeAreaFrame();
  const { units, heightCm, weightKg } = profile;
  const metric = units === 'metric';

  const cm = heightCm ?? START_CM;
  const kg = weightKg ?? START_KG;
  const heightMark = Math.round(metric ? cm : cm / CM_PER_INCH);
  const weightMark = Math.round(metric ? kg * PER_KG : (kg / KG_PER_POUND) * PER_POUND);

  const heightText = metric ? String(heightMark) : feet(heightMark);
  const weightText = (weightMark / (metric ? PER_KG : PER_POUND)).toFixed(1);

  return (
    <>
      <View style={[styles.height, { top: height * 0.24 }]} pointerEvents="none">
        <Text maxFontSizeMultiplier={1} style={[styles.heightValue, !heightCm && styles.unset]}>
          {heightText}
        </Text>
        <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.unit}>
          {metric ? 'cm tall' : 'tall'}
        </Text>
      </View>
      <View style={[styles.beside, { top: height * 0.17 }]}>
        <Ruler
          key={units}
          vertical
          label="Height"
          spoken={metric ? `${heightMark} centimetres` : `${Math.floor(heightMark / 12)} feet ${heightMark % 12}`}
          length={height * 0.32}
          min={metric ? 100 : 36}
          max={metric ? 250 : 96}
          major={metric ? 10 : 12}
          mark={heightMark}
          markLabel={(mark) => (metric ? String(mark) : `${mark / 12}′`)}
          onChange={(mark) => onChange({ heightCm: metric ? mark : mark * CM_PER_INCH })}
        />
      </View>
      <View style={[styles.column, { top: height * 0.55 }]}>
        <View style={styles.units} accessibilityRole="radiogroup">
          <Choice label="cm / kg" size={15} selected={metric} onPress={() => onChange({ units: 'metric' })} />
          <Choice label="ft / lb" size={15} selected={!metric} onPress={() => onChange({ units: 'imperial' })} />
        </View>
        <View style={styles.weight}>
          <Text maxFontSizeMultiplier={1} style={[styles.weightValue, !weightKg && styles.unset]}>
            {weightText}
          </Text>
          <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.unit}>
            {metric ? 'kg' : 'lb'}
          </Text>
        </View>
        <Ruler
          key={units}
          label="Weight"
          spoken={`${weightText} ${metric ? 'kilograms' : 'pounds'}`}
          length={width}
          min={metric ? 300 : 330}
          max={metric ? 2500 : 2750}
          major={metric ? PER_KG : PER_POUND}
          mark={weightMark}
          markLabel={(mark) => String(mark / (metric ? PER_KG : PER_POUND))}
          onChange={(mark) =>
            onChange({ weightKg: metric ? mark / PER_KG : (mark / PER_POUND) * KG_PER_POUND })
          }
        />
        <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.note}>
          Just a starting point. Only you can see this.
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  height: { position: 'absolute', left: 22 },
  heightValue: { color: INK, fontFamily: THIN, fontSize: 36 },
  beside: { position: 'absolute', right: 0 },
  unit: { color: INK, opacity: 0.75, fontFamily: LIGHT, fontSize: 16 },
  /** Fainter until touched, so a resting value never looks like an answer. */
  unset: { opacity: 0.4 },
  column: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  units: { flexDirection: 'row', gap: 12 },
  weight: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  weightValue: { color: INK, fontFamily: THIN, fontSize: 46 },
  note: { color: INK, opacity: 0.65, fontFamily: LIGHT, fontSize: 13 },
});
