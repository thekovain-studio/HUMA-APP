import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const INK = '#2B2A35';

type Props = { label: string; onPress: () => void };

/** Thin text under an arrow drifting upward. Tapping it works as well as swiping. */
export function SwipePrompt({ label, onPress }: Props) {
  return (
    <Animated.View entering={FadeIn.duration(600)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={styles.prompt}>
        <SwipeArrow />
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function SwipeArrow() {
  const still = useReducedMotion();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    drift.set(
      withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
  }, [drift, still]);

  const arrowStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.45 * drift.get(),
    transform: [{ translateY: -9 * drift.get() }],
  }));

  return (
    <Animated.View style={[styles.arrow, arrowStyle]}>
      <View style={styles.head} />
      <View style={styles.stem} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  prompt: { alignItems: 'center', paddingHorizontal: 40, paddingVertical: 16, gap: 12 },
  arrow: { alignItems: 'center', height: 30, width: 20 },
  head: {
    width: 11,
    height: 11,
    marginTop: 3,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: INK,
    transform: [{ rotate: '45deg' }],
  },
  stem: { position: 'absolute', top: 1, bottom: 0, width: 1, backgroundColor: INK },
  label: { color: INK, fontFamily: 'Outfit_200ExtraLight', fontSize: 21, letterSpacing: 0.6 },
});
