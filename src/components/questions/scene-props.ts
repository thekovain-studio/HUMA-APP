import type { SharedValue } from 'react-native-reanimated';

/** How brightly each part of the body is lit, 0 to 1. */
export type Lights = { musc: number; nutri: number; hydra: number; bio: number; rest: number };

export type QuestionsSceneProps = {
  time: SharedValue<number>;
  /** 0 as the story leaves it; 1 head to hips, with room for the question; -0.7 down to the feet. */
  crop: SharedValue<number>;
  lights: SharedValue<Lights>;
  /** A brief glow in answer to a touch. */
  pulse: SharedValue<number>;
  /** The figure's shape; see `bodyShape`. */
  girth: SharedValue<number>;
  tall: SharedValue<number>;
  /** Girth of the body being aimed for, drawn as an outline, and how strongly it shows. */
  ghostGirth: SharedValue<number>;
  ghost: SharedValue<number>;
  /** One beat through the muscles, 0 to 1. */
  beat: SharedValue<number>;
  /** The ring of light scanning the body, then opening into the BMI scale, 0 to 1. */
  measure: SharedValue<number>;
  /** The dot travelling along the scale, 0 to 1. */
  land: SharedValue<number>;
  /** The healthy range lighting up and the thread reaching for it, 0 to 1. */
  reach: SharedValue<number>;
  bmi: number | null;
  /** The adult ranges don't apply to under-18s. */
  adult: boolean;
  onReady: () => void;
};
