import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import { daysInMonth, SEXES, type Profile } from './profile';
import { INK, LIGHT, MAX_TEXT } from './theme';
import { Wheel } from './wheel';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const THIS_YEAR = new Date().getFullYear();
const YOUNGEST = 13;
const OLDEST = 100;
const YEARS = Array.from({ length: OLDEST - YOUNGEST + 1 }, (_, i) =>
  String(THIS_YEAR - OLDEST + i)
);
const FIRST_YEAR = THIS_YEAR - OLDEST;
const START_YEAR = 2000;

type Props = { profile: Profile; onChange: (change: Partial<Profile>) => void };

export function AboutQuestion({ profile, onChange }: Props) {
  const { height } = useSafeAreaFrame();
  const { birthYear, birthMonth, birthDay, sex } = profile;
  const full = !!birthMonth && !!birthDay;
  const days = daysInMonth(birthYear ?? START_YEAR, birthMonth ?? 1);

  /** Keeps the day real when the month or a leap year changes under it. */
  const setDate = (year: number, month?: number, day?: number) =>
    onChange({
      birthYear: year,
      birthMonth: month,
      birthDay: month && day ? Math.min(day, daysInMonth(year, month)) : undefined,
    });

  return (
    <View style={[styles.column, { top: height * 0.555 }]}>
      <View style={styles.wheels}>
        {full && (
          <>
            <Wheel
              label="Day"
              width={64}
              items={Array.from({ length: days }, (_, i) => String(i + 1))}
              index={birthDay - 1}
              onChange={(i) => setDate(birthYear ?? START_YEAR, birthMonth, i + 1)}
            />
            <Wheel
              label="Month"
              width={80}
              items={MONTHS}
              index={birthMonth - 1}
              onChange={(i) => setDate(birthYear ?? START_YEAR, i + 1, birthDay)}
            />
          </>
        )}
        <Wheel
          label="Birth year"
          width={100}
          items={YEARS}
          index={(birthYear ?? START_YEAR) - FIRST_YEAR}
          onChange={(i) => setDate(FIRST_YEAR + i, birthMonth, birthDay)}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        style={styles.link}
        onPress={() =>
          full
            ? onChange({ birthMonth: undefined, birthDay: undefined })
            : setDate(birthYear ?? START_YEAR, 1, 1)
        }>
        <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.linkText}>
          {full ? 'Use birth year only' : 'Add full birthday'}
        </Text>
      </Pressable>
      <View style={styles.sexes} accessibilityRole="radiogroup">
        {SEXES.map((item) => (
          <Choice
            key={item.id}
            label={item.label}
            size={17}
            selected={item.id === sex}
            onPress={() => onChange({ sex: item.id })}
          />
        ))}
      </View>
      <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.note}>
        Used to estimate your daily calories. Stays on your phone.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  wheels: { flexDirection: 'row' },
  link: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center' },
  linkText: { color: INK, opacity: 0.7, fontFamily: LIGHT, fontSize: 14, textDecorationLine: 'underline' },
  sexes: { flexDirection: 'row' },
  note: { color: INK, opacity: 0.65, fontFamily: LIGHT, fontSize: 13, textAlign: 'center' },
});
