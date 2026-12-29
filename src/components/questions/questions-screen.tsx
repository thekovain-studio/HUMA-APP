import { Outfit_200ExtraLight } from '@expo-google-fonts/outfit/200ExtraLight';
import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { SkipButton } from '@/components/opening/skip-button';
import { SwipePrompt } from '@/components/opening/swipe-prompt';

import { AboutQuestion } from './about-question';
import { ActivityQuestion } from './activity-question';
import { BmiResult } from './bmi-result';
import { CaloriesResult } from './calories-result';
import { GoalQuestion } from './goal-question';
import { needsTarget, targetLimits, validTarget, type Activity } from './plan';
import { bmiOf, bodyShape, defaultUnits, isAdult, type Goal, type Profile } from './profile';
import { loadProfile, saveProfile } from './profile-store';
import { QuestionsScene } from './questions-scene';
import type { Lights } from './scene-props';
import { SizeQuestion, START_CM, START_KG } from './size-question';
import { TargetQuestion } from './target-question';
import { INK, LIGHT, MAX_TEXT, THIN } from './theme';
import { TrainingQuestion } from './training-question';

const DARK: Lights = { musc: 0, nutri: 0, hydra: 0, bio: 0, rest: 0 };
/** Matches the last frame of the body of light story. */
const STORY_END: Lights = { musc: 0.75, nutri: 0.75, hydra: 0.75, bio: 0.75, rest: 0.75 };
const SOFT: Lights = { musc: 0.15, nutri: 0.15, hydra: 0.15, bio: 0.15, rest: 0.3 };

const GOAL_LIGHTS: Record<Goal, Lights> = {
  muscle: { ...DARK, musc: 1 },
  fat: { ...DARK, bio: 1 },
  strength: { ...DARK, musc: 0.8, nutri: 0.7 },
  food: { ...DARK, nutri: 1 },
  health: { ...DARK, hydra: 0.8, rest: 0.8 },
};

/** The threads run faster and brighter the more active the day. */
const ACTIVITY_LIGHTS: Record<Activity, { speed: number; lights: Lights }> = {
  inactive: { speed: 0.35, lights: { ...DARK, hydra: 0.15, rest: 0.4 } },
  light: { speed: 1, lights: { ...DARK, hydra: 0.4, rest: 0.2 } },
  active: { speed: 2, lights: { ...DARK, hydra: 0.7 } },
  very: { speed: 3.5, lights: { ...DARK, hydra: 1 } },
};

type Step = 'goal' | 'about' | 'size' | 'bmi' | 'target' | 'activity' | 'training' | 'calories';

/** `mark` is the progress line; results belong to the question before them. */
const STEPS: Record<Step, { title: string; mark: number }> = {
  goal: { title: 'What brings you here?', mark: 0 },
  about: { title: 'Tell us about you', mark: 1 },
  size: { title: 'Your starting point', mark: 2 },
  bmi: { title: 'Your BMI', mark: 2 },
  target: { title: 'Where do you want to be?', mark: 3 },
  activity: { title: 'How active is your day?', mark: 4 },
  training: { title: 'How often will you train?', mark: 5 },
  calories: { title: 'Your daily calories', mark: 5 },
};
const QUESTIONS = 6;
const BEFORE_SIZE: Step[] = ['goal', 'about'];

function stepsFor(profile: Profile): Step[] {
  const target: Step[] = needsTarget(profile) ? ['target'] : [];
  return ['goal', 'about', 'size', 'bmi', ...target, 'activity', 'training', 'calories'];
}

/** The moments of the BMI animation, in milliseconds. */
const MEASURE_MS = 3600;
const LAND_MS = 1500;
const REACH_MS = 900;
/** The core gathering light while the calories count up. */
const GATHER_MS = 2200;

type Props = {
  /** Start asking. False while the story still covers the screen. */
  active: boolean;
  onReady?: () => void;
  onDone: () => void;
  /** Only while testing: the answers are required. */
  onSkip?: () => void;
};

