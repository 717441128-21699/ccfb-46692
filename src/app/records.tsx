import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { Badge, Card } from '@/components/badge-card';
import { Colors, Radius } from '@/constants/theme';
import { router } from 'expo-router';
import type { Filing } from '@/domain/types';
import { useStore } from '@/store/use-store';
import { STATUS_TEXT, fmtMDHM } from '@/utils/format';

type Tab = 'filings' | 'checkins';

export default function RecordsScreen() {
  const insets = useSafeAreaInsets();
  const filings = useStore((s) => s.filings);
  const checkIns = useStore((s) => s.checkIns);
  const [tab, setTab] = useState<Tab>('filings');

  const sortedFilings = useMemo(
    () => [...filings].sort((a, b) => b.departAt - a.departAt),
    [filings],
  );
  const sortedCheckIns = useMemo(() => [...checkIns].sort((a, b) => b.at - a.at), [checkIns]);

  return (
    <View style={styles.page}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <AppButton title="返回" variant="ghost" onPress={() => router.back()} />
        <Text style={styles.title}>进出港与报平安记录</Text>
        <View style={{ width: 64 }} />
      </View>

      <View style={styles.tabs}>
        <TabBtn active={tab === 'filings'} label={`报备单 ${filings.length}`} onPress={() => setTab('filings')} />
        <TabBtn active={tab === 'checkins'} label={`报平安 ${checkIns.length}`} onPress={() => setTab('checkins')} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 20 }}>
        {tab === 'filings'
          ? sortedFilings.map((f: Filing) => (
              <Card key={f.id} style={styles.item}>
                <View style={styles.rowBetween}>
                  <Text style={styles.name}>{f.vesselName}</Text>
                  <Badge text={STATUS_TEXT[f.status]} tone={f.status} />
                </View>
                <Text style={styles.meta}>
                  {f.zoneName} · {f.captain} 等 {f.crewCount} 人
                </Text>
                <Text style={styles.meta}>出港 {fmtMDHM(f.departAt)} · 预计回港 {fmtMDHM(f.etaAt)}</Text>
                {f.returnedAt ? (
                  <Text style={[styles.meta, f.closeReason === 'crew_mismatch' && { color: Colors.danger, fontWeight: '800' }]}>
                    回港 {fmtMDHM(f.returnedAt)} · 核销 {f.returnedCrewCount} 人
                    {f.closeReason === 'crew_mismatch' ? '（人数不符 → 搜救）' : ''}
                  </Text>
                ) : null}
              </Card>
            ))
          : sortedCheckIns.map((c) => {
              const f = filings.find((x) => x.id === c.filingId);
              return (
                <Card key={c.id} style={styles.item}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{f?.vesselName ?? c.filingId}</Text>
                    <Text style={styles.time}>{fmtMDHM(c.at)}</Text>
                  </View>
                  <Text style={styles.meta}>
                    船位 {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                    {f ? ` · ${f.zoneName}` : ''}
                  </Text>
                </Card>
              );
            })}
      </ScrollView>
    </View>
  );
}

function TabBtn({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, active && styles.tabActive]}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 6 },
  title: { fontSize: 18, fontWeight: '900', color: Colors.text },
  tabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 4 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontSize: 13.5, fontWeight: '800', color: Colors.textSub },
  tabTextActive: { color: '#fff' },
  item: { gap: 5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '900', color: Colors.text, flex: 1 },
  time: { fontSize: 12.5, color: Colors.textMuted, fontWeight: '700' },
  meta: { fontSize: 12.5, color: Colors.textSub, fontWeight: '500' },
});
