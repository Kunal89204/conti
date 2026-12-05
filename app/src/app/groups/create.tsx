import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorHaptic, tapHaptic } from '../../utils/haptics';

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
  const nameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const descriptionInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<'name' | 'unavailable'>();

  function submit() {
    if (!name.trim()) {
      errorHaptic();
      setFeedback('name');
      nameInput.current?.focus();
      return;
    }

    tapHaptic();
    setFeedback('unavailable');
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
          <View style={styles.content}>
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
                  maxLength={60}
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    setFeedback(undefined);
                  }}
                  onSubmitEditing={() => descriptionInput.current?.focus()}
                  returnKeyType="next"
                  placeholder="e.g. Weekend Crew"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, feedback === 'name' && styles.invalid]}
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
                  maxLength={240}
                  value={description}
                  onChangeText={(value) => {
                    setDescription(value);
                    setFeedback(undefined);
                  }}
                  placeholder="What is this group for?"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, styles.description]}
                />
              </View>

              {feedback && (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[
                  styles.muted,
                  feedback === 'name' && styles.error,
                ]}>
                  {feedback === 'name' ? 'Enter a group name.' : 'Group creation is currently unavailable.'}
                </Text>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={submit}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            >
              <Text style={styles.buttonLabel}>Create group</Text>
            </Pressable>
          </View>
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
  heading: { color: colors.text, fontSize: 40, fontWeight: '800', letterSpacing: -1.8 },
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
