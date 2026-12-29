import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import { INK, LIGHT, MAX_TEXT, THIN, VIOLET } from './theme';

const WEEK = 7;
const CELL = 42;

type Props = { value?: number; onChange: (days: number) => void };

/** Seven lights, filled by tapping or sliding. */
export function TrainingQuestion({ value, onChange }: Props) {
  const { width, height } = useSafeAreaFrame();
  const left = (width - WEEK * CELL) / 2;

  const pick = (event: GestureResponderEvent) => {
    const days = Math.ceil((event.nativeEvent.pageX - left) / CELL);
    const next = Math.min(Math.max(days, 0), WEEK);
    if (next !== value) onChange(next);
  };

  const spoken = value === undefined ? 'Not set' : `${value} ${value === 1 ? 'day' : 'days'}`;

  return (
    <View style={[styles.column, { top: height * 0.56 }]}>
      <Text maxFontSizeMultiplier={1} style={[styles.number, value === undefined && styles.unset]}>
        {value ?? '–'}
      </Text>
      <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.unit}>
        {value === 1 ? 'day a week' : 'days a week'}
      </Text>
      <View
        style={styles.row}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Training days a week"
        accessibilityValue={{ text: spoken }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          const by = event.nativeEvent.actionName === 'increment' ? 1 : -1;
          onChange(Math.min(Math.max((value ?? 0) + by, 0), WEEK));
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}>
        {Array.from({ length: WEEK }, (_, i) => (
          <View key={i} style={styles.cell} pointerEvents="none">
            {i < (value ?? 0) && <View style={styles.halo} />}
            <View style={[styles.light, i < (value ?? 0) && styles.on]} />
          </View>
        ))}
      </View>
      <Choice label="None" size={16} selected={value === 0} onPress={() => onChange(0)} />
      <Text maxFontSizeMultiplier={MAX_TEXT} style={styles.note} accessibilityLiveRegion="polite">
        {value === WEEK ? 'Muscles need rest to grow. Take at least one day off.' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  number: { color: INK, fontFamily: THIN, fontSize: 54, lineHeight: 62 },
  unset: { opacity: 0.4 },
  unit: { color: INK, opacity: 0.75, fontFamily: LIGHT, fontSize: 16 },
  row: { flexDirection: 'row', height: 56, marginTop: 6 },
  cell: { width: CELL, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: VIOLET,
    opacity: 0.18,
  },
  light: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(43,42,53,0.45)' },
  on: { backgroundColor: VIOLET, borderColor: VIOLET },
  note: { color: INK, fontFamily: LIGHT, fontSize: 14, height: 20 },
});
