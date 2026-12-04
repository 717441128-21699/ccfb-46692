import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useStore } from '@/store/use-store';

export default function TabLayout() {
  const unread = useStore((s) => s.notices.filter((n) => !n.read).length);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '出海报备',
          tabBarIcon: ({ color, size }) => <Ionicons name="boat" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="checkin"
        options={{
          title: '报平安',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="location" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="return"
        options={{
          title: '回港核销',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="duty"
        options={{
          title: '值班页面',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="shield-checkmark" size={size} color={String(color)} />
          ),
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: Colors.danger, fontSize: 10 },
        }}
      />
    </Tabs>
  );
}
