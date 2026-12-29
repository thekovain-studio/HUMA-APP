import * as Haptics from 'expo-haptics';
import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { INK, LIGHT, VIOLET } from './theme';

/** Screen points between two marks. */
const GAP = 9;

type Props = {
  label: string;
  /** What a screen reader says for the current value. */
  spoken: string;
  vertical?: boolean;
  length: number;
  /** Values are whole marks. Both ends must be a multiple of `major`. */
  min: number;
  max: number;
  major: number;
  mark: number;
  markLabel: (mark: number) => string;
  /** The marks that can be chosen, when that is less than the whole ruler. */
  limits?: readonly [number, number];
  /** Marks to light softly, such as a healthy range. */
  band?: readonly [number, number];
  /** Also called for a touch that doesn't move the ruler, which accepts the value showing. */
  onChange: (mark: number) => void;
};

/** A ruler that slides under a fixed pointer. Vertical rulers grow upwards. */
export function Ruler({
  label,
  spoken,
  vertical = false,
  length,
  min,
  max,
  major,
  mark,
  markLabel,
  limits,
  band,
  onChange,
}: Props) {
  const listRef = useRef<FlatList<Block>>(null);
  const [low, high] = limits ?? [min, max];
  const lastRef = useRef(mark);
  const [first] = useState(mark);
  const [blocks] = useState<Block[]>(() =>
    Array.from({ length: (max - min) / major + 1 }, (_, i) => {
      const value = vertical ? max - i * major : min + i * major;
      const lit = band && [Math.max(band[0], value), Math.min(band[1], value + major)];
      return {
        value,
        text: markLabel(value),
        marks: i === (max - min) / major ? 1 : major,
        band: lit && lit[1] > lit[0] ? { from: lit[0] - value, to: lit[1] - value } : undefined,
      };
    })
  );

  const changeRef = useRef(onChange);
  useEffect(() => {
    changeRef.current = onChange;
  });

  const [moves] = useState(() => {
    const offsetOf = (value: number) => (vertical ? max - value : value - min) * GAP;
    const markAt = (offset: number) => {
      const moved = Math.round(offset / GAP);
      return Math.min(Math.max(vertical ? max - moved : min + moved, low), high);
    };
    return { offsetOf, markAt };
  });

  const select = (next: number) => {
    if (next === lastRef.current) return;
    lastRef.current = next;
    changeRef.current(next);
    Haptics.selectionAsync().catch(() => {});
  };

  const step = (by: number) => {
    const next = Math.min(Math.max(lastRef.current + by, low), high);
    listRef.current?.scrollToOffset({ offset: moves.offsetOf(next), animated: false });
    select(next);
  };

  return (
    <View
      style={vertical ? { height: length, width: 66 } : { width: length, height: 62 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: spoken }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}>
      <Marks
        listRef={listRef}
        lastRef={lastRef}
        blocks={blocks}
        vertical={vertical}
        length={length}
        size={major * GAP}
        start={moves.offsetOf(first)}
        markAt={moves.markAt}
        offsetOf={moves.offsetOf}
        changeRef={changeRef}
      />
      <View
        pointerEvents="none"
        style={[
          styles.pointer,
          vertical
            ? { top: length / 2 - 1, right: 0, height: 2, width: 30 }
            : { left: length / 2 - 1, top: 0, width: 2, height: 34 },
        ]}
      />
    </View>
  );
}

/** `band` is the lit part, in marks from the start of the block. Horizontal rulers only. */
type Block = { value: number; text: string; marks: number; band?: { from: number; to: number } };

type MarksProps = {
  listRef: RefObject<FlatList<Block> | null>;
  lastRef: RefObject<number>;
  blocks: Block[];
  vertical: boolean;
  length: number;
  size: number;
  start: number;
  markAt: (offset: number) => number;
  offsetOf: (mark: number) => number;
  changeRef: RefObject<(mark: number) => void>;
};

