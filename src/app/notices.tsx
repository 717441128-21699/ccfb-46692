import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { Card } from '@/components/badge-card';
import { Colors, Radius } from '@/constants/theme';
import type { Notice, NoticeKind } from '@/domain/types';
import { stationApi, useStore } from '@/store/use-store';
import { CHANNEL_TEXT, fmtMDHM } from '@/utils/format';

const KIND_ICON: Record<NoticeKind, keyof typeof Ionicons.glyphMap> = {
  filing_created: 'boat',
  check_in_ok: 'checkmark-circle',
  check_in_overdue_remind: 'notifications',
  check_in_family_station: 'call',
  check_in_sar_standby: 'alert-circle',
  eta_overdue: 'time',
  filing_closed: 'home',
  sar_activated: 'warning',
  typhoon: 'thunderstorm',
};

const KIND_COLOR: Record<NoticeKind, string> = {
  filing_created: Colors.primary,
  check_in_ok: Colors.success,
  check_in_overdue_remind: Colors.warning,
  check_in_family_station: '#b3541e',
  check_in_sar_standby: Colors.danger,
  eta_overdue: Colors.warning,
  filing_closed: Colors.textSub,
  sar_activated: Colors.danger,
  typhoon: Colors.danger,
};

export default function NoticesScreen() {
  const insets = useSafeAreaInsets();
  const notices = useStore((s) => s.notices);
  const markAllRead = useStore((s) => s.markAllNoticesRead);
  const clearAll = useStore((s) => s.clearNotices);

  return (
    <View style={styles.page}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <AppButton title="返回" variant="ghost" onPress={() => router.back()} />
        <Text style={styles.title}>通知中心</Text>
        <View style={styles.headerActions}>
          <AppButton title="全部已读" variant="ghost" onPress={markAllRead} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 20 }}>
        {notices.length === 0 ? (
          <Card>
            <Text style={styles.empty}>暂无通知</Text>
          </Card>
        ) : (
          notices.map((n: Notice) => {
            const color = KIND_COLOR[n.kind];
            return (
              <Card key={n.id} style={n.read ? styles.item : [styles.item, styles.itemUnread]}>
                <View style={styles.itemHead}>
                  <View style={[styles.iconBox, { backgroundColor: `${color}1a` }]}>
                    <Ionicons name={KIND_ICON[n.kind]} size={18} color={color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{n.title}</Text>
                    <Text style={styles.itemTime}>{fmtMDHM(n.at)}</Text>
                  </View>
                  {!n.read ? <View style={styles.unreadDot} /> : null}
                </View>
                <Text style={styles.itemBody}>{n.body}</Text>
                <View style={styles.channelRow}>
                  {n.channels.map((c) => (
                    <View key={c} style={styles.channelChip}>
                      <Text style={styles.channelText}>{CHANNEL_TEXT[c]}</Text>
                    </View>
                  ))}
                  <Text style={styles.queueText}>{stationApi.channelsFor(n.kind)}</Text>
                </View>
              </Card>
            );
          })
        )}
        {notices.length > 0 ? (
          <AppButton title="清空通知" variant="ghost" onPress={clearAll} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 6 },
  title: { fontSize: 19, fontWeight: '900', color: Colors.text },
  headerActions: { flexDirection: 'row' },
  empty: { textAlign: 'center', color: Colors.textMuted, paddingVertical: 16, fontWeight: '600' },
  item: { gap: 8 },
  itemUnread: { borderColor: Colors.primary, borderWidth: 1.5 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: 14.5, fontWeight: '800', color: Colors.text },
  itemTime: { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.danger },
  itemBody: { fontSize: 13.5, color: Colors.textSub, lineHeight: 20 },
  channelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  channelChip: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  channelText: { fontSize: 11.5, fontWeight: '800', color: Colors.textSub },
  queueText: { fontSize: 11.5, color: Colors.textMuted, fontWeight: '600' },
});
