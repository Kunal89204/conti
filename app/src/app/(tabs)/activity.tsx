import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { EmptyState, TabPage, tabColors } from '@/components/TabPage';
import { formatAmount } from '@/lib/groupLedger';
import { useGroupDashboard } from '@/lib/useGroupDashboard';

export default function Activity() {
  const dashboard = useGroupDashboard();
  const events = dashboard.groups.flatMap(({ group, members, expenses, repayments }) => {
    const names = new Map(members.map((member) => [member.id, member.name]));
    return [
      ...expenses.map((expense) => ({
        id: 'expense-' + expense.id, group, date: expense.createdAt,
        label: (names.get(expense.createdBy) ?? 'A member') + ' added ' + expense.title + ' · ' + formatAmount(expense.amount),
      })),
      ...repayments.map((payment) => ({
        id: 'payment-' + payment.id, group, date: payment.createdAt,
        label: (names.get(payment.paidBy) ?? 'A member') + ' paid ' + (names.get(payment.paidTo) ?? 'a member') + ' ' + formatAmount(payment.amount),
      })),
      ...members.map((member) => ({
        id: group.id + '-member-' + member.id, group, date: member.joinedAt,
        label: member.name + ' joined the group',
      })),
    ];
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 40);

  return (
    <TabPage title="Activity">
      {dashboard.loading && <ActivityIndicator accessibilityLabel="Loading activity" color={tabColors.accent} />}
      {dashboard.error && <Pressable accessibilityRole="button" onPress={dashboard.refresh}>
        <Text accessibilityRole="alert" style={styles.meta}>Some activity could not load. Try again</Text>
      </Pressable>}
      {events.map((event) => (
        <Link key={event.id} href={{ pathname: '/groups/[groupid]', params: { groupid: event.group.id } }} asChild>
          <Pressable style={styles.row}>
            <Text style={styles.title}>{event.label}</Text>
            <Text style={styles.meta}>{event.group.name} · {new Date(event.date).toLocaleDateString()}</Text>
          </Pressable>
        </Link>
      ))}
      {!dashboard.loading && !dashboard.error && !events.length && (
        <EmptyState icon="notifications-outline" title="No activity yet" description="Expenses, repayments, and members joining will appear here." />
      )}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  row: { gap: 5, minHeight: 58, padding: 16, backgroundColor: tabColors.surface, borderRadius: 15, borderWidth: 1, borderColor: tabColors.border },
  title: { color: tabColors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: tabColors.muted, fontSize: 13 },
});
