import { StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { Choice } from './choice';
import { GOALS, type Goal } from './profile';

type Props = { value?: Goal; onChange: (goal: Goal) => void };

export function GoalQuestion({ value, onChange }: Props) {
  const { height } = useSafeAreaFrame();
  return (
    <View style={[styles.list, { top: height * 0.55 }]} accessibilityRole="radiogroup">
      {GOALS.map((goal) => (
        <Choice
          key={goal.id}
          label={goal.label}
          size={22}
          selected={goal.id === value}
          onPress={() => onChange(goal.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
