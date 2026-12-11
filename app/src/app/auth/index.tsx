import Motion, { FadeInDown } from 'react-native-reanimated';
import { tapHaptic } from '../../utils/haptics';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AuthWelcome() {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Motion.View entering={FadeInDown.duration(180)} style={styles.content}>
          <Text style={styles.wordmark}>conti.</Text>

          <View aria-hidden style={styles.artwork}>
            <View style={[styles.ring, styles.outerRing]} />
            <View style={[styles.ring, styles.middleRing]} />
            <View style={styles.mark}>
              <Text style={styles.markLetter}>c.</Text>
            </View>
          </View>

          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.heading}>Welcome to Conti</Text>
            <Text style={styles.description}>Create an account or log in to continue.</Text>
          </View>

          <View style={styles.actions}>
            <Link href="/auth/signup" asChild onPress={tapHaptic}>
              <Pressable style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
                <Text style={[styles.buttonLabel, styles.primaryLabel]}>Sign up</Text>
              </Pressable>
            </Link>
            <Link href="/auth/login" asChild onPress={tapHaptic}>
              <Pressable style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
                <Text style={styles.buttonLabel}>Log in</Text>
              </Pressable>
            </Link>
          </View>
        </Motion.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#101714' },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 24,
  },
  wordmark: { color: '#F5F8F4', fontSize: 24, fontWeight: '800', letterSpacing: -1 },
  artwork: {
    flexGrow: 1,
    minHeight: 240,
    marginVertical: 24,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#182520',
  },
  ring: {
    position: 'absolute',
    width: '90%',
    aspectRatio: 1,
    borderRadius: '50%',
    borderWidth: 1,
    borderColor: '#365247',
  },
  outerRing: { maxWidth: 340 },
  middleRing: { width: '65%', maxWidth: 245 },
  mark: {
    width: 104,
    height: 104,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C8FF91',
    transform: [{ rotate: '-12deg' }],
  },
  markLetter: { color: '#101714', fontSize: 64, fontWeight: '800', letterSpacing: -5 },
  intro: { gap: 10, marginBottom: 28 },
  heading: { color: '#F5F8F4', fontSize: 40, fontWeight: '800', letterSpacing: -1.8 },
  description: { color: '#B4C4BB', fontSize: 16, lineHeight: 24 },
  actions: { gap: 12 },
  button: {
    minHeight: 56,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: '#C8FF91' },
  secondary: { borderWidth: 1, borderColor: '#52675C' },
  buttonLabel: { color: '#F5F8F4', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  primaryLabel: { color: '#101714' },
  pressed: { opacity: 0.72 },
});
