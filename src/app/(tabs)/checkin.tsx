import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { Badge, Card } from '@/components/badge-card';
import { ClockBar } from '@/components/clock-bar';
import { FilingCard } from '@/components/filing-card';
import { PickerModal } from '@/components/picker-modal';
import { ScreenHeader } from '@/components/screen-header';
import { toast } from '@/components/toast';
import { VesselSwitcher } from '@/components/vessel-switcher';
import { Colors, Radius } from '@/constants/theme';
import { activeFilingFor } from '@/domain/engine';
import { stationApi, useStore } from '@/store/use-store';
import { ESCALATION_TEXT, relTime } from '@/utils/format';

export default function CheckInScreen() {
  const insets = useSafeAreaInsets();
  const vessels = useStore((s) => s.vessels);
  const currentVesselId = useStore((s) => s.currentVesselId);
  const filings = useStore((s) => s.filings);
  const checkIns = useStore((s) => s.checkIns);
  const switchVessel = useStore((s) => s.switchVessel);
  const submitCheckIn = useStore((s) => s.submitCheckIn);
  const simNow = useStore((s) => s.simNow());

  const vessel = vessels.find((v) => v.id === currentVesselId) ?? vessels[0];
  const filing = activeFilingFor(vessel.id, filings);
  const myCheckIns = filing
    ? checkIns.filter((c) => c.filingId === filing.id).sort((a, b) => b.at - a.at)
    : [];

  const [locating, setLocating] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number; zoneName: string } | null>(null);
  const [vesselPicker, setVesselPicker] = useState(false);

  const overdue = filing?.status === 'at_sea' && simNow > filing.nextCheckInAt;

  const locateThenReport = async () => {
    if (!filing) {
      toast.error('当前船舶没有在海报备单');
      return;
    }
    setLocating(true);
    try {
      const p = await stationApi.locate(); // 模拟 GPS
      setPos(p);
      const res = submitCheckIn(p.lat, p.lng);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.page}>
      <ScreenHeader title="报平安" subtitle="到点提醒，一键上报带位置" />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 90, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <ClockBar />
        <VesselSwitcher vessel={vessel} onPress={() => setVesselPicker(true)} />

        {!filing ? (
          <Card>
            <Text style={styles.emptyTitle}>当前没有在海报备</Text>
            <Text style={styles.muted}>请先在「出海报备」页完成出港填报，到点后这里会提醒报平安。</Text>
          </Card>
        ) : (
          <>
            {overdue ? (
              <View style={styles.overdueBanner}>
                <Text style={styles.overdueTitle}>
                  已超过应报时间 {relTime(filing.nextCheckInAt, simNow)}
                </Text>
                <Text style={styles.overdueSub}>
                  {filing.escalation === 'normal'
                    ? '请立即上报平安，否则将逐级通知家属和值班员'
                    : `当前状态：${ESCALATION_TEXT[filing.escalation]}，请立刻报平安解除升级`}
                </Text>
              </View>
            ) : null}

            <FilingCard filing={filing} now={simNow} checkInCount={myCheckIns.length} />

            <Card style={styles.reportBox}>
              <Text style={styles.reportTitle}>一键报平安（模拟定位 + 模拟通知）</Text>
              {pos ? (
                <View style={styles.posRow}>
                  <Badge text={`GPS ${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`} tone="at_sea" />
                  <Text style={styles.muted}>{pos.zoneName}</Text>
                </View>
              ) : (
                <Text style={styles.muted}>点击后先获取模拟船位，再连同位置一起上报站里。</Text>
              )}
              <AppButton
                title={locating ? '正在定位…' : '一键报平安'}
                onPress={locateThenReport}
                disabled={locating || filing.status !== 'at_sea'}
              />
              {locating ? <ActivityIndicator color={Colors.primary} /> : null}
              {filing.status === 'search_rescue' ? (
                <Text style={styles.dangerText}>该单已进入搜救流程，普通报平安入口关闭，请联系值班员。</Text>
              ) : null}
            </Card>

            <Card>
              <Text style={styles.historyTitle}>本航次报平安记录（{myCheckIns.length}）</Text>
              {myCheckIns.length === 0 ? (
                <Text style={styles.muted}>还没有报平安记录。</Text>
              ) : (
                myCheckIns.map((c, i) => (
                  <View key={c.id} style={styles.historyItem}>
                    <View style={styles.dot} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyText}>
                        第 {myCheckIns.length - i} 次 · {new Date(c.at).toLocaleString('zh-CN', { hour12: false })}
                      </Text>
                      <Text style={styles.muted}>
                        {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                      </Text>
                    </View>
                  </View>
                ))
              )}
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
          setPos(null);
          setVesselPicker(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  muted: { fontSize: 13, color: Colors.textSub, lineHeight: 19 },
  dangerText: { fontSize: 13, color: Colors.danger, fontWeight: '800' },
  overdueBanner: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    padding: 14,
    gap: 4,
  },
  overdueTitle: { fontSize: 15.5, fontWeight: '900', color: Colors.danger },
  overdueSub: { fontSize: 13, color: Colors.danger, fontWeight: '600' },
  reportBox: { gap: 10 },
  reportTitle: { fontSize: 15.5, fontWeight: '900', color: Colors.text },
  posRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  historyTitle: { fontSize: 15, fontWeight: '900', color: Colors.text, marginBottom: 4 },
  historyItem: { flexDirection: 'row', gap: 10, paddingVertical: 7, alignItems: 'flex-start' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.primary, marginTop: 5 },
  historyText: { fontSize: 13.5, fontWeight: '700', color: Colors.text },
});
