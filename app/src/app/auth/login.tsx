import Motion, { FadeInDown } from 'react-native-reanimated';
import query, { getApiErrorMessage } from '@/lib/query/query';
import { useSession } from '@/lib/session';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import {
    ActivityIndicator,
    Animated,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorHaptic, tapHaptic } from '../../utils/haptics';
import { AxiosError } from 'axios';

const colors = {
    background: '#101714',
    surface: '#182520',
    border: '#52675C',
    text: '#F5F8F4',
    muted: '#B4C4BB',
    accent: '#C8FF91',
    error: '#FFB8AB',
};

export default function Login() {
    const saveAccessToken = useSession((state) => state.saveAccessToken);
    const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
    const [loginButtonScale] = useState(() => new Animated.Value(1));
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();

    function shrinkLoginButton() {
        Animated.timing(loginButtonScale, {
            toValue: 0.97,
            duration: 85,
            useNativeDriver: true,
        }).start();
    }

    function releaseLoginButton() {
        Animated.spring(loginButtonScale, {
            toValue: 1,
            stiffness: 320,
            damping: 19,
            mass: 0.8,
            useNativeDriver: true,
        }).start();
    }


    const loginMutation = useMutation({
        mutationKey: ["login"],

        mutationFn: async ({
            username,
            password,
        }: {
            username: string;
            password: string;
        }) => {
            const { token } = await query.login(username, password);
            await saveAccessToken(token);
        },

        onError: (error:AxiosError) => {
            errorHaptic();
            console.log(error.response?.data)
            setFeedback({
                message: getApiErrorMessage(error, 'Could not log in. Please try again.'),
                error: true,
            });
        },
    });

    const isLoginLoading = loginMutation.isPending;

    function submit() {
        if (isLoginLoading) return;

        const submittedUsername = username.trim();
        if (!submittedUsername) {
            errorHaptic();
            setFeedback({ message: 'Enter your username.', error: true });
            return;
        }


        if (!password) {
            errorHaptic();
            setFeedback({ message: 'Enter your password.', error: true });
            passwordInput.current?.focus();
            return;
        }

        tapHaptic();
        setFeedback(undefined);
        loginMutation.mutate({ username: submittedUsername, password });
    }

    return (
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
            <StatusBar style="light" />
            <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    <Motion.View entering={FadeInDown.duration(180)} style={styles.content}>
                        <View style={styles.intro}>
                            <Text style={styles.wordmark}>conti.</Text>
                            <Text accessibilityRole="header" style={styles.heading}>
                                Welcome back
                            </Text>
                            <Text style={styles.description}>
                                Log in to your Conti account.
                            </Text>
                        </View>

                        <View style={styles.form}>
                            <View style={styles.field}>
                                <Text style={styles.label}>Username</Text>
                                <TextInput
                                    accessibilityLabel="Username"
                                    autoCapitalize="none"
                                    autoComplete="username"
                                    autoCorrect={false}
                                    maxLength={32}
                                    onChangeText={(value) => {
                                        setUsername(value);
                                        setFeedback(undefined);
                                    }}
                                    onSubmitEditing={() => passwordInput.current?.focus()}
                                    placeholder="Your username"
                                    placeholderTextColor={colors.muted}
                                    returnKeyType="next"
                                    style={[styles.inputFrame, styles.input]}
                                    value={username}
                                />
                            </View>

                            <View style={styles.field}>
                                <Text style={styles.label}>Password</Text>
                                <View style={[styles.inputFrame, styles.passwordFrame]}>
                                    <TextInput
                                        ref={passwordInput}
                                        accessibilityLabel="Password"
                                        autoCapitalize="none"
                                        autoComplete="current-password"
                                        autoCorrect={false}
                                        onChangeText={(value) => {
                                            setPassword(value);
                                            setFeedback(undefined);
                                        }}
                                        onSubmitEditing={submit}
                                        placeholder="Enter your password"
                                        placeholderTextColor={colors.muted}
                                        returnKeyType="go"
                                        secureTextEntry={!showPassword}
                                        style={[styles.input, styles.passwordInput]}
                                        value={password}
                                    />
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
                                </View>
                            </View>

                            {feedback && (
                                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[
                                    styles.description,
                                    feedback.error && styles.error,
                                ]}>
                                    {feedback.message}
                                </Text>
                            )}

                            <Animated.View style={{ transform: [{ scale: loginButtonScale }] }}>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityState={{ busy: isLoginLoading, disabled: isLoginLoading }}
                                    disabled={isLoginLoading}
                                    onPress={submit}
                                    onPressIn={shrinkLoginButton}
                                    onPressOut={releaseLoginButton}
                                    style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}
                                >
                                    {isLoginLoading && <ActivityIndicator size="small" color={colors.background} />}
                                    <Text style={styles.primaryLabel}>
                                        {isLoginLoading ? 'Logging in…' : 'Log in'}
                                    </Text>
                                </Pressable>
                            </Animated.View>

                            <View style={styles.footer}>
                                <Text style={styles.description}>New to Conti?</Text>
                                <Link href="/auth/signup" onPress={tapHaptic} style={styles.link}>Sign up</Link>
                            </View>

                        </View>
                    </Motion.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
    content: { width: '100%', maxWidth: 480, paddingHorizontal: 28, paddingVertical: 32, gap: 28 },
    intro: { gap: 8 },
    wordmark: { color: colors.accent, fontSize: 24, fontWeight: '800', letterSpacing: -1, marginBottom: 12 },
    heading: { color: colors.text, fontSize: 40, fontWeight: '800', letterSpacing: -1.8 },
    description: { color: colors.muted, fontSize: 15, lineHeight: 22 },
    form: { gap: 16 },
    field: { gap: 8 },
    label: { color: colors.text, fontSize: 15, fontWeight: '700' },
    inputFrame: {
        minHeight: 56,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    input: { color: colors.text, fontSize: 16, paddingHorizontal: 16, paddingVertical: 12 },
    passwordInput: { flex: 1, minWidth: 0 },
    passwordFrame: { flexDirection: 'row', alignItems: 'stretch' },
    visibility: { justifyContent: 'center', paddingHorizontal: 14 },
    forgot: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-end' },
    link: { color: colors.accent, fontSize: 15, fontWeight: '700' },
    error: { color: colors.error },
    button: { minHeight: 56, padding: 14, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    primary: { backgroundColor: colors.accent, flexDirection: 'row', gap: 8 },
    primaryLabel: { color: colors.background, fontSize: 16, fontWeight: '800' },
    secondary: { borderWidth: 1, borderColor: colors.border },
    pressed: { opacity: 0.72 },
    divider: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 44 },
});