/** Kept apart, with props that never change, so a new value doesn't redraw every mark. */
const Marks = memo(function Marks({
  listRef,
  lastRef,
  blocks,
  vertical,
  length,
  size,
  start,
  markAt,
  offsetOf,
  changeRef,
}: MarksProps) {
  /** The list also scrolls while it finds its starting place; only a finger sets a value. */
  const touched = useRef(false);
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);

  const offset = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    vertical ? event.nativeEvent.contentOffset.y : event.nativeEvent.contentOffset.x;

  const slide = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!touched.current) return;
    const next = markAt(offset(event));
    if (next === lastRef.current) return;
    lastRef.current = next;
    changeRef.current(next);
    Haptics.selectionAsync().catch(() => {});
  };

  // Built-in snapping kills the glide, which a ruler this long needs, so settle by hand.
  const settle = () => {
    listRef.current?.scrollToOffset({ offset: offsetOf(lastRef.current), animated: true });
  };
  useEffect(() => () => clearTimeout(resting.current), []);

  return (
    <FlatList
      ref={listRef}
      horizontal={!vertical}
      data={blocks}
      keyExtractor={(block) => String(block.value)}
      getItemLayout={(_, i) => ({ length: size, offset: size * i, index: i })}
      initialScrollIndex={Math.floor(start / size)}
      contentOffset={vertical ? { x: 0, y: start } : { x: start, y: 0 }}
      onTouchStart={() => {
        touched.current = true;
        changeRef.current(lastRef.current);
      }}
      onScroll={slide}
      onScrollEndDrag={() => {
        // Only settle here if no glide follows; the glide settles itself when it ends.
        clearTimeout(resting.current);
        resting.current = setTimeout(settle, 120);
      }}
      onMomentumScrollBegin={() => clearTimeout(resting.current)}
      onMomentumScrollEnd={settle}
      scrollEventThrottle={16}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      // Centre the first and last marks under the pointer; the last block has only one mark.
      contentContainerStyle={
        vertical
          ? { paddingTop: length / 2, paddingBottom: length / 2 - size }
          : { paddingLeft: length / 2, paddingRight: length / 2 - size }
      }
      renderItem={({ item }) => <MarkBlock block={item} vertical={vertical} size={size} />}
    />
  );
});

const MarkBlock = memo(function MarkBlock({
  block,
  vertical,
  size,
}: {
  block: Block;
  vertical: boolean;
  size: number;
}) {
  return (
    <View style={vertical ? { height: size, width: 66 } : { width: size, height: 62 }}>
      {block.band && (
        <View
          style={[
            styles.band,
            { left: block.band.from * GAP, width: (block.band.to - block.band.from) * GAP },
          ]}
        />
      )}
      {Array.from({ length: block.marks }, (_, i) => (
        <View
          key={i}
          style={[
            styles.tick,
            vertical
              ? { top: i * GAP - 0.5, right: 0, height: 1, width: i === 0 ? 24 : 12 }
              : { left: i * GAP - 0.5, top: 0, width: 1, height: i === 0 ? 26 : 14 },
            i === 0 && styles.major,
          ]}
        />
      ))}
      <Text
        maxFontSizeMultiplier={1}
        style={[styles.number, vertical ? styles.numberBeside : styles.numberBelow]}>
        {block.text}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  tick: { position: 'absolute', backgroundColor: INK, opacity: 0.25 },
  major: { opacity: 0.6 },
  band: { position: 'absolute', top: 0, height: 26, backgroundColor: VIOLET, opacity: 0.16 },
  number: { position: 'absolute', color: INK, opacity: 0.65, fontFamily: LIGHT, fontSize: 13 },
  numberBeside: { right: 34, top: -8 },
  numberBelow: { top: 38, left: -30, width: 60, textAlign: 'center' },
  pointer: { position: 'absolute', backgroundColor: VIOLET, borderRadius: 1 },
});
