import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import query, { getApiErrorMessage, type GroupSummary } from '@/lib/query/query';
import { errorHaptic, tapHaptic } from '@/utils/haptics';
import { tabColors as colors } from './TabPage';

const listKey = ['allGroups'];
type GroupList = Awaited<ReturnType<typeof query.allGroups>>;

export function ManageGroupModal({ group, onClose, onUpdated }: {
  group: GroupSummary;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const client = useQueryClient();
  const locked = useRef(false);
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const mutation = useMutation({
    retry: false,
    mutationFn: async (remove: boolean) => {
      if (remove) {
        await query.deleteGroup(group.id);
        return null;
      }
      const response = await query.updateGroup({ id: group.id, name: name.trim(), description: description.trim() || null });
      return response.group;
    },
    onSuccess: async (updated) => {
      await client.cancelQueries({ queryKey: listKey });
      client.setQueryData<GroupList>(listKey, (data) => data && ({
        ...data,
        Allgroups: updated
          ? data.Allgroups.map((item) => item.id === group.id ? { ...item, ...updated } : item)
          : data.Allgroups.filter((item) => item.id !== group.id),
      }));
      void client.invalidateQueries({ queryKey: listKey });
      if (updated) {
        onUpdated();
        onClose();
      } else {
        router.replace({ pathname: '/(tabs)/groups', params: { deleted: '1' } });
        onClose();
      }
    },
    onError: (cause, remove) => {
      errorHaptic();
      setError(getApiErrorMessage(cause, remove ? 'Could not delete the group. Try again.' : 'Could not save changes. Try again.'));
    },
    onSettled: () => { locked.current = false; },
  });

  function submit() {
    if (locked.current) return;
    if (!confirmDelete && (!name.trim() || Array.from(name.trim()).length > 100)) {
      errorHaptic();
      setError('Enter a group name between 1 and 100 characters.');
      return;
    }
    locked.current = true;
    setError('');
    tapHaptic();
    mutation.mutate(confirmDelete);
  }

  function cancel() {
    if (locked.current) return;
    if (confirmDelete) {
      setConfirmDelete(false);
      setError('');
    } else {
      onClose();
    }
  }

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={cancel}>
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
            <View style={styles.content}>
              <Text accessibilityRole="header" style={styles.heading}>{confirmDelete ? 'Delete group?' : 'Edit group'}</Text>
              {confirmDelete ? (
                <Text style={styles.label}>{group.name} will be removed from the group list for everyone.</Text>
              ) : (
                <>
                  <Text style={styles.label}>Group name</Text>
                  <TextInput accessibilityLabel="Group name" editable={!mutation.isPending} value={name}
                    onChangeText={(value) => { setName(value); setError(''); }} style={styles.input} />
                  <Text style={styles.label}>Description</Text>
                  <TextInput accessibilityLabel="Description" editable={!mutation.isPending} value={description} multiline
                    onChangeText={(value) => { setDescription(value); setError(''); }} style={[styles.input, styles.description]} />
                </>
              )}
              {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
              <Pressable accessibilityRole="button" accessibilityState={{ busy: mutation.isPending }}
                disabled={mutation.isPending} onPress={submit} style={[styles.primary, confirmDelete && styles.danger]}>
                {mutation.isPending && <ActivityIndicator color={colors.background} />}
                <Text style={styles.primaryLabel}>
                  {confirmDelete ? (mutation.isPending ? 'Deleting…' : 'Delete group') : (mutation.isPending ? 'Saving…' : 'Save changes')}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={cancel} style={styles.secondary}>
                <Text style={styles.label}>Cancel</Text>
              </Pressable>
              {!confirmDelete && (
                <Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={() => {
                  setError('');
                  setConfirmDelete(true);
                }} style={styles.secondary}>
                  <Text style={styles.error}>Delete group</Text>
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
  scroll: { alignItems: 'center' },
  content: { width: '100%', maxWidth: 560, padding: 24, gap: 14 },
  heading: { color: colors.text, fontSize: 32, fontWeight: '800', marginBottom: 10 },
  label: { color: colors.text, fontSize: 16 },
  input: { minHeight: 52, borderRadius: 15, padding: 14, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  description: { minHeight: 96, textAlignVertical: 'top' },
  primary: { minHeight: 52, borderRadius: 15, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  primaryLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
  danger: { backgroundColor: '#FFB18C' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  error: { color: '#FFB18C', fontSize: 15 },
});
