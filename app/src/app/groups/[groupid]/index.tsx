import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tabColors as colors } from '@/components/TabPage';
import query, { getApiErrorMessage, type ExpenseInput, type GroupExpense } from '@/lib/query/query';
import { ManageGroupModal } from '@/components/ManageGroupModal';
import { AddExpenseModal } from '@/components/AddExpenseModal';
import { GroupActions } from '@/components/GroupActions';
import { formatAmount, memberBalances } from '@/lib/groupLedger';
import { tapHaptic } from '@/utils/haptics';

export default function GroupDetails() {
  const { groupid, joined } = useLocalSearchParams<{ groupid: string; joined?: string }>();

  return <GroupOverview key={groupid} groupId={groupid} joined={joined} />;
}

function GroupOverview({ groupId, joined }: { groupId: string; joined?: string }) {
  const client = useQueryClient();
  const detailKey = ['groupDetails', groupId];
  const { data, error, isPending, isRefetching, refetch } = useQuery({
    queryKey: detailKey,
    queryFn: () => query.groupDetails(groupId),
  });
  const group = data?.group;
  const expenses = data?.expenses ?? [];
  const viewerId = data?.viewerId;
  const members = data?.members ?? [];
  const memberNames = new Map(members.map((member) => [member.id, member.name]));  const [managing, setManaging] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<GroupExpense>();
  const [expenseSaved, setExpenseSaved] = useState(false);
  const balances = data ? memberBalances(data) : [];
  const lent = balances.reduce((total, member) => total + Math.max(member.balance, 0), 0);
  const borrowed = balances.reduce((total, member) => total + Math.max(-member.balance, 0), 0);
  const balance = lent - borrowed;
  const saveExpense = useMutation({
    mutationFn: (input: ExpenseInput) => query.saveExpense(groupId, input, selectedExpense?.id),
    retry: false,
    onSuccess: async ({ expense, splits }) => {
      await client.cancelQueries({ queryKey: detailKey });
      client.setQueryData<Awaited<ReturnType<typeof query.groupDetails>>>(detailKey, (current) => current && ({
        ...current,
        expenses: [
          { ...expense, splits, viewerShare: splits.find((split) => split.userId === current.viewerId)?.amount ?? null },
          ...current.expenses.filter((item) => item.id !== expense.id),
        ],
      }));
      void client.invalidateQueries({ queryKey: detailKey });
      setExpenseSaved(true);
      setSelectedExpense(undefined);
      setAdding(false);
    },
  });
  const deleteExpense = useMutation({
    mutationFn: (id: string) => query.deleteExpense(groupId, id),
    retry: false,
    onSuccess: async (_, id) => {
      await client.cancelQueries({ queryKey: detailKey });
      client.setQueryData<Awaited<ReturnType<typeof query.groupDetails>>>(detailKey, (current) => current && ({
        ...current, expenses: current.expenses.filter((expense) => expense.id !== id),
      }));
      void client.invalidateQueries({ queryKey: detailKey });
      setSelectedExpense(undefined);
      setAdding(false);
    },
  });

  function openExpense(expense?: GroupExpense) {
    tapHaptic();
    setExpenseSaved(false);
    saveExpense.reset();
    deleteExpense.reset();
    setSelectedExpense(expense);
    setAdding(true);
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <Stack.Screen options={{
        title: 'Group details',
        headerStyle: { backgroundColor: bannerColor },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerRight: group?.role === 'admin' ? () => (
          <Pressable accessibilityRole="button" accessibilityLabel="Manage group" style={styles.manage}
            onPress={() => { tapHaptic(); setUpdated(false); setManaging(true); }}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </Pressable>
        ) : undefined,
      }} />
      <StatusBar style="light" />
      {isPending ? (
        <ActivityIndicator style={styles.status} color={colors.accent} accessibilityLabel="Loading group" />
      ) : !data ? (
        <View style={styles.content}>
          <Text accessibilityRole="alert" style={styles.label}>{getApiErrorMessage(error, 'Could not load this group.')}</Text>
          <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.button}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
      <ScrollView refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.accent} />}>
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text accessibilityRole="header" style={styles.groupName}>{data.group.name}</Text>
            {!!group?.description && <Text style={styles.muted}>{group.description}</Text>}
            <View style={styles.memberPill}>
              <Ionicons name="people-outline" size={17} color={colors.accent} aria-hidden />
              <Text style={styles.label}>{data.memberCount} {data.memberCount === 1 ? 'person' : 'people'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          {!!joined && !updated && <Text accessibilityRole="alert" style={{ color: colors.accent }}>{joined === '1' ? 'Group joined.' : 'You are already a member.'}</Text>}
          {updated && <Text accessibilityRole="alert" style={{ color: colors.accent }}>Group updated.</Text>}
          {expenseSaved && <Text accessibilityRole="alert" style={{ color: colors.accent }}>Expense saved.</Text>}
          <View style={styles.balance}>
            <Text style={styles.muted}>Overall balance</Text>
            <Text style={[styles.amount, balance < 0 && styles.negative]}>
              {balance === 0 ? 'Settled up' : balance < 0 ? 'You owe ' + formatAmount(-balance) : 'You are owed ' + formatAmount(balance)}
            </Text>
            <Text style={styles.muted}>You lent {formatAmount(lent)} · Your share {formatAmount(borrowed)}</Text>
          </View>
          <GroupActions details={data} balances={balances} />
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" style={styles.heading}>Expenses</Text>
          </View>

          <View style={styles.list}>
            {!expenses.length && <Text style={styles.muted}>No expenses yet. Add one to start tracking your balance.</Text>}
            {expenses.map((expense) => {
              const paidByYou = expense.paidBy === viewerId;
              const share = expense.viewerShare ?? 0;
              const date = new Date(expense.createdAt);
              const payer = memberNames.get(expense.paidBy) || 'A group member';

              return (
                <Pressable key={expense.id} accessibilityRole="button" style={styles.expense} onPress={() => openExpense(expense)}>
                  <View style={styles.date}>
                    <Text style={styles.muted}>{date.toLocaleDateString('en-IN', { month: 'short' })}</Text>
                    <Text style={styles.label}>{date.getDate()}</Text>
                  </View>
                  <View style={styles.expenseIcon} aria-hidden>
                    <Ionicons name="receipt-outline" size={20} color={colors.accent} />
                  </View>
                  <View style={styles.expenseDetails}>
                    <Text style={styles.label}>{expense.title}</Text>
                    {!!expense.description && <Text style={styles.muted}>{expense.description}</Text>}
                    <Text style={styles.muted}>{paidByYou ? 'You paid ' : payer + ' paid '}{formatAmount(expense.amount)}</Text>
                  </View>
                  <View style={styles.expenseShare}>
                    <Text style={[styles.share, !paidByYou && styles.negative]}>{paidByYou ? 'You lent' : share ? 'You owe' : 'Your share'}</Text>
                    <Text style={[styles.shareAmount, !paidByYou && styles.negative]}>{formatAmount(paidByYou ? expense.amount - share : share)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
      )}
      {data && !adding && (
        <View style={styles.dock} pointerEvents="box-none">
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.button, styles.floating, pressed && styles.pressed]}
            onPress={() => openExpense()}>
            <Ionicons name="receipt-outline" size={21} color={colors.background} aria-hidden />
            <Text style={styles.buttonText}>Add expense</Text>
          </Pressable>
        </View>
      )}
      {managing && group && (
        <ManageGroupModal group={group} onClose={() => setManaging(false)} onUpdated={() => { setUpdated(true); void client.invalidateQueries({ queryKey: detailKey }); }} />
      )}
      {adding && data && (
        <AddExpenseModal visible members={members} viewerId={data.viewerId} expense={selectedExpense}
          pending={saveExpense.isPending || deleteExpense.isPending}
          readOnly={!!selectedExpense && selectedExpense.createdBy !== data.viewerId && group?.role !== 'admin'}
          serverError={saveExpense.error || deleteExpense.error ? getApiErrorMessage(saveExpense.error ?? deleteExpense.error, 'Could not save your changes. Try again.') : undefined}
          onClearError={() => { saveExpense.reset(); deleteExpense.reset(); }}
          onClose={() => setAdding(false)} onSave={saveExpense.mutate}
          onDelete={selectedExpense ? () => deleteExpense.mutate(selectedExpense.id) : undefined} />
      )}
    </SafeAreaView>
  );
}

const bannerColor = '#254432';

const styles = StyleSheet.create({
  status: { marginTop: 32 },
  manage: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 20, paddingBottom: 96, gap: 16 },
  banner: { backgroundColor: bannerColor, borderBottomWidth: 1, borderColor: colors.border },
  bannerContent: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 28, paddingBottom: 24, gap: 14 },
  memberPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.background },
  groupName: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  muted: { color: colors.muted, fontSize: 14 },
  balance: { paddingBottom: 18, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: 7 },
  amount: { color: colors.accent, fontSize: 24, fontWeight: '800' },
  negative: { color: '#FFB18C' },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 },
  heading: { color: colors.text, fontSize: 21, fontWeight: '800' },
  list: { gap: 8 },
  expense: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  date: { minWidth: 34, alignItems: 'center', gap: 2 },
  expenseIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  expenseDetails: { flex: 1, minWidth: 0, gap: 4 },
  label: { color: colors.text, fontSize: 15, fontWeight: '700' },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 54, padding: 12, borderRadius: 17, backgroundColor: colors.accent },
  expenseShare: { alignItems: 'flex-end', gap: 3, maxWidth: '32%' },
  share: { color: colors.accent, fontSize: 12 },
  shareAmount: { color: colors.accent, fontSize: 15, fontWeight: '800', textAlign: 'right' },
  dock: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingBottom: 16, alignItems: 'flex-end' },
  floating: { borderRadius: 28, paddingHorizontal: 18, boxShadow: '0 4px 18px #0006' },
  buttonText: { color: colors.background, fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.76 },
});
