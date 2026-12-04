import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  error,
  editable = true,
  hint,
}: {
  label: string;
  value: string;
  onChangeText?: (t: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  error?: string;
  editable?: boolean;
  hint?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          focused && styles.inputFocused,
          !editable && styles.inputDisabled,
          !!error && styles.inputError,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        editable={editable}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: Colors.text },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
    color: Colors.text,
  },
  inputFocused: { borderColor: Colors.primary },
  inputDisabled: { backgroundColor: Colors.surfaceAlt, color: Colors.textSub },
  inputError: { borderColor: Colors.danger },
  error: { fontSize: 12.5, color: Colors.danger, fontWeight: '600' },
  hint: { fontSize: 12.5, color: Colors.textMuted },
});
