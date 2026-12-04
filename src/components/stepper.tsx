import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

/** 数字步进器：人数等整数字段 */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 30,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label?: string;
}) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          style={[styles.btn, value <= min && styles.btnOff]}
          onPress={() => onChange(Math.max(min, value - 1))}
        >
          <Text style={styles.btnText}>－</Text>
        </Pressable>
        <View style={styles.valueBox}>
          <Text style={styles.value}>{value}</Text>
          <Text style={styles.unit}>人</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          style={[styles.btn, value >= max && styles.btnOff]}
          onPress={() => onChange(Math.min(max, value + 1))}
        >
          <Text style={styles.btnText}>＋</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: Colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btn: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOff: { backgroundColor: Colors.textMuted },
  btnText: { color: '#fff', fontSize: 22, fontWeight: '800', lineHeight: 24 },
  valueBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: 9,
  },
  value: { fontSize: 22, fontWeight: '800', color: Colors.text },
  unit: { fontSize: 13, color: Colors.textSub, fontWeight: '600' },
});
