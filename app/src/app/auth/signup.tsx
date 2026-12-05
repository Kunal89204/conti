import query, { getApiErrorMessage } from '@/lib/query/query';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorHaptic, tapHaptic } from '../../utils/haptics';

const fields = [
  { key: 'firstName', label: 'First name', placeholder: 'First name', autoComplete: 'given-name' },
  { key: 'lastName', label: 'Last name', placeholder: 'Last name', autoComplete: 'family-name' },
  { key: 'email', label: 'Email address', placeholder: 'you@example.com', autoComplete: 'email' },
  { key: 'password', label: 'Password', placeholder: 'Create a password', autoComplete: 'new-password' },
] as const satisfies readonly ({ key: string; label: string } & TextInputProps)[];

const colors = {
  background: '#101714',
  surface: '#182520',
  border: '#52675C',
  text: '#F5F8F4',
  muted: '#B4C4BB',
  accent: '#C8FF91',
  error: '#FFB8AB',
};

export default function SignUp() {
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean; invalid?: (typeof fields)[number]['key'] }>();

  const registerMutation = useMutation({
    mutationFn: query.register,
    onSuccess: () => {
      setFeedback({ message: 'Account created. You can now log in.' });
      setValues((previous) => ({ ...previous, password: '' }));
    },
    onError: (error) => {
      setFeedback({ message: getApiErrorMessage(error, 'Could not create your account. Please try again.'), error: true });
    },
  });

  function submit() {
    if (registerMutation.isPending) return;

    const { firstName, lastName, email, password } = values;
    const invalid = [
      !firstName.trim() && 'Enter your first name.',
      !lastName.trim() && 'Enter your last name.',
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && 'Enter a valid email address.',
      password.length < 8 && 'Use at least 8 characters for your password.',
    ];
    const index = invalid.findIndex(Boolean);
    const message = invalid[index];

    if (message) {
      errorHaptic();
      setFeedback({ message, error: true, invalid: fields[index].key });
      inputs.current[index]?.focus();
      return;
    }

    tapHaptic();
    setFeedback(undefined);
    registerMutation.mutate({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), password });
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.intro}>
              <Text style={styles.wordmark}>conti.</Text>
              <Text accessibilityRole="header" style={styles.heading}>Create your account</Text>
            </View>

            {fields.map(({ key, label, placeholder, autoComplete }, index) => {
              const isPassword = key === 'password';
              const isEmail = key === 'email';
              return (
                <View key={key} style={styles.field}>
                  <Text style={styles.label}>{label}</Text>
                  <View style={[styles.inputFrame, feedback?.invalid === key && styles.invalid]}>
                    <TextInput
                      ref={(input) => { inputs.current[index] = input; }}
                      accessibilityLabel={label}
                      accessibilityHint={isPassword ? 'Use at least 8 characters.' : undefined}
                      autoCapitalize={isEmail || isPassword ? 'none' : 'words'}
                      autoComplete={autoComplete}
                      autoCorrect={false}
                      keyboardType={isEmail ? 'email-address' : 'default'}
                      onChangeText={(value) => {
                        setValues((previous) => ({ ...previous, [key]: value }));
                        setFeedback(undefined);
                      }}
                      onSubmitEditing={isPassword ? submit : () => inputs.current[index + 1]?.focus()}
                      placeholder={placeholder}
                      placeholderTextColor={colors.muted}
                      returnKeyType={isPassword ? 'go' : 'next'}
                      secureTextEntry={isPassword && !showPassword}
                      style={styles.input}
                      value={values[key]}
                    />
                    {isPassword && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        onPress={() => {
                          tapHaptic();
                          setShowPassword((visible) => !visible);
                        }}
                        style={styles.visibility}
                      >
                        <Text style={styles.link}>{showPassword ? 'Hide' : 'Show'}</Text>
                      </Pressable>
                    )}
                  </View>
                  {isPassword && <Text style={styles.muted}>At least 8 characters</Text>}
                </View>
              );
            })}

            {feedback && (
              <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.muted, feedback.error && styles.error]}>
                {feedback.message}
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: registerMutation.isPending, disabled: registerMutation.isPending }}
              disabled={registerMutation.isPending}
              onPress={submit}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            >
              <Text style={styles.buttonLabel}>{registerMutation.isPending ? 'Creating account…' : 'Create account'}</Text>
            </Pressable>

            <View style={styles.divider} aria-hidden>
              <View style={styles.line} />
              <Text style={styles.muted}>or</Text>
              <View style={styles.line} />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tapHaptic();
                setFeedback({ message: 'Google sign-in is currently unavailable.' });
              }}
              style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.label}>Continue with Google</Text>
            </Pressable>

            <View style={styles.footer}>
              <Text style={styles.muted}>Already have an account?</Text>
              <Link href="/auth/login" replace onPress={tapHaptic} style={styles.link}>Log in</Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 480, paddingHorizontal: 28, paddingVertical: 32, gap: 16 },
  intro: { gap: 8, marginBottom: 8 },
  wordmark: { color: colors.accent, fontSize: 24, fontWeight: '800', letterSpacing: -1 },
  heading: { color: colors.text, fontSize: 40, fontWeight: '800', letterSpacing: -1.8 },
  field: { gap: 8 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700' },
  inputFrame: {
    minHeight: 56,
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  invalid: { borderColor: colors.error },
  input: { flex: 1, minWidth: 0, color: colors.text, fontSize: 16, paddingHorizontal: 16, paddingVertical: 12 },
  visibility: { justifyContent: 'center', paddingHorizontal: 14 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  error: { color: colors.error },
  link: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  button: {
    minHeight: 56,
    padding: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  buttonLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  pressed: { opacity: 0.72 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 44 },
});
