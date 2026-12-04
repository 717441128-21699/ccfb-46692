import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { Badge, Card } from '@/components/badge-card';
import { ClockBar } from '@/components/clock-bar';
import { Field } from '@/components/field';
import { PickerModal, type PickerOption } from '@/components/picker-modal';
import { ScreenHeader } from '@/components/screen-header';
import { Stepper } from '@/components/stepper';
import { toast } from '@/components/toast';
import { VesselSwitcher } from '@/components/vessel-switcher';
import { Colors, Radius } from '@/constants/theme';
import { activeFilingFor } from '@/domain/engine';
import { useStore } from '@/store/use-store';
import { ESCALATION_TEXT, fmtFull, relTime } from '@/utils/format';

const ETA_CHOICES = [
  { label: '4 小时（近岸短航次）', hours: 4 },
  { label: '8 小时（一个潮汛）', hours: 8 },
  { label: '12 小时（半天作业）', hours: 12 },
  { label: '24 小时（一夜出海）', hours: 24 },
  { label: '36 小时（两夜作业）', hours: 36 },
];

export default function FileFilingScreen() {
  const insets = useSafeAreaInsets();
  const vessels = useStore((s) => s.vessels);
  const zones = useStore((s) => s.zones);
  const filings = useStore((s) => s.filings);
  const currentVesselId = useStore((s) => s.currentVesselId);
  const switchVessel = useStore((s) => s.switchVessel);
  const fileFiling = useStore((s) => s.fileFiling);
  const moratorium = useStore((s) => s.config.moratoriumActive);
  const intervalMin = useStore((s) => s.config.checkInIntervalMin);
  const simNow = useStore((s) => s.simNow());

  const vessel = vessels.find((v) => v.id === currentVesselId) ?? vessels[0];
  const active = activeFilingFor(vessel.id, filings);

  const [captain, setCaptain] = useState(vessel.captain);
  const [crew, setCrew] = useState(3);
  const [zoneId, setZoneId] = useState(zones[0].id);
  const [etaHours, setEtaHours] = useState(8);
  const [picker, setPicker] = useState<null | 'vessel' | 'zone' | 'eta'>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];
  const etaAt = simNow + etaHours * 60 * 60 * 1000;

  const zoneOptions: PickerOption[] = useMemo(
    () =>
      zones.map((z) => ({
        value: z.id,
        label: z.name,
        sub: z.bannedInMoratorium
          ? moratorium
            ? '休渔期禁捕，当前不可报备'
            : '休渔期内为禁捕海区（当前可报）'
          : '常年可作业海区',
        danger: z.bannedInMoratorium && moratorium,
        disabled: z.bannedInMoratorium && moratorium,
      })),
    [zones, moratorium],
  );

  const onSubmit = () => {
    const res = fileFiling({
      vesselId: vessel.id,
      vesselName: vessel.name,
      captain: captain.trim() || vessel.captain,
      crewCount: crew,
      zoneId,
      etaAt,
    });
    if (!res.ok) {
      setFormError(res.message);
      toast.error(res.message);
      return;
    }
    setFormError(null);
    toast.success('出海报备成功，值班页已同步');
  };

  return (
    <View style={styles.page}>
      <ScreenHeader title="出海报备" subtitle="出港前填报，站里值班页实时同步" />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 90, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <ClockBar />
        <VesselSwitcher vessel={vessel} onPress={() => setPicker('vessel')} />

        {active ? (
          <Card danger={active.status === 'search_rescue'}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>当前已有未核销报备</Text>
              <Badge
                text={active.status === 'search_rescue' ? '搜救中' : ESCALATION_TEXT[active.escalation]}
                tone={active.status === 'search_rescue' ? 'search_rescue' : active.escalation}
              />
            </View>
            <Text style={styles.muted}>
              {active.zoneName} · {active.crewCount} 人 · 出港 {fmtFull(active.departAt)}
            </Text>
            <Text style={[styles.muted, active.status === 'at_sea' && simNow > active.etaAt && { color: Colors.danger, fontWeight: '700' }]}>
              预计回港 {fmtFull(active.etaAt)}（{relTime(active.etaAt, simNow)}）
            </Text>
            <Text style={styles.warnText}>同一条船不能同时有两份没核销的报备，请先回港核销。</Text>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>报备信息</Text>

          <Field label="船名" value={vessel.name} editable={false} />
          <Field
            label="船长"
            value={captain}
            onChangeText={setCaptain}
            placeholder="船长姓名"
            hint={`默认读取档案船长 ${vessel.captain}，可修改`}
          />
          <Stepper label="出海人数" value={crew} onChange={setCrew} min={1} max={20} />

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>作业海区</Text>
            <AppButton
              title={`${zone.name}${zone.bannedInMoratorium && moratorium ? '（禁捕）' : ''}`}
              variant={zone.bannedInMoratorium && moratorium ? 'danger' : 'secondary'}
              onPress={() => setPicker('zone')}
            />
            {zone.bannedInMoratorium && moratorium ? (
              <Text style={styles.errorText}>休渔期内该海区禁捕，不能选择</Text>
            ) : null}
          </View>

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>预计回港时间</Text>
            <AppButton
              title={`${etaHours} 小时后 · ${fmtFull(etaAt)}`}
              variant="secondary"
              onPress={() => setPicker('eta')}
            />
          </View>

          <View style={styles.intervalHint}>
            <Text style={styles.muted}>
              报平安间隔：每 {intervalMin / 60} 小时一次，到点 App 自动提醒（模拟通知）
            </Text>
          </View>

          {formError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <AppButton
            title="提交出海报备"
            onPress={onSubmit}
            disabled={!!active}
            style={{ marginTop: 4 }}
          />
          {active ? <Text style={styles.centerMuted}>存在未核销报备，提交按钮已锁定</Text> : null}
        </Card>

        {moratorium ? (
          <View style={styles.moratoriumBox}>
            <Text style={styles.moratoriumTitle}>休渔期管控中</Text>
            <Text style={styles.muted}>
              虚线红色海区（{zones.filter((z) => z.bannedInMoratorium).map((z) => z.id).join('、')}）禁止报备，可在
              「值班页面 → 开发模拟」里切换休渔期。
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <PickerModal
        visible={picker === 'vessel'}
        title="切换当前渔船（演示身份）"
        options={vessels.map((v) => ({ value: v.id, label: v.name, sub: `${v.captain} · ${v.homePort}` }))}
        selected={vessel.id}
        onClose={() => setPicker(null)}
        onSelect={(id) => {
          switchVessel(id);
          const v = vessels.find((x) => x.id === id);
          if (v) setCaptain(v.captain);
          setPicker(null);
        }}
      />
      <PickerModal
        visible={picker === 'zone'}
        title="选择作业海区"
        options={zoneOptions}
        selected={zoneId}
        onClose={() => setPicker(null)}
        onSelect={(id) => {
          setZoneId(id);
          setFormError(null);
          setPicker(null);
        }}
      />
      <PickerModal
        visible={picker === 'eta'}
        title="预计回港时间"
        options={ETA_CHOICES.map((c) => ({
          value: String(c.hours),
          label: c.label,
          sub: fmtFull(simNow + c.hours * 3600 * 1000),
        }))}
        selected={String(etaHours)}
        onClose={() => setPicker(null)}
        onSelect={(id) => {
          setEtaHours(Number(id));
          setPicker(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: Colors.text, flex: 1 },
  sectionTitle: { fontSize: 16.5, fontWeight: '900', color: Colors.text, marginBottom: 2 },
  muted: { fontSize: 13, color: Colors.textSub, lineHeight: 19 },
  centerMuted: { fontSize: 12.5, color: Colors.textMuted, textAlign: 'center' },
  warnText: { fontSize: 13, color: Colors.warning, fontWeight: '700' },
  pickerField: { gap: 6 },
  pickerLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  intervalHint: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.sm,
    padding: 10,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  errorText: { fontSize: 13, color: Colors.danger, fontWeight: '700', lineHeight: 18 },
  moratoriumBox: {
    backgroundColor: Colors.purpleSoft,
    borderRadius: Radius.lg,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.purple,
  },
  moratoriumTitle: { fontSize: 14.5, fontWeight: '900', color: Colors.purple },
});
