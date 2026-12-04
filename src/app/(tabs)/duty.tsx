import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, Card } from '@/components/badge-card';
import { ClockBar } from '@/components/clock-bar';
import { DevPanel } from '@/components/dev-panel';
import { FilingCard } from '@/components/filing-card';
import { ScreenHeader } from '@/components/screen-header';
import { SeaChart } from '@/components/sea-chart';
import { Colors, Radius } from '@/constants/theme';
import { dutyStats, mockPosition, sortDutyFilings } from '@/domain/engine';
import { useStore } from '@/store/use-store';
import { durationLabel } from '@/utils/format';

type Filter = 'all' | 'at_sea' | 'overdue' | 'sar' | 'returned';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'at_sea', label: '在海' },
  { key: 'overdue', label: '超时/台风' },
  { key: 'sar', label: '搜救' },
  { key: 'returned', label: '已回港' },
];

export default function DutyScreen() {
  const insets = useSafeAreaInsets();
  const zones = useStore((s) => s.zones);
  const checkIns = useStore((s) => s.checkIns);
  const allFilings = useStore((s) => s.filings);
  const typhoonActive = useStore((s) => s.config.typhoon.active);
  const typhoonTitle = useStore((s) => s.config.typhoon.title);
  const simNow = useStore((s) => s.simNow());
  const [filter, setFilter] = useState<Filter>('all');
  const [devOpen, setDevOpen] = useState(false);

  // 排序结果 useMemo 缓存，避免 selector 每次返回新数组触发无限重渲染
  const filings = useMemo(
    () => sortDutyFilings(allFilings, simNow, typhoonActive),
    [allFilings, simNow, typhoonActive],
  );
  const stats = useMemo(() => dutyStats(filings, simNow, typhoonActive), [filings, simNow, typhoonActive]);

  const boats = useMemo(
    () =>
      filings
        .filter((f) => f.status === 'at_sea')
        .map((filing) => {
          const zone = zones.find((z) => z.id === filing.zoneId) ?? zones[0];
          const last = checkIns
            .filter((c) => c.filingId === filing.id)
            .sort((a, b) => b.at - a.at)[0];
          const pos = last
            ? { lat: last.lat, lng: last.lng }
            : mockPosition(zone, Math.floor(filing.departAt / 60000));
          return { filing, ...pos };
        }),
    [filings, checkIns, zones],
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return filings;
    if (filter === 'at_sea') return filings.filter((f) => f.status === 'at_sea');
    if (filter === 'sar') return filings.filter((f) => f.status === 'search_rescue');
    if (filter === 'returned') return filings.filter((f) => f.status === 'returned');
    return filings.filter(
      (f) =>
        f.status === 'search_rescue' ||
        (f.status === 'at_sea' && (f.escalation !== 'normal' || simNow > f.etaAt)) ||
        (typhoonActive && f.status === 'at_sea'),
    );
  }, [filter, filings, simNow, typhoonActive]);

  return (
    <View style={styles.page}>
      <ScreenHeader title="站里值班页面" subtitle="辖区渔船动态一屏总览" />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 90, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <ClockBar />

        {typhoonActive ? (
          <View style={styles.typhoonBanner}>
            <Ionicons name="warning" size={20} color={Colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={styles.typhoonTitle}>{typhoonTitle || '台风预警'}</Text>
              <Text style={styles.typhoonSub}>在海 {stats.atSea} 艘已全部标红，请逐船电话确认避风安排</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.statsGrid}>
          <StatBox label="在海船舶" value={stats.atSea} tone={Colors.primary} />
          <StatBox label="超预计回港" value={stats.etaOverdue} tone={stats.etaOverdue ? Colors.warning : Colors.textSub} />
          <StatBox label="报平安超时" value={stats.checkInOverdue} tone={stats.checkInOverdue ? Colors.warning : Colors.textSub} />
          <StatBox label="搜救待命" value={stats.sar} tone={stats.sar ? Colors.danger : Colors.textSub} />
        </View>

        <Card style={{ padding: 10 }}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>辖区海图（模拟）</Text>
            <Pressable style={styles.linkBtn} onPress={() => router.push('/records')}>
              <Text style={styles.linkText}>进出港记录</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
            </Pressable>
          </View>
          <SeaChart zones={zones} boats={boats} typhoonActive={typhoonActive} />
        </Card>

        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>{f.label}</Text>
            </Pressable>
          ))}
        </View>

        {filtered.length === 0 ? (
          <Card>
            <Text style={styles.empty}>当前筛选下没有船舶</Text>
          </Card>
        ) : (
          filtered.map((f) => {
            const count = checkIns.filter((c) => c.filingId === f.id).length;
            const etaOver = f.status === 'at_sea' && simNow > f.etaAt;
            return (
              <View key={f.id} style={{ gap: 6 }}>
                {etaOver ? (
                  <Badge text={`超预计回港 ${durationLabel(simNow - f.etaAt)}，按超时长短置顶`} tone="sar_standby" />
                ) : null}
                <FilingCard filing={f} now={simNow} typhoonActive={typhoonActive} checkInCount={count} />
              </View>
            );
          })
        )}

        <Pressable style={styles.devEntry} onPress={() => setDevOpen(true)}>
          <Ionicons name="construct-outline" size={17} color={Colors.primary} />
          <Text style={styles.devEntryText}>开发模拟控制台（时钟 / 休渔期 / 台风 / 重置数据）</Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
        </Pressable>
      </ScrollView>

      <DevPanel visible={devOpen} onClose={() => setDevOpen(false)} />
    </View>
  );
}

function StatBox({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color: tone }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  typhoonBanner: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    borderRadius: Radius.lg,
    padding: 13,
  },
  typhoonTitle: { fontSize: 14.5, fontWeight: '900', color: Colors.danger },
  typhoonSub: { fontSize: 12.5, color: Colors.danger, fontWeight: '600', marginTop: 2 },
  statsGrid: { flexDirection: 'row', gap: 9 },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  statValue: { fontSize: 23, fontWeight: '900' },
  statLabel: { fontSize: 11.5, color: Colors.textSub, fontWeight: '700' },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 8 },
  chartTitle: { fontSize: 15, fontWeight: '900', color: Colors.text },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  linkText: { fontSize: 13, fontWeight: '800', color: Colors.primary },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontWeight: '700', color: Colors.textSub },
  filterTextActive: { color: '#fff' },
  empty: { textAlign: 'center', color: Colors.textMuted, paddingVertical: 14, fontWeight: '600' },
  devEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    padding: 14,
  },
  devEntryText: { flex: 1, fontSize: 13, fontWeight: '700', color: Colors.primary },
});
