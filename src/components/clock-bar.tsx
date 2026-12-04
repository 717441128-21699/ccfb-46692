import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';
import { useStore } from '@/store/use-store';
import { fmtFull } from '@/utils/format';

/** 顶部模拟时钟条：显示模拟时间、流速、休渔/台风状态 */
export function ClockBar() {
  const simNow = useStore((s) => s.simNow());
  const speed = useStore((s) => s.clock.speed);
  const moratorium = useStore((s) => s.config.moratoriumActive);
  const typhoon = useStore((s) => s.config.typhoon.active);

  return (
    <View style={styles.bar}>
      <View>
        <Text style={styles.label}>模拟站务时间</Text>
        <Text style={styles.time}>{fmtFull(simNow)}</Text>
      </View>
      <View style={styles.chips}>
        {speed !== 1 ? (
          <View style={[styles.chip, { backgroundColor: Colors.warningSoft }]}>
            <Text style={[styles.chipText, { color: Colors.warning }]}>×{speed} 流速</Text>
          </View>
        ) : null}
        {moratorium ? (
          <View style={[styles.chip, { backgroundColor: Colors.purpleSoft }]}>
            <Text style={[styles.chipText, { color: Colors.purple }]}>休渔期</Text>
          </View>
        ) : null}
        {typhoon ? (
          <View style={[styles.chip, { backgroundColor: Colors.dangerSoft }]}>
            <Text style={[styles.chipText, { color: Colors.danger }]}>台风预警</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    gap: 8,
  },
  label: { color: '#b9d9e8', fontSize: 11.5, fontWeight: '600' },
  time: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.4 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
  chip: { borderRadius: Radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  chipText: { fontSize: 11.5, fontWeight: '800' },
});
