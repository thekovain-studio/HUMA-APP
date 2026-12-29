import { Outfit_200ExtraLight } from '@expo-google-fonts/outfit/200ExtraLight';
import { useFonts } from 'expo-font';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { startLaunchHaptics } from './launch-haptics';
import { OpeningScene } from './opening-scene';
import type { Point } from './scene-props';
import { SkipButton } from './skip-button';
import { SwipePrompt } from './swipe-prompt';
import { AUTO_START, BRAND, CLEARING, LAUNCH, LINES, SETTLED, wordsDuringLaunch } from './timeline';

/** Past every fade and sweep, so a frozen frame shows the finished scene. */
const STILL_FRAME = 14;
const SWIPE_DISTANCE = 50;
const SPOKEN = [...LINES.map((line) => line.text.join(' ')), BRAND].join(' ');

type Props = {
  /** The first frame is ready to show. */
  onReady: () => void;
  /** The words are finished, so the next screen can be mounted underneath. */
  onSettled: () => void;
  /** The light has turned white, so the next screen can start moving underneath. */
  onClearing: () => void;
  /** The light has cleared and the next screen is showing. */
  onDone: () => void;
  /** Go straight to the app, past the rest of the onboarding. */
  onSkip: () => void;
};

export function OpeningScreen({ onReady, onSettled, onClearing, onDone, onSkip }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const [fontLoaded, fontError] = useFonts({ Outfit_200ExtraLight });

  const time = useSharedValue(still ? STILL_FRAME : 0);
  const touch = useSharedValue<Point>({ x: width / 2, y: height * 0.75 });
  const pull = useSharedValue(0);
  const launch = useSharedValue(0);
  const fade = useSharedValue(1);

  const [settled, setSettled] = useState(false);
  const leaving = useRef(false);
  const swipeStart = useRef(0);
  const stopHaptics = useRef<(() => void) | null>(null);

  const clock = useFrameCallback((frame) => {
    // Cap the step so a slow frame or a trip to the background never skips the words.
    const step = Math.min(frame.timeSincePreviousFrame ?? 0, 50) / 1000;
    time.set(time.get() + step);
  }, false);

  const settle = () => {
    setSettled(true);
    onSettled();
  };

  useAnimatedReaction(
    () => time.get() >= SETTLED,
    (isSettled, wasSettled) => {
      if (isSettled && !wasSettled) scheduleOnRN(settle);
    }
  );

  useAnimatedReaction(
    () => launch.get() >= CLEARING,
    (isClearing, wasClearing) => {
      if (isClearing && !wasClearing) scheduleOnRN(onClearing);
    }
  );

  const handleReady = () => {
    onReady();
    if (!still) clock.setActive(true);
  };

  const leave = () => {
    if (!settled || leaving.current) return;
    leaving.current = true;
    pull.set(withTiming(0, { duration: 300 }));
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onDone);
    };
    if (still) {
      fade.set(withTiming(0, { duration: 300 }, finish));
    } else {
      stopHaptics.current = startLaunchHaptics();
      launch.set(withTiming(LAUNCH, { duration: LAUNCH * 1000, easing: Easing.linear }, finish));
    }
  };

  const skip = () => {
    if (leaving.current) return;
    leaving.current = true;
    fade.set(
      withTiming(0, { duration: 300 }, (finished) => {
        if (finished) scheduleOnRN(onSkip);
      })
    );
  };

  useEffect(() => () => stopHaptics.current?.(), []);

  const leaveRef = useRef(leave);
  useEffect(() => {
    leaveRef.current = leave;
  });

  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(async () => {
      // Someone using a screen reader may still be listening, so let them choose when to go.
      if (!(await AccessibilityInfo.isScreenReaderEnabled())) leaveRef.current();
    }, AUTO_START * 1000);
    return () => clearTimeout(timer);
  }, [settled]);

  const pointOf = (event: GestureResponderEvent): Point => ({
    x: event.nativeEvent.pageX,
    y: event.nativeEvent.pageY,
  });

  const reach = (event: GestureResponderEvent) => {
    if (still || leaving.current) return;
    // Slide in from wherever the last touch had got to, rather than jumping across.
    if (pull.get() < 0.05) touch.set(pointOf(event));
    else touch.set(withSpring(pointOf(event), { damping: 18, stiffness: 90 }));
    pull.set(withSpring(1, { damping: 16, stiffness: 50 }));
  };

  const release = (event: GestureResponderEvent) => {
    const point = pointOf(event);
    if (swipeStart.current - point.y > SWIPE_DISTANCE) {
      // During the words a swipe up jumps to HUMA; after them it moves on.
      if (settled) leave();
      else time.set(Math.max(time.get(), SETTLED));
    }
    pull.set(withSpring(0, { damping: 12, stiffness: 40 }));
  };

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const promptStyle = useAnimatedStyle(() => ({ opacity: wordsDuringLaunch(launch.get()) }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, fadeStyle]}
      onStartShouldSetResponderCapture={(event) => {
        swipeStart.current = event.nativeEvent.pageY;
        return false;
      }}
      onStartShouldSetResponder={() => true}
      // Take over from the prompt when a press on it turns into a swipe.
      onMoveShouldSetResponderCapture={(event) =>
        swipeStart.current - event.nativeEvent.pageY > 10
      }
      onResponderGrant={reach}
      onResponderMove={reach}
      onResponderRelease={release}
      onResponderTerminate={() => pull.set(withSpring(0))}>
      <View
        style={StyleSheet.absoluteFill}
        accessible
        accessibilityLabel={SPOKEN}
        pointerEvents="none">
        {(fontLoaded || fontError) && (
          <OpeningScene
            time={time}
            touch={touch}
            pull={pull}
            launch={launch}
            onReady={handleReady}
          />
        )}
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, promptStyle]} pointerEvents="box-none">
        <SkipButton onPress={skip} />
      </Animated.View>
      {settled && (
        <Animated.View style={[styles.prompt, { bottom: insets.bottom + 20 }, promptStyle]}>
          <SwipePrompt label="Get started" onPress={leave} />
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  prompt: { position: 'absolute', alignSelf: 'center' },
});
