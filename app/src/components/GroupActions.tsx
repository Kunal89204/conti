import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatAmount, parseAmount, type memberBalances } from '@/lib/groupLedger';
import query, { getApiErrorMessage, type GroupDetails } from '@/lib/query/query';
import { tabColors as colors } from './TabPage';

export function GroupActions({ details, balances }: {
  details: GroupDetails;
  balances: ReturnType<typeof memberBalances>;
}) {
  const client = useQueryClient();
  const [recipient, setRecipient] = useState<number>();
  const [amount, setAmount] = useState('');
  const [notice, setNotice] = useState('');
  const [invite, setInvite] = useState('');
  const [confirmInvite, setConfirmInvite] = useState(false);
  const locked = useRef(false);
  const outstanding = balances.filter((member) => member.balance !== 0);
  const selected = outstanding.find((member) => member.id === recipient && member.balance < 0);
  const save = useMutation({
    mutationFn: ({ paidTo, value }: { paidTo: number; value: number }) =>
      query.recordRepayment(details.group.id, paidTo, value),
    retry: false,
    onSuccess: async (repayment) => {
      const key = ['groupDetails', details.group.id];
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<GroupDetails>(key, (current) => current && ({
        ...current, repayments: [repayment, ...current.repayments.filter((item) => item.id !== repayment.id)],
      }));
      void client.invalidateQueries({ queryKey: key });
      setRecipient(undefined);
      setNotice('Payment recorded.');
    },
    onSettled: () => { locked.current = false; },
  });
  const rotate = useMutation({
    mutationFn: () => query.rotateInvite(details.group.id),
    retry: false,
    onSuccess: (code) => { setInvite(code); setConfirmInvite(false); },
    onSettled: () => { locked.current = false; },
  });
  const pending = save.isPending || rotate.isPending;

  function record() {
    if (!selected || locked.current) return;
    const value = parseAmount(amount);
    if (!Number.isInteger(value) || value <= 0 || value > -selected.balance) {
      setNotice('Enter an amount within the outstanding balance.');
      return;
    }
    locked.current = true;
    setNotice('');
    save.mutate({ paidTo: selected.id, value });
  }

  async function shareInvite() {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(invite);
        setNotice('Invite code copied.');
      } else {
        await Share.share({ message: 'Join ' + details.group.name + ' on Conti with invite code ' + invite });
      }
    } catch {
      setNotice('Select the invite code to copy it.');
    }
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>Balances by member</Text>
      {!outstanding.length && <Text style={styles.text}>No outstanding balances.</Text>}
      {outstanding.map((member) => (
        <View key={member.id} style={styles.row}>
          <Text style={styles.balanceText}>
            {member.balance < 0 ? 'You owe ' + member.name : member.name + ' owes you'} {formatAmount(Math.abs(member.balance))}
          </Text>
          {member.balance < 0 && (
            <Pressable accessibilityRole="button" disabled={pending} style={styles.action} onPress={() => {
              setRecipient(member.id);
              setAmount(String(-member.balance / 100));
              setNotice('');
              save.reset();
            }}>
              <Text style={styles.actionText}>Settle up</Text>
            </Pressable>
          )}
        </View>
      ))}
      {selected && (
        <View style={styles.form}>
          <Text style={styles.text}>Record a payment you already made to {selected.name}.</Text>
          <TextInput accessibilityLabel="Repayment amount in rupees" keyboardType="decimal-pad" editable={!pending}
            style={styles.input} value={amount} maxLength={11} onChangeText={setAmount} />
          <View style={styles.row}>
            <Pressable accessibilityRole="button" disabled={pending} style={styles.action} onPress={record}>
              <Text style={styles.actionText}>{save.isPending ? 'Recording…' : 'Record payment'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={pending} style={styles.action} onPress={() => { setRecipient(undefined); save.reset(); }}>
              <Text style={styles.actionText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}
      {!!details.repayments.length && (
        <View style={styles.form}>
          <Text style={styles.title}>Recent repayments</Text>
          {details.repayments.slice(0, 5).map((payment) => {
            const payer = details.members.find((member) => member.id === payment.paidBy)?.name ?? 'A member';
            const recipientName = details.members.find((member) => member.id === payment.paidTo)?.name ?? 'a member';
            return <Text key={payment.id} style={styles.text}>{payer} paid {recipientName} {formatAmount(payment.amount)}</Text>;
          })}
        </View>
      )}
      {details.group.role === 'admin' && (
        <View style={styles.form}>
          {!!invite && <Text selectable style={styles.code}>{invite}</Text>}
          {!!invite && <Pressable accessibilityRole="button" onPress={() => void shareInvite()} style={styles.action}>
            <Text style={styles.actionText}>{Platform.OS === 'web' ? 'Copy invite code' : 'Share invite code'}</Text>
          </Pressable>}
          {confirmInvite && <Text style={styles.text}>Creating a new code disables the previous one.</Text>}
          <View style={styles.row}>
            <Pressable accessibilityRole="button" disabled={pending} style={styles.action} onPress={() => {
              if (locked.current) return;
              if (!confirmInvite) { setConfirmInvite(true); rotate.reset(); return; }
              locked.current = true;
              setNotice('');
              rotate.mutate();
            }}>
              <Text style={styles.actionText}>{rotate.isPending ? 'Generating…' : confirmInvite ? 'Replace invite code' : 'New invite code'}</Text>
            </Pressable>
            {confirmInvite && <Pressable accessibilityRole="button" disabled={pending} style={styles.action} onPress={() => { setConfirmInvite(false); rotate.reset(); }}>
              <Text style={styles.actionText}>Cancel</Text>
            </Pressable>}
          </View>
        </View>
      )}
      {!!notice && <Text accessibilityRole="alert" style={styles.text}>{notice}</Text>}
      {(save.error || rotate.error) && <Text accessibilityRole="alert" style={styles.error}>
        {getApiErrorMessage(save.error ?? rotate.error, 'Could not complete the request. Try again.')}
      </Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 },
  title: { color: colors.text, fontWeight: '700', fontSize: 17 },
  text: { color: colors.muted, lineHeight: 21 },
  balanceText: { color: colors.text, flex: 1, minWidth: 115, lineHeight: 21 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  form: { gap: 8, paddingTop: 8 },
  input: { color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12 },
  action: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.background },
  actionText: { color: colors.accent, fontWeight: '700' },
  code: { color: colors.accent, fontWeight: '800', letterSpacing: 2, fontSize: 23 },
  error: { color: '#FFB18C' },
});
