import Motion, { FadeInDown } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorHaptic, tapHaptic } from '../../utils/haptics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import query, { getApiErrorMessage } from '@/lib/query/query';

const colors = {
  background: '#101714',
  surface: '#182520',
  border: '#52675C',
  text: '#F5F8F4',
  muted: '#B4C4BB',
  accent: '#C8FF91',
  error: '#FFB8AB',
};

export default function CreateGroup() {
  const queryClient = useQueryClient();
  const nameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const descriptionInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState(false);
  const submissionInProgress = useRef(false);
  const [shareMessage, setShareMessage] = useState('');
  const [sharing, setSharing] = useState(false);
  const { mutate, reset, isPending, isSuccess, data, error } = useMutation({
    mutationKey: ['createGroup'],
    mutationFn: query.createGroup,
    retry: false,
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['allGroups'] }); },
  });
  const isSubmitting = isPending || isSuccess;
  const feedback = nameError
    ? 'Enter a group name.'
    : error && getApiErrorMessage(error, 'Could not create the group. Check your connection and try again.');

  function submit() {
    if (submissionInProgress.current) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      errorHaptic();
      setNameError(true);
      nameInput.current?.focus();
      return;
    }

    submissionInProgress.current = true;
    setNameError(false);
    Keyboard.dismiss();
    tapHaptic();
    mutate({ name: trimmedName, description: description.trim() }, {
      onError: () => {
        submissionInProgress.current = false;
        errorHaptic();
      },
    });
  }
  async function shareCode() {
    if (!data?.inviteCode || sharing) return;
    setSharing(true);
    setShareMessage('');
    tapHaptic();
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(data.inviteCode);
        setShareMessage('Invite code copied.');
      } else {
        await Share.share({ message: 'Join ' + data.group.name + ' on Conti with invite code ' + data.inviteCode });
      }
    } catch {
      setShareMessage('Select the invite code above to copy it.');
    } finally {
      setSharing(false);
    }
  }

  if (data) {
    return (
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
        <Stack.Screen options={{ title: 'Group created', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text, headerShadowVisible: false }} />
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.content, styles.success]}>
            <View style={styles.mark} aria-hidden>
              <Ionicons name="checkmark" size={30} color={colors.background} />
            </View>
            <View style={styles.intro}>
              <Text accessibilityRole="header" style={styles.heading}>{data.group.name} is ready</Text>
              <Text style={styles.muted}>Share this code with the people you want to invite. It is shown here once.</Text>
            </View>
            <View style={styles.codeCard}>
              <Text style={styles.label}>Invite code</Text>
              <Text selectable style={styles.code}>{data.inviteCode}</Text>
            </View>
            {!!shareMessage && <Text accessibilityRole="alert" style={styles.muted}>{shareMessage}</Text>}
            <Pressable accessibilityRole="button" disabled={sharing} onPress={() => void shareCode()} style={styles.shareButton}>
              <Ionicons name={Platform.OS === 'web' ? 'copy-outline' : 'share-outline'} size={21} color={colors.background} aria-hidden />
              <Text style={styles.buttonLabel}>{Platform.OS === 'web' ? 'Copy invite code' : 'Share invite code'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.openButton} onPress={() => {
              tapHaptic();
              router.replace({ pathname: '/groups/[groupid]', params: { groupid: data.group.id } });
            }}>
              <Text style={styles.label}>Open group</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <Stack.Screen options={{
        title: 'Groups',
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }} />
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Motion.View entering={FadeInDown.duration(180)} style={styles.content}>
            <View style={styles.intro}>
              <View aria-hidden style={styles.mark}>
                <Text style={styles.markText}>+</Text>
              </View>
              <Text accessibilityRole="header" style={styles.heading}>Create a group</Text>
              <Text style={styles.muted}>Give your group a name so people can recognize it.</Text>
            </View>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Group name</Text>
                <TextInput
                  ref={nameInput}
                  accessibilityLabel="Group name"
                  autoCapitalize="words"
                  editable={!isSubmitting}
                  maxLength={60}
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    setNameError(false);
                    reset();
                  }}
                  onSubmitEditing={() => descriptionInput.current?.focus()}
                  returnKeyType="next"
                  placeholder="e.g. Weekend Crew"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, nameError && styles.invalid]}
                />
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Description</Text>
                  <Text style={styles.muted}>Optional</Text>
                </View>
                <TextInput
                  ref={descriptionInput}
                  accessibilityLabel="Group description, optional"
                  multiline
                  editable={!isSubmitting}
                  maxLength={240}
                  value={description}
                  onChangeText={(value) => {
                    setDescription(value);
                    setNameError(false);
                    reset();
                  }}
                  placeholder="What is this group for?"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, styles.description]}
                />
              </View>

              {feedback && (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.muted, styles.error]}>
                  {feedback}
                </Text>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting, busy: isPending }}
              disabled={isSubmitting}
              onPress={submit}
              style={({ pressed }) => [styles.button, (pressed || isSubmitting) && styles.pressed]}
            >
              {isPending && <ActivityIndicator color={colors.background} />}
              <Text style={styles.buttonLabel}>{isSubmitting ? 'Creating group…' : 'Create group'}</Text>
            </Pressable>
          </Motion.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: { flexGrow: 1, width: '100%', maxWidth: 480, padding: 28, gap: 28 },
  intro: { gap: 10 },
  success: { justifyContent: 'center', gap: 18 },
  codeCard: { gap: 10, padding: 20, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  code: { color: colors.accent, fontSize: 25, fontWeight: '800', letterSpacing: 2, fontVariant: ['tabular-nums'] },
  shareButton: { minHeight: 54, flexDirection: 'row', padding: 12, gap: 8, justifyContent: 'center', alignItems: 'center', borderRadius: 16, backgroundColor: colors.accent },
  openButton: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  mark: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    marginBottom: 10,
  },
  markText: { color: colors.background, fontSize: 32, fontWeight: '700' },
  heading: { color: colors.text, fontSize: 40, fontWeight: '400', letterSpacing: -1.8 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  form: { gap: 18 },
  field: { gap: 8 },
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700' },
  input: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  description: { minHeight: 112, textAlignVertical: 'top' },
  invalid: { borderColor: colors.error },
  error: { color: colors.error },
  button: {
    marginTop: 'auto',
    flexDirection: 'row',
    gap: 10,
    minHeight: 56,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.accent,
  },
  buttonLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.72 },
});
