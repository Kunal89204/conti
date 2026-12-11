import Motion, { FadeInDown } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tapHaptic } from '../utils/haptics';
import type { GroupSummary } from '@/lib/query/query';

export const tabColors = {
  background: '#101714',
  surface: '#182520',
  border: '#365247',
  text: '#F5F8F4',
  muted: '#B4C4BB',
  accent: '#C8FF91',
};

type Icon = ComponentProps<typeof Ionicons>['name'];

export function TabPage({ title, children, headerAction }: { title: string; children: ReactNode; headerAction?: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Motion.View entering={FadeInDown.duration(180)} style={styles.content}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {headerAction}
          </View>
          {children}
        </Motion.View>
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

export function GroupCard({ group }: { group: GroupSummary }) {
  const isAdmin = group.role === 'admin';

  return (
    <Link href={{ pathname: '/groups/[groupid]', params: { groupid: group.id } }} asChild onPress={tapHaptic}>
      <Pressable style={styles.groupCard}>
        <View style={styles.groupIcon} aria-hidden>
          <Ionicons name="people" size={23} color={tabColors.background} />
        </View>
        <View style={styles.groupInfo}>
          <Text style={styles.label}>{group.name}</Text>
          {!!group.description?.trim() && (
            <Text numberOfLines={2} style={styles.description}>{group.description.trim()}</Text>
          )}
          <View style={[styles.role, isAdmin && styles.adminRole]}>
            <Text style={[styles.roleLabel, isAdmin && styles.adminLabel]}>{isAdmin ? 'Admin' : 'Member'}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={tabColors.muted} aria-hidden />
      </Pressable>
    </Link>
  );
}

export function TabAction({ href, icon, label }: { href: Href; icon: Icon; label: string }) {
  return (
    <Link href={href} asChild onPress={tapHaptic}>
      <Pressable style={styles.action}>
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
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  title: { fontSize: 38, fontWeight: '800', letterSpacing: -1.5, color: tabColors.text },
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
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: tabColors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: tabColors.border,
  },
  groupIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tabColors.accent,
  },
  groupInfo: { flex: 1, minWidth: 0, gap: 5 },
  role: { alignSelf: 'flex-start', backgroundColor: tabColors.background, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4 },
  adminRole: { backgroundColor: '#29402F' },
  roleLabel: { color: tabColors.muted, fontSize: 12, fontWeight: '700' },
  adminLabel: { color: tabColors.accent },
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
});
