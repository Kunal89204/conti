import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tapHaptic } from '../utils/haptics';

export const tabColors = {
  background: '#101714',
  surface: '#182520',
  border: '#365247',
  text: '#F5F8F4',
  muted: '#B4C4BB',
  accent: '#C8FF91',
};

type Icon = ComponentProps<typeof Ionicons>['name'];

export function TabPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function EmptyState({ icon, title, description }: { icon: Icon; title: string; description: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.icon} aria-hidden>
        <Ionicons name={icon} size={24} color={tabColors.accent} />
      </View>
      <Text style={styles.label}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

export function TabAction({ href, icon, label }: { href: Href; icon: Icon; label: string }) {
  return (
    <Link href={href} asChild onPress={tapHaptic}>
      <Pressable style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Ionicons name={icon} size={22} color={tabColors.accent} aria-hidden />
        <Text style={[styles.label, styles.actionLabel]}>{label}</Text>
        <Ionicons name="chevron-forward" size={18} color={tabColors.muted} aria-hidden />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: tabColors.background },
  scroll: { alignItems: 'center' },
  content: { width: '100%', maxWidth: 560, paddingHorizontal: 24, paddingVertical: 24, gap: 16 },
  title: { fontSize: 38, fontWeight: '800', letterSpacing: -1.5, color: tabColors.text, marginBottom: 8 },
  empty: {
    padding: 24,
    gap: 10,
    borderRadius: 24,
    backgroundColor: tabColors.surface,
    borderWidth: 1,
    borderColor: tabColors.border,
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: tabColors.background,
    marginBottom: 4,
  },
  label: { color: tabColors.text, fontSize: 17, fontWeight: '700' },
  description: { color: tabColors.muted, fontSize: 15, lineHeight: 22 },
  action: {
    minHeight: 58,
    padding: 16,
    borderWidth: 1,
    borderColor: tabColors.border,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionLabel: { flex: 1 },
  pressed: { opacity: 0.72 },
});
