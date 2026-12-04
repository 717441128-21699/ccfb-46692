import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card } from '@/components/badge-card';
import { Colors } from '@/constants/theme';
import type { Filing } from '@/domain/types';
import { ESCALATION_TEXT, STATUS_TEXT, etaCountdown, fmtFull, relTime } from '@/utils/format';

export function FilingCard({
  filing,
  now,
  typhoonActive,
  checkInCount,
  children,
}: {
  filing: Filing;
  now: number;
  typhoonActive?: boolean;
  checkInCount?: number;
  children?: React.ReactNode;
}) {
  const checkInOverdue = filing.status === 'at_sea' && now > filing.nextCheckInAt;
  const etaOverdue = filing.status === 'at_sea' && now > filing.etaAt;
  const red = typhoonActive && filing.status === 'at_sea';

  return (
    <Card danger={red || filing.status === 'search_rescue'} style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.vesselName} numberOfLines={1}>
          {filing.vesselName}
        </Text>
        <View style={styles.badges}>
          {red ? <Badge text="台风在海" tone="typhoon" /> : null}
          {filing.status === 'at_sea' ? (
            <Badge text={ESCALATION_TEXT[filing.escalation]} tone={filing.escalation} />
          ) : (
            <Badge text={STATUS_TEXT[filing.status]} tone={filing.status} />
          )}
        </View>
      </View>

      <View style={styles.metaGrid}>
        <Meta label="船长" value={filing.captain} />
        <Meta label="人数" value={`${filing.crewCount} 人`} />
        <Meta label="海区" value={filing.zoneName} />
        <Meta label="报平安" value={`每 ${filing.checkInIntervalMin / 60} 小时`} />
      </View>

      <View style={styles.timeRow}>
        <Text style={styles.metaText}>出港 {fmtFull(filing.departAt)}</Text>
        <Text style={[styles.metaText, etaOverdue && styles.dangerText]}>
          预计回港 {fmtFull(filing.etaAt)}
        </Text>
      </View>

      {filing.status === 'at_sea' ? (
        <View style={[styles.progressBox, checkInOverdue ? styles.progressDanger : styles.progressOk]}>
          <Text style={[styles.progressText, checkInOverdue && styles.dangerText]}>
            下次报平安：{fmtFull(filing.nextCheckInAt)}（{relTime(filing.nextCheckInAt, now)}）
          </Text>
          <Text style={[styles.progressSub, etaOverdue && styles.dangerText]}>{etaCountdown(filing, now)}</Text>
        </View>
      ) : null}

      {filing.status === 'returned' ? (
        <Text style={styles.metaText}>
          回港 {filing.returnedAt ? fmtFull(filing.returnedAt) : '—'} · 核销 {filing.returnedCrewCount} 人
        </Text>
      ) : null}
      {filing.status === 'search_rescue' ? (
        <Text style={styles.dangerText}>
          {filing.closeReason === 'crew_mismatch'
            ? `回港人数不符：报备 ${filing.crewCount} 人 / 回港 ${filing.returnedCrewCount} 人`
            : '搜救进行中，请值班员联系应急力量'}
        </Text>
      ) : null}
      {typeof checkInCount === 'number' ? (
        <Text style={styles.metaText}>累计报平安 {checkInCount} 次</Text>
      ) : null}
      {children}
    </Card>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 9 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  vesselName: { fontSize: 17, fontWeight: '900', color: Colors.text, flex: 1 },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  metaItem: { width: '50%', gap: 2, paddingVertical: 2 },
  metaLabel: { fontSize: 11.5, color: Colors.textMuted, fontWeight: '700' },
  metaValue: { fontSize: 13.5, color: Colors.text, fontWeight: '600' },
  metaText: { fontSize: 12.5, color: Colors.textSub, fontWeight: '500' },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  progressBox: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, gap: 2 },
  progressOk: { backgroundColor: Colors.primarySoft },
  progressDanger: { backgroundColor: Colors.dangerSoft },
  progressText: { fontSize: 13.5, fontWeight: '800', color: Colors.primaryDark },
  progressSub: { fontSize: 12.5, color: Colors.textSub, fontWeight: '600' },
  dangerText: { color: Colors.danger, fontWeight: '800' },
});
