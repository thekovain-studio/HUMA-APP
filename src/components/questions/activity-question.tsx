import { StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import { ACTIVITIES, type Activity } from './plan';

type Props = { value?: Activity; onChange: (activity: Activity) => void };

export function ActivityQuestion({ value, onChange }: Props) {
  const { height } = useSafeAreaFrame();
  return (
    <View style={[styles.list, { top: height * 0.55 }]} accessibilityRole="radiogroup">
      {ACTIVITIES.map((item) => (
        <Choice
          key={item.id}
          label={item.label}
          detail={item.detail}
          size={20}
          selected={item.id === value}
          onPress={() => onChange(item.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
