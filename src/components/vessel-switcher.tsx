import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';
import type { Vessel } from '@/domain/types';

/** 当前船老大身份切换（演示用：一部手机可切换不同渔船） */
export function VesselSwitcher({
  vessel,
  onPress,
}: {
  vessel: Vessel;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.wrap} onPress={onPress}>
      <View style={styles.iconBox}>
        <Ionicons name="boat" size={20} color={Colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{vessel.name}</Text>
        <Text style={styles.sub}>
          船长 {vessel.captain} · {vessel.homePort}
        </Text>
      </View>
      <Ionicons name="chevron-down" size={18} color={Colors.textSub} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '800', color: Colors.text },
  sub: { fontSize: 12.5, color: Colors.textSub, marginTop: 1 },
});
