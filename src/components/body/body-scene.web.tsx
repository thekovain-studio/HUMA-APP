import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { BodySceneProps } from './scene-props';
import { END, END_LINE, END_NAME, ramp, SECTIONS, wordsLight } from './story';

/** Web preview: the still figure with the same words. The light and the thread are native only. */
export function BodyScene({ weave, position, onReady }: BodySceneProps) {
  const figure = useAnimatedStyle(() => ({ opacity: weave.get() }));
  const words = [...SECTIONS, { name: END_NAME, label: '', line: END_LINE }];

  return (
    <>
      <Animated.View style={[styles.figure, figure]}>
        <Image
          source={require('@/assets/images/body-of-light.png')}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          onLoad={onReady}
          onError={onReady}
        />
      </Animated.View>
      {words.map((item, i) => (
        <Words key={item.name} {...item} index={i} position={position} weave={weave} />
      ))}
    </>
  );
}

type WordsProps = {
  name: string;
  label: string;
  line: string;
  index: number;
  position: SharedValue<number>;
  weave: SharedValue<number>;
};

function Words({ name, label, line, index, position, weave }: WordsProps) {
  const { height } = useWindowDimensions();
  const style = useAnimatedStyle(() => ({
    opacity: wordsLight(index, position.get()) * ramp(weave.get(), 0.75, 1),
  }));
  const centred = index === END;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Text style={[styles.name, { top: height * 0.06 }, centred && styles.centred]}>{name}</Text>
      <Text style={[styles.label, { top: height * 0.06 + 62 }]}>{label}</Text>
      <Text style={[styles.line, { top: height * 0.82 }]}>{line}</Text>
    </Animated.View>
  );
}

const INK = '#2B2A35';
const styles = StyleSheet.create({
  figure: { position: 'absolute', top: '14%', bottom: '18%', left: 0, right: 0 },
  name: { position: 'absolute', left: 24, color: INK, fontSize: 50, fontFamily: 'Outfit_200ExtraLight', letterSpacing: 5 },
  centred: { left: 0, right: 0, textAlign: 'center' },
  label: { position: 'absolute', left: 26, color: INK, opacity: 0.75, fontSize: 16, fontFamily: 'Outfit_300Light' },
  line: { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: INK, fontSize: 25, fontFamily: 'Outfit_200ExtraLight' },
});
