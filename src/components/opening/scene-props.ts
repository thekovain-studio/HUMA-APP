import type { SharedValue } from 'react-native-reanimated';

export type Point = { x: number; y: number };

export type SceneProps = {
  /** Seconds into the opening. */
  time: SharedValue<number>;
  /** Where the finger is, and how strongly the energy leans toward it (0 to 1). */
  touch: SharedValue<Point>;
  pull: SharedValue<number>;
  /** Seconds since the door took off, 0 before. */
  launch: SharedValue<number>;
  onReady: () => void;
};
