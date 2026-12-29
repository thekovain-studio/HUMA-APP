import { Pressable, StyleSheet, Text, View } from 'react-native';

import { INK, LIGHT, MAX_TEXT, VIOLET } from './theme';

type Props = {
  label: string;
  /** A smaller line explaining the answer. */
  detail?: string;
  size: number;
  selected: boolean;
  onPress: () => void;
};

/** One answer as plain text. Choosing it brings the text forward over a thin violet line. */
export function Choice({ label, detail, size, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.choice, detail ? styles.tall : undefined]}>
      <View>
        <Text
          maxFontSizeMultiplier={MAX_TEXT}
          style={[styles.label, { fontSize: size }, selected && styles.selected]}>
          {label}
        </Text>
        <View style={[styles.line, selected && styles.lineOn]} />
      </View>
      {detail && (
        <Text
          maxFontSizeMultiplier={MAX_TEXT}
          style={[styles.label, styles.detail, selected && styles.selected]}>
          {detail}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  tall: { minHeight: 58 },
  label: { color: INK, opacity: 0.62, fontFamily: LIGHT },
  detail: { fontSize: 13, marginTop: 1 },
  selected: { opacity: 1 },
  line: { height: 1.5, marginTop: 3, backgroundColor: 'transparent' },
  lineOn: { backgroundColor: VIOLET },
});
