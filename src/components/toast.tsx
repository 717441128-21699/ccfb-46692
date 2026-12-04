// 轻量 Toast：命令式调用，App 根部挂一个 Host
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

type ToastTone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

let pushExternal: ((text: string, tone: ToastTone) => void) | null = null;

export const toast = {
  show(text: string, tone: ToastTone = 'info') {
    pushExternal?.(text, tone);
  },
  success(text: string) {
    pushExternal?.(text, 'success');
  },
  error(text: string) {
    pushExternal?.(text, 'error');
  },
};

const toneColor: Record<ToastTone, string> = {
  success: Colors.success,
  error: Colors.danger,
  info: Colors.primaryDark,
};

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    let seq = 0;
    pushExternal = (text, tone) => {
      const id = ++seq;
      setItems((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 3200);
    };
    return () => {
      pushExternal = null;
    };
  }, []);

  return (
    <View pointerEvents="none" style={styles.host}>
      {items.map((it) => (
        <View key={it.id} style={[styles.toast, { borderLeftColor: toneColor[it.tone] }]}>
          <Text style={styles.text}>{it.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 16,
    gap: 8,
    zIndex: 999,
    alignItems: 'center',
  },
  toast: {
    backgroundColor: 'rgba(15,36,55,0.94)',
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '100%',
  },
  text: { color: '#fff', fontSize: 14, fontWeight: '600', lineHeight: 19 },
});
