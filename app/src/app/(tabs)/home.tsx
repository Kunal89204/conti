import { formatAmount, memberBalances } from '@/lib/groupLedger';
import { useGroupDashboard } from '@/lib/useGroupDashboard';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyState, TabAction, TabPage, tabColors } from '../../components/TabPage';
import { useSession } from '../../lib/session';
import { errorHaptic, tapHaptic } from '../../utils/haptics';

export default function Home() {
  const dashboard = useGroupDashboard();
  const balances = dashboard.groups.flatMap(memberBalances);
  const owed = balances.reduce((total, item) => total + Math.max(-item.balance, 0), 0);
  const due = balances.reduce((total, item) => total + Math.max(item.balance, 0), 0);
  const signOut = useSession((state) => state.signOut);
  const signingOut = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [hasError, setHasError] = useState(false);

  async function handleSignOut() {
    if (signingOut.current) return;

    signingOut.current = true;
    setIsPending(true);
    setHasError(false);
    tapHaptic();

    try {
      await signOut();
    } catch {
      signingOut.current = false;
      setIsPending(false);
      setHasError(true);
      errorHaptic();
    }
  }

  return (
    <TabPage
      title="Home"
      headerAction={
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isPending, busy: isPending }}
          disabled={isPending}
          onPress={handleSignOut}
          style={({ pressed }) => [styles.logout, (pressed || isPending) && styles.pressed]}
        >
          {isPending
            ? <ActivityIndicator size="small" color={tabColors.text} />
            : <Ionicons name="log-out-outline" size={19} color={tabColors.accent} aria-hidden />}
          <Text style={styles.label}>{isPending ? 'Logging out…' : 'Log out'}</Text>
        </Pressable>
      }
    >
      {hasError && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          Could not log out. Please try again.
        </Text>
      )}
      {dashboard.loading && <ActivityIndicator color={tabColors.accent} accessibilityLabel="Loading balances" />}
      {dashboard.error && <Pressable accessibilityRole="button" onPress={dashboard.refresh}>
        <Text accessibilityRole="alert" style={styles.error}>Some balances could not load. Try again</Text>
      </Pressable>}
      {!!dashboard.groups.length && (
        <View style={styles.summary}>
          <Text accessibilityRole="header" style={styles.label}>{dashboard.loading || dashboard.error ? 'Loaded group balances' : 'Across your groups'}</Text>
          <Text style={styles.error}>You owe {formatAmount(owed)}</Text>
          <Text style={styles.positive}>You are owed {formatAmount(due)}</Text>
        </View>
      )}
      {!dashboard.loading && !dashboard.error && !dashboard.groups.length && (
        <EmptyState icon="people-outline" title="Get started with groups" description="Create a group or join one with an invite." />
      )}
      <TabAction href="/(tabs)/groups" icon="grid-outline" label="Go to groups" />
    </TabPage>
  );
}

const styles = StyleSheet.create({
  summary: { padding: 20, borderRadius: 20, backgroundColor: tabColors.surface, gap: 10 },
  positive: { color: tabColors.accent, fontSize: 15 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: tabColors.border,
    backgroundColor: tabColors.surface,
  },
  label: { color: tabColors.text, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.72 },
  error: { color: '#FFB8AB', fontSize: 15 },
});
