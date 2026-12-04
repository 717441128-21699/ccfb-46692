import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/theme';
import { AppButton } from './app-button';

export interface PickerOption {
  value: string;
  label: string;
  sub?: string;
  danger?: boolean;
  disabled?: boolean;
}

/** 跨平台选择弹层（不依赖原生 Picker，浏览器/真机一致） */
export function PickerModal({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selected?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.mask} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {options.map((opt) => {
              const active = opt.value === selected;
              return (
                <Pressable
                  key={opt.value}
                  disabled={opt.disabled}
                  onPress={() => onSelect(opt.value)}
                  style={[
                    styles.option,
                    active && styles.optionActive,
                    opt.disabled && styles.optionDisabled,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.optionLabel,
                        active && { color: Colors.primary, fontWeight: '800' },
                        opt.danger && { color: Colors.danger },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {opt.sub ? <Text style={styles.optionSub}>{opt.sub}</Text> : null}
                  </View>
                  {active ? <Text style={styles.tick}>✓</Text> : null}
                </Pressable>
              );
            })}
          </ScrollView>
          <AppButton title="关闭" variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: { flex: 1, backgroundColor: 'rgba(10,30,48,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: 16,
    gap: 12,
    maxHeight: '78%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.border,
    marginBottom: 4,
  },
  title: { fontSize: 17, fontWeight: '800', color: Colors.text },
  list: { flexGrow: 0 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 13,
    marginBottom: 8,
  },
  optionActive: { borderColor: Colors.primary, borderWidth: 2, backgroundColor: Colors.primarySoft },
  optionDisabled: { opacity: 0.4 },
  optionLabel: { fontSize: 15.5, fontWeight: '600', color: Colors.text },
  optionSub: { fontSize: 12.5, color: Colors.textMuted, marginTop: 2 },
  tick: { color: Colors.primary, fontSize: 18, fontWeight: '900', marginLeft: 8 },
});
