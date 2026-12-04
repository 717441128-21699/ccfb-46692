import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { Card } from '@/components/badge-card';
import { ClockBar } from '@/components/clock-bar';
import { FilingCard } from '@/components/filing-card';
import { PickerModal } from '@/components/picker-modal';
import { ScreenHeader } from '@/components/screen-header';
import { Stepper } from '@/components/stepper';
import { toast } from '@/components/toast';
import { VesselSwitcher } from '@/components/vessel-switcher';
import { Colors, Radius } from '@/constants/theme';
import { activeFilingFor } from '@/domain/engine';
import { useStore } from '@/store/use-store';

export default function ReturnScreen() {
  const insets = useSafeAreaInsets();
  const vessels = useStore((s) => s.vessels);
  const currentVesselId = useStore((s) => s.currentVesselId);
  const filings = useStore((s) => s.filings);
  const switchVessel = useStore((s) => s.switchVessel);
  const close = useStore((s) => s.close);
  const simNow = useStore((s) => s.simNow());

  const vessel = vessels.find((v) => v.id === currentVesselId) ?? vessels[0];
  const filing = activeFilingFor(vessel.id, filings);

  const [returnedCrew, setReturnedCrew] = useState(1);
  const [vesselPicker, setVesselPicker] = useState(false);
  const [confirm, setConfirm] = useState<null | 'normal' | 'mismatch'>(null);

  const mismatch = !!filing && returnedCrew !== filing.crewCount;

  const doClose = () => {
    const res = close(returnedCrew);
    setConfirm(null);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <View style={styles.page}>
      <ScreenHeader title="回港核销" subtitle="核对回港人数，人数不符直接升级搜救" />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 90, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <ClockBar />
        <VesselSwitcher vessel={vessel} onPress={() => setVesselPicker(true)} />

        {!filing ? (
          <Card>
            <Text style={styles.emptyTitle}>当前没有可核销的报备单</Text>
            <Text style={styles.muted}>回港核销需要一条在海状态的报备单。</Text>
          </Card>
        ) : filing.status === 'search_rescue' ? (
          <>
            <FilingCard filing={filing} now={simNow} />
            <Card danger>
              <Text style={styles.dangerTitle}>该报备单已进入搜救流程</Text>
              <Text style={styles.muted}>
                报备 {filing.crewCount} 人 / 回港 {filing.returnedCrewCount} 人，请到值班页面跟进搜救，不能重复核销。
              </Text>
            </Card>
          </>
        ) : (
          <>
            <FilingCard filing={filing} now={simNow} />

            <Card style={{ gap: 14 }}>
              <Text style={styles.sectionTitle}>回港人数清点</Text>
              <Stepper
                label={`实际回港人数（报备 ${filing.crewCount} 人）`}
                value={returnedCrew}
                onChange={setReturnedCrew}
                min={0}
                max={Math.max(20, filing.crewCount + 2)}
              />

              {mismatch ? (
                <View style={styles.mismatchBox}>
                  <Text style={styles.dangerTitle}>⚠ 人数对不上：少 {filing.crewCount - returnedCrew} 人</Text>
                  <Text style={styles.mismatchBody}>
                    按规定不能正常核销，提交后立即升级为搜救待命，自动通知值班领导、家属与海警（模拟通知）。
                  </Text>
                </View>
              ) : (
                <View style={styles.matchBox}>
                  <Text style={styles.matchTitle}>✓ 人数一致，可正常核销</Text>
                </View>
              )}

              <AppButton
                title={mismatch ? '提交并启动搜救' : '确认回港核销'}
                variant={mismatch ? 'danger' : 'primary'}
                onPress={() => setConfirm(mismatch ? 'mismatch' : 'normal')}
              />
            </Card>
          </>
        )}
      </ScrollView>

      <PickerModal
        visible={vesselPicker}
        title="切换当前渔船（演示身份）"
        options={vessels.map((v) => ({ value: v.id, label: v.name, sub: `${v.captain} · ${v.homePort}` }))}
        selected={vessel.id}
        onClose={() => setVesselPicker(false)}
        onSelect={(id) => {
          switchVessel(id);
          setReturnedCrew(1);
          setVesselPicker(false);
        }}
      />

      <Modal visible={confirm !== null} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <View style={styles.mask}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{confirm === 'mismatch' ? '确认人数不符并升级搜救？' : '确认回港核销？'}</Text>
            <Text style={styles.dialogBody}>
              {confirm === 'mismatch'
                ? `报备 ${filing?.crewCount} 人，实际回港 ${returnedCrew} 人。该操作将通知值班领导与海警，演示环境下同样会产生模拟短信和电话记录。`
                : `全员 ${returnedCrew} 人安全回港，报备单将标记为已核销。`}
            </Text>
            <View style={styles.dialogBtns}>
              <AppButton title="取消" variant="ghost" onPress={() => setConfirm(null)} style={{ flex: 1 }} />
              <AppButton
                title={confirm === 'mismatch' ? '启动搜救' : '确认核销'}
                variant={confirm === 'mismatch' ? 'danger' : 'primary'}
                onPress={doClose}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  sectionTitle: { fontSize: 16.5, fontWeight: '900', color: Colors.text },
  muted: { fontSize: 13, color: Colors.textSub, lineHeight: 19 },
  mismatchBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    padding: 13,
    gap: 5,
  },
  dangerTitle: { fontSize: 15, fontWeight: '900', color: Colors.danger },
  mismatchBody: { fontSize: 13, color: Colors.danger, lineHeight: 19, fontWeight: '600' },
  matchBox: { backgroundColor: Colors.successSoft, borderRadius: Radius.md, padding: 12, borderWidth: 1, borderColor: Colors.success },
  matchTitle: { fontSize: 14, fontWeight: '800', color: Colors.success },
  mask: { flex: 1, backgroundColor: 'rgba(10,30,48,0.5)', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 18, gap: 12 },
  dialogTitle: { fontSize: 17, fontWeight: '900', color: Colors.text },
  dialogBody: { fontSize: 13.5, color: Colors.textSub, lineHeight: 20 },
  dialogBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
