import { Image } from 'expo-image';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { SceneProps } from './scene-props';
import { BRAND, brandOpacity, doorGlow, LAUNCH, lineOpacity, LINES } from './timeline';

/** Web preview: the still artwork with the same words and timing. The flowing energy is native only. */
export function OpeningScene({ time, launch, onReady }: SceneProps) {
  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - launch.get() / LAUNCH }));
  const artStyle = useAnimatedStyle(() => ({ opacity: doorGlow(time.get()) }));
  const brandStyle = useAnimatedStyle(() => ({ opacity: brandOpacity(time.get()) }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, artStyle]}>
        <Image
          source={require('@/assets/images/opening-portal.png')}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          onLoad={onReady}
          onError={onReady}
        />
      </Animated.View>
      {LINES.map((line) => (
        <WebLine key={line.text[0]} line={line} time={time} />
      ))}
      <Animated.View style={[styles.block, brandStyle]}>
        <Text style={[styles.text, styles.brand]}>{BRAND}</Text>
      </Animated.View>
    </Animated.View>
  );
}

function WebLine({ line, time }: { line: (typeof LINES)[number]; time: SharedValue<number> }) {
  const { start, end } = line;
  const style = useAnimatedStyle(() => ({ opacity: lineOpacity(time.get(), start, end) }));
  return (
    <Animated.View style={[styles.block, style]}>
      <Text style={styles.text}>{line.text.join('\n')}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#FFFFFF' },
  block: {
    position: 'absolute',
    top: '10%',
    height: '20%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: '#2B2A35', fontSize: 40, lineHeight: 48, fontWeight: '200', textAlign: 'center' },
  brand: { fontSize: 72, lineHeight: 84, fontWeight: '100', letterSpacing: 14, marginRight: -14 },
});
