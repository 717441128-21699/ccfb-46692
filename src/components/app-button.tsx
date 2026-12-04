import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const palette = {
    primary: { bg: Colors.primary, fg: '#fff', border: Colors.primary },
    secondary: { bg: Colors.surface, fg: Colors.primary, border: Colors.primary },
    danger: { bg: Colors.danger, fg: '#fff', border: Colors.danger },
    ghost: { bg: 'transparent', fg: Colors.textSub, border: Colors.border },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: palette.fg }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
});
