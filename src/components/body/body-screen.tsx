import { Outfit_200ExtraLight } from '@expo-google-fonts/outfit/200ExtraLight';
import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { SkipButton } from '@/components/opening/skip-button';
import { SwipeArrow, SwipePrompt } from '@/components/opening/swipe-prompt';

import { BodyScene } from './body-scene';
import { END, END_LINE, END_NAME, ramp, SECTIONS, TRAVEL_MS, WEAVE_MS } from './story';

const INK = '#2B2A35';
/** How far a drag must go, as a share of a full journey, before it carries on by itself. */
const COMMIT = 0.12;
/** A touch that moves less than this is a tap. */
const TAP = 8;

type Props = {
  /** Start weaving the figure. False while the opening is still covering the screen. */
  active: boolean;
  /** The first frame is ready to show. */
  onReady?: () => void;
  onDone: () => void;
};

export function BodyScreen({ active, onReady, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useSafeAreaFrame();
  const still = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({ Outfit_200ExtraLight, Outfit_300Light });
  const [sceneReady, setSceneReady] = useState(false);
  /** The section we are at, or heading to. */
  const [index, setIndex] = useState(0);

  const time = useSharedValue(0);
  const weave = useSharedValue(0);
  const position = useSharedValue(0);
  const visible = useSharedValue(1);

  const leaving = useRef(false);
  const drag = useRef({ y: 0, from: 0, moved: false });

  const clock = useFrameCallback((frame) => {
    time.set(time.get() + Math.min(frame.timeSincePreviousFrame ?? 0, 50) / 1000);
  }, false);

  const running = active && sceneReady;
  useEffect(() => {
    if (!running) return;
    if (still) {
      weave.set(1);
      return;
    }
    clock.setActive(true);
    weave.set(withTiming(1, { duration: WEAVE_MS, easing: Easing.out(Easing.quad) }));
    return () => clock.setActive(false);
  }, [running, still, clock, weave]);

  const handleReady = () => {
    setSceneReady(true);
    onReady?.();
  };

  const finish = () => {
    if (leaving.current) return;
    leaving.current = true;
    visible.set(
      withTiming(0, { duration: 500 }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      })
    );
  };

  const arrive = () => {
    // Phones without a vibration motor just stay quiet.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const goTo = (target: number) => {
    const next = Math.min(Math.max(target, 0), END);
    const changed = next !== index;
    setIndex(next);
    if (still) {
      // No travelling: fade out, change, fade back in.
      if (!changed) return;
      visible.set(
        withTiming(0, { duration: 180 }, () => {
          position.set(next);
          visible.set(withTiming(1, { duration: 220 }));
        })
      );
      return;
    }
    const distance = Math.min(Math.abs(next - position.get()), 1);
    position.set(
      withTiming(
        next,
        { duration: Math.max(TRAVEL_MS * distance, 250), easing: Easing.inOut(Easing.quad) },
        (finished) => {
          if (finished && changed) scheduleOnRN(arrive);
        }
      )
    );
  };

  const advance = () => {
    // Let the figure arrive before the story moves on.
    if (weave.get() < 1) return;
    if (index === END) finish();
    else goTo(index + 1);
  };

  const backRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    backRef.current = () => {
      if (!active || index === 0 || leaving.current) return false;
      goTo(index - 1);
      return true;
    };
  });
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => backRef.current());
    return () => subscription.remove();
  }, []);

  /** How far a finger has pulled the thread, in sections. Up is forward. */
  const pulled = (event: GestureResponderEvent) => {
    const distance = (drag.current.y - event.nativeEvent.pageY) / (height * 0.5);
    return Math.min(Math.max(distance, -1), 1);
  };

  const grab = (event: GestureResponderEvent) => {
    drag.current.moved = Math.abs(drag.current.y - event.nativeEvent.pageY) > TAP;
    cancelAnimation(position);
    drag.current.from = position.get();
  };

  const follow = (event: GestureResponderEvent) => {
    if (Math.abs(drag.current.y - event.nativeEvent.pageY) > TAP) drag.current.moved = true;
    if (!drag.current.moved) return;
    if (still || leaving.current || weave.get() < 1) return;
    position.set(Math.min(Math.max(drag.current.from + pulled(event), 0), END));
  };

  const release = (event: GestureResponderEvent) => {
    if (leaving.current || weave.get() < 1) return;
    const amount = pulled(event);
    if (!drag.current.moved || amount > COMMIT) advance();
    else if (amount < -COMMIT) goTo(index - 1);
    else goTo(index);
  };

  const section = index < END ? SECTIONS[index] : null;
  const spoken = section
    ? `${section.name}, ${section.label}. ${section.line}`
    : `${END_NAME}. ${END_LINE}`;

  const rootStyle = useAnimatedStyle(() => ({ opacity: visible.get() }));
  const controlsStyle = useAnimatedStyle(() => ({ opacity: ramp(weave.get(), 0.8, 1) }));
  const guideStyle = useAnimatedStyle(() => ({
    opacity: 1 - ramp(position.get(), END - 0.6, END - 0.2),
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, rootStyle]}
      onStartShouldSetResponderCapture={(event) => {
        drag.current.y = event.nativeEvent.pageY;
        return false;
      }}
      // One handler decides between a tap and a pull, so a touch can never count as both.
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponderCapture={(event) =>
        Math.abs(drag.current.y - event.nativeEvent.pageY) > TAP
      }
      onResponderGrant={grab}
      onResponderMove={follow}
      onResponderRelease={release}
      onResponderTerminate={() => goTo(index)}>
      {(fontsLoaded || fontError) && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <BodyScene time={time} weave={weave} position={position} onReady={handleReady} />
        </View>
      )}
      <View
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityHint={section ? 'Shows the next part' : 'Starts the questions'}
        accessibilityLiveRegion="polite"
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={advance}
      />
      <Animated.View
        style={[StyleSheet.absoluteFill, controlsStyle]}
        pointerEvents={running ? 'box-none' : 'none'}>
        {section && (
          <Animated.View style={[StyleSheet.absoluteFill, guideStyle]} pointerEvents="box-none">
            <SkipButton onPress={finish} />
          </Animated.View>
        )}
        <Animated.View
          style={[styles.guide, { top: height * 0.895 }, guideStyle]}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <View style={styles.marks}>
            {SECTIONS.map((item, i) => (
              <Mark key={item.name} index={i} position={position} />
            ))}
          </View>
          {index === 0 && <SwipeArrow />}
        </Animated.View>
        {!section && (
          <View style={[styles.prompt, { bottom: insets.bottom + 8 }]} pointerEvents="box-none">
            <SwipePrompt label="Begin" onPress={finish} />
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

function Mark({ index, position }: { index: number; position: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.18 + 0.72 * Math.max(1 - Math.abs(position.get() - index), 0),
  }));
  return <Animated.View style={[styles.mark, style]} />;
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#FFFFFF' },
  guide: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 20 },
  marks: { flexDirection: 'row', gap: 8 },
  mark: { width: 20, height: 1.5, backgroundColor: INK },
  prompt: { position: 'absolute', alignSelf: 'center' },
});
