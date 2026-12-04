import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Colors, Radius, StatusColor } from '@/constants/theme';

export function Badge({
  text,
  tone = 'normal',
  style,
}: {
  text: string;
  tone?: keyof typeof StatusColor;
  style?: StyleProp<ViewStyle>;
}) {
  const c = StatusColor[tone] ?? StatusColor.normal;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.fg }, style]}>
      <Text style={[styles.badgeText, { color: c.fg }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export function Card({
  children,
  style,
  danger,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  danger?: boolean;
}) {
  return (
    <View style={[styles.card, danger && styles.cardDanger, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
  },
  cardDanger: {
    borderColor: Colors.danger,
    borderWidth: 1.5,
    backgroundColor: Colors.dangerSoft,
  },
});
