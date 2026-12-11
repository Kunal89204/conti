import Motion, { FadeInDown } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tabColors as colors } from '@/components/TabPage';
import { errorHaptic, tapHaptic } from '@/utils/haptics';

import query, { getApiErrorMessage } from '@/lib/query/query';

export default function JoinGroup() {
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState('');
  const submitting = useRef(false);
  const queryClient = useQueryClient();
  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: query.joinGroup,
    retry: false,
    onSuccess: ({ group, alreadyMember }) => {
      void queryClient.invalidateQueries({ queryKey: ['allGroups'] });
      router.replace({
        pathname: '/groups/[groupid]',
        params: { groupid: group.id, joined: alreadyMember ? 'existing' : '1' },
      });
    },
    onError: (error) => {
      submitting.current = false;
      errorHaptic();
      setFeedback(getApiErrorMessage(error, 'Could not join the group. Check your connection and try again.'));
    },
  });
  const disabled = isPending || isSuccess;

  function submit() {
    if (submitting.current) return;
    if (!/^[A-F0-9]{10}$/.test(code)) {
      errorHaptic();
      setFeedback('Enter a 10-character invite code.');
      return;
    }

    submitting.current = true;
    setFeedback('');
    Keyboard.dismiss();
    tapHaptic();
    mutate(code);
  }
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <Stack.Screen options={{ title: 'Groups', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text, headerShadowVisible: false }} />
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Motion.View entering={FadeInDown.duration(180)} style={styles.content}>
            <View style={styles.hero}>
              <View style={styles.icon} aria-hidden>
                <Ionicons name="ticket-outline" size={30} color={colors.accent} />
              </View>
              <Text accessibilityRole="header" style={styles.heading}>Join a group</Text>
              <Text style={styles.body}>Enter the invite code shared by your group admin.</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Invite code</Text>
              <TextInput
                accessibilityLabel="Invite code"
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!disabled}
                maxLength={24}
                onChangeText={(value) => {
                  setCode(value.toUpperCase().replace(/[\s-]/g, '').slice(0, 10));
                  setFeedback('');
                }}
                onSubmitEditing={submit}
                placeholder="XXXXXXXXXX"
                placeholderTextColor={colors.muted}
                returnKeyType="go"
                style={[styles.input, !!feedback && styles.invalid]}
                value={code}
              />
              {!!feedback && (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.body, styles.error]}>
                  {feedback}
                </Text>
              )}
              <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: isPending }} disabled={disabled}
                onPress={submit} style={({ pressed }) => [styles.button, (pressed || disabled) && styles.pressed]}>
                {isPending && <ActivityIndicator color={colors.background} />}
                <Text style={styles.buttonLabel}>{disabled ? 'Joining group…' : 'Join group'}</Text>
                {!disabled && <Ionicons name="arrow-forward" size={20} color={colors.background} aria-hidden />}
              </Pressable>            </View>
          </Motion.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 480, padding: 24, gap: 18 },
  hero: { padding: 23, gap: 9, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: '#20362A' },
  icon: { width: 54, height: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, marginBottom: 9 },
  heading: { color: colors.text, fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  form: { gap: 12 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700' },
  input: { minHeight: 60, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 20, fontWeight: '700', letterSpacing: 2 },
  invalid: { borderColor: '#FFB18C' },
  error: { color: '#FFB18C' },
  button: { minHeight: 54, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.accent, borderRadius: 16, padding: 12 },
  buttonLabel: { color: colors.background, fontWeight: '800', fontSize: 16 },
  pressed: { opacity: 0.76 },
});