export function QuestionsScreen({ active, onReady, onDone, onSkip }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useSafeAreaFrame();
  const still = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({ Outfit_200ExtraLight, Outfit_300Light });
  const [sceneReady, setSceneReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [step, setStep] = useState<Step>('goal');
  const [hint, setHint] = useState('');
  const [landed, setLanded] = useState(false);
  const leaving = useRef(false);

  const time = useSharedValue(0);
  const crop = useSharedValue(0);
  const lights = useSharedValue(STORY_END);
  const pulse = useSharedValue(0);
  const girth = useSharedValue(0);
  const tall = useSharedValue(1);
  const ghostGirth = useSharedValue(0);
  const ghost = useSharedValue(0);
  const beat = useSharedValue(0);
  const speed = useSharedValue(1);
  const measure = useSharedValue(0);
  const land = useSharedValue(0);
  const reach = useSharedValue(0);
  const visible = useSharedValue(0);

  const clock = useFrameCallback((frame) => {
    time.set(time.get() + (speed.get() * Math.min(frame.timeSincePreviousFrame ?? 0, 50)) / 1000);
  }, false);

  useEffect(() => {
    // Without storage the questions still work; the answers just start empty.
    loadProfile()
      .catch(() => null)
      .then((saved) => setProfile(saved ?? { units: defaultUnits() }));
  }, []);

  const running = active && sceneReady && !!profile && (fontsLoaded || !!fontError);
  const goal = profile?.goal;
  const activity = profile?.activity;
  const days = profile?.trainingDays ?? 0;
  const mood = activity && step === 'activity' ? ACTIVITY_LIGHTS[activity] : null;

  useEffect(() => {
    if (!running) return;
    crop.set(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }));
    if (still) return;
    clock.setActive(true);
    return () => clock.setActive(false);
  }, [running, still, clock, crop]);

  useEffect(() => {
    if (!running) return;
    let lit = SOFT;
    if (step === 'goal') lit = goal ? GOAL_LIGHTS[goal] : DARK;
    if (mood) lit = mood.lights;
    if (step === 'training') lit = { ...DARK, musc: 0.1 + days * 0.09 };
    if (step === 'calories') lit = { ...DARK, nutri: 1 };
    lights.set(withTiming(lit, { duration: step === 'calories' ? GATHER_MS : 700 }));
    speed.set(withTiming(mood?.speed ?? 1, { duration: 700 }));
  }, [running, step, goal, mood, days, lights, speed]);

  const heightCm = profile?.heightCm;
  const weightKg = profile?.weightKg;
  useEffect(() => {
    // Keep the figure as drawn until there is something to show.
    if (!running || BEFORE_SIZE.includes(step) || (!heightCm && !weightKg)) return;
    const shape = bodyShape(heightCm ?? START_CM, weightKg ?? START_KG);
    const spring = { damping: 20, stiffness: 90 };
    girth.set(withSpring(shape.girth, spring));
    tall.set(withSpring(shape.tall, spring));
  }, [running, step, heightCm, weightKg, girth, tall]);

  const targetKg = profile ? validTarget(profile) : undefined;
  useEffect(() => {
    const show = step === 'target' && !!heightCm && !!targetKg;
    if (show) {
      ghostGirth.set(withSpring(bodyShape(heightCm, targetKg).girth, { damping: 20, stiffness: 90 }));
    }
    ghost.set(withTiming(show ? 1 : 0, { duration: 400 }));
  }, [step, heightCm, targetKg, ghostGirth, ghost]);

  const handleReady = () => {
    setSceneReady(true);
    visible.set(withTiming(1, { duration: 300 }));
    onReady?.();
  };

  const leave = (then: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    visible.set(
      withTiming(0, { duration: 500 }, (finished) => {
        if (finished) scheduleOnRN(then);
      })
    );
  };

  const buzz = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  const showCalories = () => {
    const arrived = () => {
      buzz();
      setLanded(true);
    };
    if (still) {
      land.set(1);
      setLanded(true);
      return;
    }
    land.set(0);
    land.set(
      withDelay(
        500,
        withTiming(1, { duration: GATHER_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(arrived);
        })
      )
    );
  };

  const showBmi = () => {
    if (still) {
      measure.set(1);
      land.set(1);
      reach.set(1);
      setLanded(true);
      return;
    }
    const arrived = () => {
      buzz();
      setLanded(true);
    };
    measure.set(0);
    land.set(0);
    reach.set(0);
    // Step back to see the whole body for the scan, then make room for the result.
    crop.set(
      withSequence(
        withTiming(-0.7, { duration: 500, easing: Easing.out(Easing.quad) }),
        withDelay(MEASURE_MS * 0.6 - 500, withTiming(1, { duration: 800 }))
      )
    );
    measure.set(withTiming(1, { duration: MEASURE_MS, easing: Easing.inOut(Easing.quad) }));
    land.set(
      withDelay(
        MEASURE_MS - 200,
        withTiming(1, { duration: LAND_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(arrived);
        })
      )
    );
    reach.set(
      withDelay(
        MEASURE_MS + LAND_MS,
        withTiming(1, { duration: REACH_MS, easing: Easing.inOut(Easing.quad) })
      )
    );
  };

  const update = (change: Partial<Profile>) => {
    setHint('');
    setProfile((old) => old && { ...old, ...change });
  };

  /** Losing weight isn't offered to someone already at the bottom of the healthy range. */
  const mustChangeGoal = step === 'target' && !!profile && !targetLimits(profile);

  const missing = () => {
    if (!profile) return '';
    switch (step) {
      case 'goal':
        return profile.goal ? '' : 'Pick one to continue';
      case 'about':
        if (!profile.birthYear) return 'Set your birth year to continue';
        return profile.sex ? '' : 'Pick one of the three to continue';
      case 'size':
        if (!profile.heightCm) return 'Set your height to continue';
        return profile.weightKg ? '' : 'Set your weight to continue';
      case 'target':
        return targetKg || mustChangeGoal ? '' : 'Set your target to continue';
      case 'activity':
        return profile.activity ? '' : 'Pick one to continue';
      case 'training':
        return profile.trainingDays === undefined ? 'Set your days to continue' : '';
      default:
        return '';
    }
  };

  const goTo = (to: Step) => {
    setHint('');
    if (step === 'bmi') {
      crop.set(withTiming(1, { duration: 300 }));
      measure.set(0);
      reach.set(0);
    }
    land.set(0);
    setLanded(false);
    setStep(to);
    if (to === 'bmi') showBmi();
    if (to === 'calories') showCalories();
  };

  const next = () => {
    if (!profile || leaving.current) return;
    const problem = missing();
    if (problem) {
      setHint(problem);
      return;
    }
    if (mustChangeGoal) {
      goTo('goal');
      return;
    }
    const saved = step === 'size' ? { ...profile, weightAt: new Date().toISOString() } : profile;
    setProfile(saved);
    // A failed save shouldn't trap anyone on a question.
    saveProfile(saved).catch(() => {});
    const steps = stepsFor(saved);
    if (step === 'calories') leave(onDone);
    else goTo(steps[steps.indexOf(step) + 1]);
  };

  const back = () => {
    if (!active || !profile || step === 'goal' || leaving.current) return false;
    const steps = stepsFor(profile);
    goTo(steps[steps.indexOf(step) - 1]);
    return true;
  };
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  });
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => backRef.current());
    return () => subscription.remove();
  }, []);

  const touchBody = () => {
    if (!still) pulse.set(withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 600 })));
  };

  const beatMuscles = () => {
    if (!still) beat.set(withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 700 })));
  };

  const isResult = step === 'bmi' || step === 'calories';
  let button = 'Continue';
  if (mustChangeGoal) button = 'Change goal';
  if (step === 'calories') button = 'Start';

  const rootStyle = useAnimatedStyle(() => ({ opacity: visible.get() }));
  const bmi =
    step === 'bmi' && profile?.heightCm && profile.weightKg
      ? bmiOf(profile.heightCm, profile.weightKg)
      : null;
  const adult = !!profile && isAdult(profile);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <QuestionsScene
          time={time}
          crop={crop}
          lights={lights}
          pulse={pulse}
          girth={girth}
          tall={tall}
          ghostGirth={ghostGirth}
          ghost={ghost}
          beat={beat}
          measure={measure}
          land={land}
          reach={reach}
          bmi={bmi}
          adult={adult}
          onReady={handleReady}
        />
      </View>
      {running && (
        <Animated.View entering={still ? undefined : FadeIn.delay(400).duration(500)}
          style={StyleSheet.absoluteFill}>
          <View style={[styles.marks, { top: insets.top + 27 }]} pointerEvents="none">
            {Array.from({ length: QUESTIONS }, (_, i) => (
              <View key={i} style={[styles.mark, i === STEPS[step].mark && styles.markOn]} />
            ))}
          </View>
          <Animated.View
            key={step}
            // With phone animations off these can leave the new question invisible.
            entering={still ? undefined : FadeIn.duration(350).delay(150)}
            exiting={still ? undefined : FadeOut.duration(150)}
            style={StyleSheet.absoluteFill}
            pointerEvents="box-none">
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={MAX_TEXT}
              style={[styles.title, { top: height * 0.16 - 50 }]}>
              {STEPS[step].title}
            </Text>
            {step === 'goal' && (
              <GoalQuestion
                value={profile.goal}
                onChange={(picked) => {
                  // A new goal needs its own target and pace.
                  if (picked !== goal) update({ goal: picked, targetKg: undefined, pace: undefined });
                  Haptics.selectionAsync().catch(() => {});
                }}
              />
            )}
            {step === 'about' && <AboutQuestion profile={profile} onChange={update} />}
            {step === 'size' && (
              <SizeQuestion
                profile={profile}
                onChange={(change) => {
                  update(change);
                  touchBody();
                }}
              />
            )}
            {bmi !== null && <BmiResult bmi={bmi} adult={adult} land={land} landed={landed} />}
            {step === 'target' && <TargetQuestion profile={profile} onChange={update} />}
            {step === 'activity' && (
              <ActivityQuestion
                value={profile.activity}
                onChange={(picked) => {
                  update({ activity: picked });
                  Haptics.selectionAsync().catch(() => {});
                }}
              />
            )}
            {step === 'training' && (
              <TrainingQuestion
                value={profile.trainingDays}
                onChange={(picked) => {
                  if (picked > days) beatMuscles();
                  update({ trainingDays: picked });
                  Haptics.selectionAsync().catch(() => {});
                }}
              />
            )}
            {step === 'calories' && (
              <CaloriesResult profile={profile} land={land} landed={landed} />
            )}
          </Animated.View>
          {(!isResult || landed) && (
            <View style={[styles.prompt, { bottom: insets.bottom }]} pointerEvents="box-none">
              <Text style={styles.hint} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1}>
                {hint}
              </Text>
              <View style={missing() ? styles.waiting : undefined}>
                <SwipePrompt label={button} next onPress={next} />
              </View>
            </View>
          )}
          {onSkip && <SkipButton onPress={() => leave(onSkip)} />}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#FFFFFF' },
  title: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    color: INK,
    fontFamily: THIN,
    fontSize: 29,
  },
  marks: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 8 },
  mark: { width: 20, height: 1.5, backgroundColor: INK, opacity: 0.18 },
  markOn: { opacity: 0.9 },
  prompt: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
  hint: { color: INK, fontFamily: LIGHT, fontSize: 14, height: 18, marginBottom: -8 },
  waiting: { opacity: 0.4 },
});
