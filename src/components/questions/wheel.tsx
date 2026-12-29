import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { INK, MAX_TEXT, THIN } from './theme';

const ROW = 42;

type Props = {
  label: string;
  items: readonly string[];
  index: number;
  width: number;
  /** Also called for a touch that doesn't move the wheel, which accepts the value showing. */
  onChange: (index: number) => void;
};

/** A small scroll wheel showing three rows, with the chosen one in the middle. */
export function Wheel({ label, items, index, width, onChange }: Props) {
  const list = useRef<FlatList<string>>(null);
  const placed = useRef(false);
  /** The list also scrolls while it finds its starting place; only a finger sets a value. */
  const touched = useRef(false);
  const [current, setCurrent] = useState(index);
  const shown = Math.min(current, items.length - 1);

  const select = (next: number) => {
    const row = Math.min(Math.max(next, 0), items.length - 1);
    if (row === current) return;
    setCurrent(row);
    onChange(row);
    Haptics.selectionAsync().catch(() => {});
  };

  const step = (by: number) => {
    const next = Math.min(Math.max(shown + by, 0), items.length - 1);
    list.current?.scrollToOffset({ offset: next * ROW, animated: false });
    select(next);
  };

  return (
    <View
      style={{ width, height: ROW * 3 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[shown] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}>
      <FlatList
        ref={list}
        data={items}
        extraData={shown}
        keyExtractor={(item) => item}
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        initialScrollIndex={index}
        onLayout={() => {
          if (placed.current) return;
          placed.current = true;
          list.current?.scrollToOffset({ offset: index * ROW, animated: false });
        }}
        onTouchStart={() => {
          touched.current = true;
          onChange(shown);
        }}
        onScroll={(event) => {
          if (touched.current) select(Math.round(event.nativeEvent.contentOffset.y / ROW));
        }}
        scrollEventThrottle={16}
        snapToInterval={ROW}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        renderItem={({ item, index: i }) => (
          <View style={styles.row}>
            <Text
              maxFontSizeMultiplier={MAX_TEXT}
              style={[styles.text, { opacity: i === shown ? 1 : 0.3 }]}>
              {item}
            </Text>
          </View>
        )}
      />
      <View style={styles.window} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: ROW },
  row: { height: ROW, alignItems: 'center', justifyContent: 'center' },
  text: { color: INK, fontFamily: THIN, fontSize: 27 },
  window: {
    position: 'absolute',
    top: ROW,
    left: 8,
    right: 8,
    height: ROW,
    borderColor: 'rgba(43,42,53,0.18)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
});
