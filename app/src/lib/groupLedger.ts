import type { GroupDetails } from './query/query';

export const formatAmount = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);

export function parseAmount(input: string) {
  const value = input.trim().replace(',', '.');
  return /^\d+(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
}

export function memberBalances(details: GroupDetails) {
  const { viewerId, members, expenses, repayments } = details;
  const balances = new Map(members.filter((member) => member.id !== viewerId).map((member) => [member.id, 0]));
  function adjust(memberId: number, amount: number) {
    if (balances.has(memberId)) balances.set(memberId, (balances.get(memberId) ?? 0) + amount);
  }

  for (const expense of expenses) {
    if (expense.paidBy === viewerId) {
      for (const split of expense.splits) adjust(split.userId, split.amount);
    } else {
      adjust(expense.paidBy, -(expense.viewerShare ?? 0));
    }
  }
  for (const payment of repayments) {
    if (payment.paidBy === viewerId) adjust(payment.paidTo, payment.amount);
    if (payment.paidTo === viewerId) adjust(payment.paidBy, -payment.amount);
  }
  return members.filter((member) => balances.has(member.id))
    .map((member) => ({ ...member, balance: balances.get(member.id) ?? 0 }));
}
