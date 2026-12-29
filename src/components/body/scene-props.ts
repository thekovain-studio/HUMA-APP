import type { SharedValue } from 'react-native-reanimated';

export type BodySceneProps = {
  /** Seconds, only used to keep the light moving. */
  time: SharedValue<number>;
  /** How much of the figure has arrived, 0 to 1. */
  weave: SharedValue<number>;
  /** Story position: 0 to 4 are the sections, 5 is the end. */
  position: SharedValue<number>;
  onReady: () => void;
};
