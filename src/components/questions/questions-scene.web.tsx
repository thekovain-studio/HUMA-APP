import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import type { QuestionsSceneProps } from './scene-props';
import { SCALE_LEFT, SCALE_RIGHT, SCALE_Y, scaleAt, VIOLET } from './theme';

/** Web preview: the still figure and a plain scale. The light and the thread are native only. */
export function QuestionsScene({ girth, tall, measure, land, bmi, onReady }: QuestionsSceneProps) {
  const { width, height } = useWindowDimensions();
  const scaleStyle = useAnimatedStyle(() => ({ opacity: measure.get() }));
  const bodyStyle = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [{ scaleX: tall.get() * (1 + 0.35 * girth.get()) }, { scaleY: tall.get() }],
  }));
  const target = bmi === null ? 0 : scaleAt(bmi);
  const dotStyle = useAnimatedStyle(() => ({
    left: width * (SCALE_LEFT + (target - SCALE_LEFT) * land.get()) - 5,
  }));

  return (
    <>
      <View style={[styles.window, { height: height * 0.54 }]}>
        <Animated.View style={[{ marginTop: height * 0.13, height: height * 0.72 }, bodyStyle]}>
          <Image
            source={require('@/assets/images/body-of-light.png')}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            onLoad={onReady}
            onError={onReady}
          />
        </Animated.View>
      </View>
      {bmi !== null && (
        <Animated.View style={[StyleSheet.absoluteFill, scaleStyle]}>
          <View
            style={[
              styles.scale,
              { top: height * SCALE_Y - 1, left: width * SCALE_LEFT, right: width * (1 - SCALE_RIGHT) },
            ]}
          />
          <Animated.View style={[styles.dot, { top: height * SCALE_Y - 5 }, dotStyle]} />
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden' },
  scale: { position: 'absolute', height: 2, backgroundColor: VIOLET },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: '#E248B2' },
});
