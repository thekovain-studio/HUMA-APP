import { Pressable, StyleSheet, Text, View } from 'react-native';

import { INK, LIGHT, MAX_TEXT, VIOLET } from './theme';

type Props = { label: string; size: number; selected: boolean; onPress: () => void };

/** One answer as plain text. Choosing it brings the text forward over a thin violet line. */
export function Choice({ label, size, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={styles.choice}>
      <Text
        maxFontSizeMultiplier={MAX_TEXT}
        style={[styles.label, { fontSize: size }, selected && styles.selected]}>
        {label}
      </Text>
      <View style={[styles.line, selected && styles.lineOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' },
  label: { color: INK, opacity: 0.62, fontFamily: LIGHT },
  selected: { opacity: 1 },
  line: { height: 1.5, marginTop: 3, backgroundColor: 'transparent' },
  lineOn: { backgroundColor: VIOLET },
});
