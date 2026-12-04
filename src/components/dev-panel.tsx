import { Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '@/components/app-button';
import { Colors, Radius } from '@/constants/theme';
import { useStore } from '@/store/use-store';
import { toast } from '@/components/toast';

const SPEEDS = [1, 30, 60, 300];

export function DevPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const speed = useStore((s) => s.clock.speed);
  const setSpeed = useStore((s) => s.setSpeed);
  const jump = useStore((s) => s.jumpMinutes);
  const resetClock = useStore((s) => s.resetClock);
  const moratorium = useStore((s) => s.config.moratoriumActive);
  const toggleMoratorium = useStore((s) => s.toggleMoratorium);
  const typhoon = useStore((s) => s.config.typhoon.active);
  const toggleTyphoon = useStore((s) => s.toggleTyphoon);
  const interval = useStore((s) => s.config.checkInIntervalMin);
  const setIntervalMin = useStore((s) => s.setCheckInInterval);
  const reseed = useStore((s) => s.reseed);
  const clearNotices = useStore((s) => s.clearNotices);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.mask}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>开发模拟控制台</Text>
            <AppButton title="关闭" variant="ghost" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
            <Section title="模拟时钟">
              <View style={styles.row}>
                {SPEEDS.map((sp) => (
                  <AppButton
                    key={sp}
                    title={sp === 1 ? '实时' : `×${sp}`}
                    variant={speed === sp ? 'primary' : 'secondary'}
                    onPress={() => {
                      setSpeed(sp);
                      toast.show(`时间流速 ×${sp}`);
                    }}
                    style={styles.speedBtn}
                  />
                ))}
              </View>
              <View style={styles.row}>
                <AppButton title="+15 分" variant="secondary" onPress={() => jump(15)} style={styles.speedBtn} />
                <AppButton title="+1 小时" variant="secondary" onPress={() => jump(60)} style={styles.speedBtn} />
                <AppButton title="+3 小时" variant="secondary" onPress={() => jump(180)} style={styles.speedBtn} />
                <AppButton title="回到实时" variant="ghost" onPress={resetClock} style={styles.speedBtn} />
              </View>
              <Text style={styles.hint}>加速后可在几十秒内演示「超时提醒 → 家属值班 → 搜救待命」三级升级。</Text>
            </Section>

            <Section title="管控开关">
              <ToggleRow
                label="休渔期"
                desc="开启后 A2、B1 禁捕海区不能报备"
                value={moratorium}
                onChange={toggleMoratorium}
              />
              <ToggleRow
                label="台风预警"
                desc="发布后值班页所有在海船标红"
                value={typhoon}
                onChange={toggleTyphoon}
              />
            </Section>

            <Section title={`报平安间隔（当前 ${interval / 60} 小时）`}>
              <View style={styles.row}>
                {[60, 180, 360].map((m) => (
                  <AppButton
                    key={m}
                    title={`${m / 60} 小时`}
                    variant={interval === m ? 'primary' : 'secondary'}
                    onPress={() => setIntervalMin(m)}
                    style={styles.speedBtn}
                  />
                ))}
              </View>
              <Text style={styles.hint}>仅影响之后新提交的报备单；已有报备单保持各自间隔。</Text>
            </Section>

            <Section title="演示数据">
              <AppButton
                title="重置为初始演示数据"
                variant="danger"
                onPress={() => {
                  reseed();
                  onClose();
                  toast.success('演示数据已重置');
                }}
              />
              <AppButton title="清空通知中心" variant="ghost" onPress={() => { clearNotices(); toast.show('通知已清空'); }} />
            </Section>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );
}

function ToggleRow({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: () => void }) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.hint}>{desc}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: Colors.primary, false: Colors.border }} />
    </View>
  );
}

const styles = StyleSheet.create({
  mask: { flex: 1, backgroundColor: 'rgba(10,30,48,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: 16,
    maxHeight: '85%',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '900', color: Colors.text },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 14.5, fontWeight: '900', color: Colors.primaryDark },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  speedBtn: { flex: 1, minWidth: 72, paddingVertical: 10 },
  hint: { fontSize: 12, color: Colors.textMuted, lineHeight: 17 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleLabel: { fontSize: 14.5, fontWeight: '700', color: Colors.text },
});
