import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { useFonts } from 'expo-font';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Small, quiet way out, in the top right corner of every onboarding screen. */
export function SkipButton({ onPress }: { onPress: () => void }) {
  const insets = useSafeAreaInsets();
  useFonts({ Outfit_300Light });

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, { top: insets.top + 4 }]}>
      <Text style={styles.label}>Skip</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    justifyContent: 'center',
  },
  label: { color: '#2B2A35', opacity: 0.7, fontFamily: 'Outfit_300Light', fontSize: 16 },
});
