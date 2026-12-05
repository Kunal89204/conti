import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tabColors as colors } from './TabPage';
import { errorHaptic, tapHaptic } from '@/utils/haptics';

type AddExpenseModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (expense: { name: string; amountInPaise: number }) => void;
};

export function AddExpenseModal({ visible, onClose, onSave }: AddExpenseModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  function close() {
    Keyboard.dismiss();
    setName('');
    setAmount('');
    setError('');
    onClose();
  }

  function submit() {
    const trimmedName = name.trim();
    const value = amount.trim().replace(',', '.');
    const amountInPaise = Math.round(Number(value) * 100);
    if (!trimmedName || !/^\d+(?:\.\d{1,2})?$/.test(value) || amountInPaise <= 0) {
      errorHaptic();
      setError('Enter an expense name and an amount greater than zero.');
      return;
    }

    tapHaptic();
    onSave({ name: trimmedName, amountInPaise });
    close();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>Add expense</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Expense name</Text>
                <TextInput accessibilityLabel="Expense name" placeholder="e.g. Dinner" placeholderTextColor={colors.muted}
                  style={styles.input} value={name} maxLength={80}
                  onChangeText={(value) => { setName(value); setError(''); }} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Amount (INR)</Text>
                <TextInput accessibilityLabel="Amount in rupees" placeholder="0.00" placeholderTextColor={colors.muted}
                  style={styles.input} value={amount} maxLength={10} keyboardType="decimal-pad"
                  onChangeText={(value) => { setAmount(value); setError(''); }} />
              </View>
              {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
              <Pressable accessibilityRole="button" onPress={submit} style={({ pressed }) => [styles.save, pressed && styles.pressed]}>
                <Text style={styles.saveLabel}>Save expense</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: { width: '100%', maxWidth: 560, flexGrow: 1, padding: 24, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  title: { flex: 1, fontSize: 34, fontWeight: '800', letterSpacing: -1, color: colors.text },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  field: { gap: 8 },
  label: { color: colors.text, fontWeight: '700', fontSize: 15 },
  input: { minHeight: 54, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, paddingHorizontal: 15, paddingVertical: 12, fontSize: 17 },
  error: { color: '#FFB18C' },
  save: { marginTop: 'auto', minHeight: 54, padding: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  saveLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.76 },
});
