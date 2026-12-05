import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tabColors as colors } from '@/components/TabPage';
import query from '@/lib/query/query';
import { AddExpenseModal } from '@/components/AddExpenseModal';
import { tapHaptic } from '@/utils/haptics';

type Expense = {
  id: number;
  name: string;
  payer: string;
  date: Date;
  amount: number;
  icon: ComponentProps<typeof Ionicons>['name'];
};

const sampleExpenses: Expense[] = [
  { id: 1, name: 'Hotel booking', payer: 'Aarav', date: new Date(2026, 10, 25), amount: 640000, icon: 'bed-outline' },
  { id: 2, name: 'Dinner in Jaipur', payer: 'Meera', date: new Date(2026, 10, 24), amount: 240000, icon: 'restaurant-outline' },
  { id: 3, name: 'Airport taxi', payer: 'Kabir', date: new Date(2026, 10, 22), amount: 120000, icon: 'car-outline' },
];

const memberCount = 4;
const formatAmount = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(paise / 100);

export default function GroupDetails() {
  const { groupid } = useLocalSearchParams<{ groupid: string }>();

  return <GroupOverview key={groupid} groupId={groupid} />;
}

function GroupOverview({ groupId }: { groupId: string }) {
  const { data: group } = useQuery({
    queryKey: ['allGroups'],
    queryFn: query.allGroups,
    select: (data) => data.Allgroups.find((item) => item.id === groupId),
  });
  const [expenses, setExpenses] = useState(sampleExpenses);
  const [adding, setAdding] = useState(false);
  const lent = expenses.filter((expense) => expense.payer === 'You')
    .reduce((total, expense) => total + expense.amount - Math.round(expense.amount / memberCount), 0);
  const borrowed = expenses.filter((expense) => expense.payer !== 'You')
    .reduce((total, expense) => total + Math.round(expense.amount / memberCount), 0);
  const balance = lent - borrowed;
  function addExpense({ name, amountInPaise }: { name: string; amountInPaise: number }) {
    const date = new Date();
    console.log('[expense] Added expense', { groupId, name, amountInPaise, currency: 'INR', date: date.toISOString() });
    setExpenses((current) => [
      { id: current.length + 1, name, payer: 'You', date, amount: amountInPaise, icon: 'receipt-outline' },
      ...current,
    ]);
  }
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <Stack.Screen options={{
        title: 'Group details',
        headerStyle: { backgroundColor: bannerColor },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }} />
      <StatusBar style="light" />
      <ScrollView>
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text accessibilityRole="header" style={styles.groupName}>{group?.name ?? 'Rajasthan'}</Text>
            <View style={styles.memberPill}>
              <Ionicons name="people-outline" size={17} color={colors.accent} aria-hidden />
              <Text style={styles.label}>{memberCount} people</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.balance}>
            <Text style={styles.muted}>Overall balance</Text>
            <Text style={[styles.amount, balance < 0 && styles.negative]}>
              {balance === 0 ? 'Settled up' : balance < 0 ? 'You owe ' + formatAmount(-balance) : 'You are owed ' + formatAmount(balance)}
            </Text>
            <Text style={styles.muted}>You lent {formatAmount(lent)} · Your share {formatAmount(borrowed)}</Text>
          </View>
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" style={styles.heading}>Expenses</Text>
            <Text style={styles.muted}>Sample data</Text>
          </View>

          <View style={styles.list}>
            {expenses.map((expense) => {
              const paidByYou = expense.payer === 'You';
              const share = Math.round(expense.amount / memberCount);

              return (
                <View key={expense.id} style={styles.expense}>
                  <View style={styles.date}>
                    <Text style={styles.muted}>{expense.date.toLocaleDateString('en-IN', { month: 'short' })}</Text>
                    <Text style={styles.label}>{expense.date.getDate()}</Text>
                  </View>
                  <View style={styles.expenseIcon} aria-hidden>
                    <Ionicons name={expense.icon} size={20} color={colors.accent} />
                  </View>
                  <View style={styles.expenseDetails}>
                    <Text style={styles.label}>{expense.name}</Text>
                    <Text style={styles.muted}>{paidByYou ? 'You paid ' : expense.payer + ' paid '}{formatAmount(expense.amount)}</Text>
                  </View>
                  <View style={styles.expenseShare}>
                    <Text style={[styles.share, !paidByYou && styles.negative]}>{paidByYou ? 'You lent' : 'You owe'}</Text>
                    <Text style={[styles.shareAmount, !paidByYou && styles.negative]}>{formatAmount(paidByYou ? expense.amount - share : share)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
      {!adding && (
        <View style={styles.dock} pointerEvents="box-none">
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.button, styles.floating, pressed && styles.pressed]}
            onPress={() => { tapHaptic(); setAdding(true); }}>
            <Ionicons name="receipt-outline" size={21} color={colors.background} aria-hidden />
            <Text style={styles.buttonText}>Add expense</Text>
          </Pressable>
        </View>
      )}
      <AddExpenseModal visible={adding} onClose={() => setAdding(false)} onSave={addExpense} />
    </SafeAreaView>
  );
}

const bannerColor = '#254432';

const styles = StyleSheet.create({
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
