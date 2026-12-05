import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tabColors as colors } from './TabPage';
import { errorHaptic, tapHaptic } from '@/utils/haptics';

import type { ExpenseInput, GroupExpense, GroupMember } from '@/lib/query/query';

type AddExpenseModalProps = {
  expense?: GroupExpense;
  onDelete?: () => void;
  readOnly?: boolean;
  visible: boolean;
  onClose: () => void;
  members: GroupMember[];
  viewerId: number;
  pending: boolean;
  serverError?: string;
  onClearError: () => void;
  onSave: (expense: ExpenseInput) => void;
};

export function AddExpenseModal({ visible, members, viewerId, pending, expense, onDelete, readOnly = false, serverError, onClearError, onClose, onSave }: AddExpenseModalProps) {
  const [name, setName] = useState(expense?.title ?? '');
  const [amount, setAmount] = useState(expense ? String(expense.amount / 100) : '');
  const [description, setDescription] = useState(expense?.description ?? '');
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? viewerId);
  const [splitType, setSplitType] = useState<ExpenseInput['splitType']>(expense?.splitType ?? 'equal');
  const [shares, setShares] = useState<Record<number, string>>(() => Object.fromEntries(expense?.splits.map((split) => [split.userId, String(split.amount / 100)]) ?? []));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function clearError() {
    setError('');
    if (serverError) onClearError();
  }

  function close() {
    if (pending) return;
    Keyboard.dismiss();
    onClose();
  }

  function submit() {
    if (pending) return;
    const title = name.trim();
    const parseAmount = (text: string) => {
      const value = text.trim().replace(',', '.');
      return /^\d+(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
    };
    const total = parseAmount(amount);
    if (!title || !Number.isInteger(total) || total <= 0 || total > 2147483647) {
      errorHaptic();
      setError('Enter an expense name and a valid positive amount.');
      return;
    }

    const splits = splitType === 'exact' ? members.flatMap((member) => {
      const value = shares[member.id]?.trim();
      return value ? [{ userId: member.id, amount: parseAmount(value) }] : [];
    }) : undefined;
    if (splits && (splits.some((split) => !Number.isInteger(split.amount)) ||
      splits.reduce((sum, split) => sum + split.amount, 0) !== total)) {
      errorHaptic();
      setError('Exact shares must add up to the expense amount.');
      return;
    }

    tapHaptic();
    Keyboard.dismiss();
    onSave({ title, description: description.trim() || undefined, amount: total, paidBy, splitType, splits });
  }
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>{readOnly ? 'Expense details' : expense ? 'Edit expense' : 'Add expense'}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" disabled={pending} onPress={close} style={styles.close}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Expense name</Text>
                <TextInput accessibilityLabel="Expense name" placeholder="e.g. Dinner" placeholderTextColor={colors.muted}
                  editable={!pending && !readOnly} style={styles.input} value={name} maxLength={150}
                  onChangeText={(value) => { setName(value); clearError(); }} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Amount (INR)</Text>
                <TextInput accessibilityLabel="Amount in rupees" placeholder="0.00" placeholderTextColor={colors.muted}
                  editable={!pending && !readOnly} style={styles.input} value={amount} maxLength={11} keyboardType="decimal-pad"
                  onChangeText={(value) => { setAmount(value); clearError(); }} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Description (optional)</Text>
                <TextInput accessibilityLabel="Description" editable={!pending && !readOnly} style={styles.input} value={description}
                  maxLength={1000} onChangeText={(value) => { setDescription(value); clearError(); }} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Paid by</Text>
                <View style={styles.choices}>
                  {members.map((member) => (
                    <Pressable key={member.id} accessibilityRole="button" accessibilityState={{ selected: paidBy === member.id }}
                      disabled={pending || readOnly} style={[styles.choice, paidBy === member.id && styles.selected]} onPress={() => {
                        setPaidBy(member.id);
                        clearError();
                      }}>
                      <Text style={styles.label}>{member.id === viewerId ? 'You' : member.name}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Split type</Text>
                <View style={styles.choices}>
                  {(['equal', 'exact'] as const).map((type) => (
                    <Pressable key={type} accessibilityRole="button" accessibilityState={{ selected: splitType === type }}
                      disabled={pending || readOnly} style={[styles.choice, splitType === type && styles.selected]} onPress={() => {
                        setSplitType(type);
                        clearError();
                      }}>
                      <Text style={styles.label}>{type === 'equal' ? 'Equal' : 'Exact'}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              {(splitType === 'exact' || !!expense) && members.map((member) => (
                <View key={member.id} style={styles.field}>
                  <Text style={styles.label}>{member.id === viewerId ? 'Your share' : member.name + ' share'}</Text>
                  <TextInput accessibilityLabel={member.name + ' share in rupees'} editable={!pending && !readOnly && splitType === 'exact'}
                    placeholder="0.00" placeholderTextColor={colors.muted} style={styles.input} keyboardType="decimal-pad"
                    maxLength={11} value={shares[member.id] ?? ''} onChangeText={(value) => {
                      setShares((current) => ({ ...current, [member.id]: value }));
                      clearError();
                    }} />
                </View>
              ))}
              {!!(error || serverError) && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error || serverError}</Text>}
              {!readOnly && !confirmDelete && <Pressable accessibilityRole="button" accessibilityState={{ disabled: pending, busy: pending }} disabled={pending}
                onPress={submit} style={({ pressed }) => [styles.save, (pressed || pending) && styles.pressed]}>
                {pending && <ActivityIndicator color={colors.background} />}
                <Text style={styles.saveLabel}>{pending ? 'Saving expense…' : 'Save expense'}</Text>
              </Pressable>}
              {onDelete && !readOnly && (
                <Pressable accessibilityRole="button" disabled={pending} style={styles.choice} onPress={() => {
                  clearError();
                  if (confirmDelete) onDelete();
                  else setConfirmDelete(true);
                }}>
                  <Text style={styles.error}>{confirmDelete ? (pending ? 'Deleting…' : 'Confirm delete expense') : 'Delete expense'}</Text>
                </Pressable>
              )}
              {confirmDelete && (
                <Pressable accessibilityRole="button" disabled={pending} style={styles.choice} onPress={() => { setConfirmDelete(false); clearError(); }}>
                  <Text style={styles.label}>Keep expense</Text>
                </Pressable>
              )}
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
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { borderColor: colors.accent },
  error: { color: '#FFB18C' },
  save: { marginTop: 'auto', flexDirection: 'row', gap: 8, minHeight: 54, padding: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  saveLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.76 },
});
