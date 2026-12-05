const { and, asc, desc, eq, isNull, or, inArray } = require("drizzle-orm");
const { db } = require("../db/db");
const { groups } = require("../db/schema/groups.schema");
const { groupMembers } = require("../db/schema/groupMembers.schema");
const { users } = require("../db/schema/user.schema");
const { expenses, expenseSplits } = require("../db/schema/expenses.schema");

const { repayments } = require("../db/schema/repayments.schema");

const groupIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const maxAmount = 2147483647;

function fail(res, status, message) {
    return res.status(status).json({ success: false, message });
}

async function findGroup(tx, groupId, userId) {
    const [group] = await tx.select({
        id: groups.id, name: groups.name, description: groups.description, role: groupMembers.role,
    }).from(groups)
        .innerJoin(groupMembers, and(eq(groupMembers.groupId, groups.id), eq(groupMembers.userId, userId)))
        .where(and(eq(groups.id, groupId), isNull(groups.archivedAt)))
        .for("share");
    return group;
}

async function getGroupDetails(req, res) {
    const { groupId } = req.params;
    const userId = Number(req.user.id);
    if (!groupIdPattern.test(groupId)) return fail(res, 400, "Invalid group ID");

    try {
        const details = await db.transaction(async (tx) => {
            const group = await findGroup(tx, groupId, userId);
            if (!group) return null;

            const memberRows = await tx.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, joinedAt: groupMembers.joinedAt })
                .from(groupMembers).innerJoin(users, eq(users.id, groupMembers.userId))
                .where(eq(groupMembers.groupId, groupId)).orderBy(asc(users.id));
            const members = memberRows.map(({ id, firstName, lastName, joinedAt }) => ({ id, joinedAt, name: [firstName, lastName].filter(Boolean).join(" ") }));
            const rows = await tx.select().from(expenses)
                .where(eq(expenses.groupId, groupId)).orderBy(desc(expenses.createdAt), desc(expenses.id));
            const shares = rows.length ? await tx.select({
                expenseId: expenseSplits.expenseId, userId: expenseSplits.userId, amount: expenseSplits.amount,
            }).from(expenseSplits).where(inArray(expenseSplits.expenseId, rows.map((row) => row.id))) : [];
            const splitsByExpense = new Map();
            for (const { expenseId, ...share } of shares) {
                if (!splitsByExpense.has(expenseId)) splitsByExpense.set(expenseId, []);
                splitsByExpense.get(expenseId).push(share);
            }

            const payments = await tx.select().from(repayments)
                .where(eq(repayments.groupId, groupId)).orderBy(desc(repayments.createdAt));
            return {
                group, members, memberCount: members.length, viewerId: userId, repayments: payments,
                expenses: rows.map((expense) => {
                    const splits = splitsByExpense.get(expense.id) ?? [];
                    return { ...expense, splits, viewerShare: splits.find((split) => split.userId === userId)?.amount ?? null };
                }),
            };        }, { isolationLevel: "repeatable read" });

        if (!details) return fail(res, 404, "Group not found");
        return res.json(details);
    } catch (error) {
        console.error("Read group expenses error:", error?.cause?.code ?? error?.code ?? error?.name);
        return fail(res, 500, "Could not load the group");
    }
}

async function saveExpense(req, res) {
    const { groupId } = req.params;
    const userId = Number(req.user.id);
    const { expenseId } = req.params;
    if (expenseId && !groupIdPattern.test(expenseId)) return fail(res, 400, "Invalid expense ID");
    const { title, description, amount, paidBy = userId, splitType, splits } = req.body ?? {};
    if (!groupIdPattern.test(groupId)) return fail(res, 400, "Invalid group ID");
    if (typeof title !== "string" || !title.trim() || Array.from(title.trim()).length > 150) {
        return fail(res, 400, "Expense title must contain 1 to 150 characters");
    }
    if (description != null && typeof description !== "string") return fail(res, 400, "Description must be text");
    if (!Number.isInteger(amount) || amount < 1 || amount > maxAmount) return fail(res, 400, "Enter a valid positive amount in paise");
    if (splitType !== "equal" && splitType !== "exact") return fail(res, 400, "Choose an equal or exact split");

    try {
        const result = await db.transaction(async (tx) => {
            const group = await findGroup(tx, groupId, userId);
            if (!group) return { status: 404, message: "Group not found" };

            const expenseFilter = and(eq(expenses.groupId, groupId), eq(expenses.id, expenseId));
            let previousShares;
            if (expenseId) {
                const [previous] = await tx.select().from(expenses).where(expenseFilter).for("update");
                if (!previous) return { status: 404, message: "Expense not found" };
                if (previous.createdBy !== userId && group.role !== "admin") {
                    return { status: 403, message: "Only the creator or a group admin can edit this expense" };
                }
                previousShares = await tx.select({ userId: expenseSplits.userId }).from(expenseSplits)
                    .where(eq(expenseSplits.expenseId, expenseId)).orderBy(asc(expenseSplits.userId));
            }

            const members = await tx.select({ userId: groupMembers.userId }).from(groupMembers)
                .where(eq(groupMembers.groupId, groupId)).orderBy(asc(groupMembers.userId)).for("share");
            const memberIds = new Set(members.map((member) => member.userId));
            if (!memberIds.has(paidBy)) return { status: 400, message: "The payer must be a group member" };

            let shares;
            if (splitType === "equal") {
                const participants = previousShares?.length ? previousShares : members;
                const base = Math.floor(amount / participants.length);
                const remainder = amount % participants.length;
                shares = participants.map((member, index) => ({ userId: member.userId, amount: base + Number(index < remainder) }));
            } else {
                if (!Array.isArray(splits) || splits.length === 0 || splits.length > members.length ||
                    splits.some((split) => !memberIds.has(split?.userId) || !Number.isInteger(split.amount) || split.amount < 0 || split.amount > amount) ||
                    new Set(splits.map((split) => split.userId)).size !== splits.length ||
                    splits.reduce((sum, split) => sum + split.amount, 0) !== amount) {
                    return { status: 400, message: "Exact shares must use distinct group members and add up to the expense amount" };
                }
                shares = splits.map(({ userId: memberId, amount: share }) => ({ userId: memberId, amount: share }));
            }

            const values = { title: title.trim(), description: description?.trim() || null, amount, paidBy, splitType };
            const [expense] = expenseId
                ? await tx.update(expenses).set({ ...values, updatedAt: new Date() }).where(expenseFilter).returning()
                : await tx.insert(expenses).values({ ...values, groupId, createdBy: userId }).returning();
            if (expenseId) await tx.delete(expenseSplits).where(eq(expenseSplits.expenseId, expenseId));            await tx.insert(expenseSplits).values(shares.map((share) => ({ ...share, expenseId: expense.id })));
            return { expense, splits: shares };
        });

        if (result.status) return fail(res, result.status, result.message);
        return res.status(expenseId ? 200 : 201).json(result);
    } catch (error) {
        console.error("Create expense error:", error?.cause?.code ?? error?.code ?? error?.name);
        return fail(res, 500, "Could not save the expense");
    }
}

async function deleteExpense(req, res) {
    const { groupId, expenseId } = req.params;
    const userId = Number(req.user.id);
    if (!groupIdPattern.test(groupId) || !groupIdPattern.test(expenseId)) return fail(res, 400, "Invalid group or expense ID");
    try {
        const result = await db.transaction(async (tx) => {
            const group = await findGroup(tx, groupId, userId);
            if (!group) return 404;
            const filter = and(eq(expenses.groupId, groupId), eq(expenses.id, expenseId));
            const [expense] = await tx.select({ createdBy: expenses.createdBy }).from(expenses).where(filter).for("update");
            if (!expense) return 404;
            if (expense.createdBy !== userId && group.role !== "admin") return 403;
            await tx.delete(expenses).where(filter);
            return 204;
        });
        if (result === 403) return fail(res, 403, "Only the creator or a group admin can delete this expense");
        if (result === 404) return fail(res, 404, "Expense not found");
        return res.sendStatus(204);
    } catch (error) {
        console.error("Delete expense error:", error?.cause?.code ?? error?.code ?? error?.name);
        return fail(res, 500, "Could not delete the expense");
    }
}

async function recordRepayment(req, res) {
    const { groupId } = req.params;
    const payer = Number(req.user.id);
    const { paidTo, amount } = req.body ?? {};
    if (!groupIdPattern.test(groupId)) return fail(res, 400, "Invalid group ID");
    if (!Number.isInteger(paidTo) || paidTo <= 0 || paidTo > maxAmount || paidTo === payer ||
        !Number.isInteger(amount) || amount <= 0 || amount > maxAmount) return fail(res, 400, "Choose a recipient and a valid positive amount");
    try {
        const result = await db.transaction(async (tx) => {
            const [group] = await tx.select({ id: groups.id }).from(groups)
                .where(and(eq(groups.id, groupId), isNull(groups.archivedAt))).for("update");
            if (!group || !await findGroup(tx, groupId, payer)) return { status: 404, message: "Group not found" };
            const [recipient] = await tx.select({ id: groupMembers.id }).from(groupMembers)
                .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, paidTo)));
            if (!recipient) return { status: 400, message: "The recipient must be a group member" };

            const debts = await tx.select({ paidBy: expenses.paidBy, amount: expenseSplits.amount }).from(expenses)
                .innerJoin(expenseSplits, eq(expenseSplits.expenseId, expenses.id))
                .where(and(eq(expenses.groupId, groupId), or(
                    and(eq(expenses.paidBy, paidTo), eq(expenseSplits.userId, payer)),
                    and(eq(expenses.paidBy, payer), eq(expenseSplits.userId, paidTo)),
                )));
            const payments = await tx.select({ paidBy: repayments.paidBy, amount: repayments.amount }).from(repayments)
                .where(and(eq(repayments.groupId, groupId), or(
                    and(eq(repayments.paidBy, payer), eq(repayments.paidTo, paidTo)),
                    and(eq(repayments.paidBy, paidTo), eq(repayments.paidTo, payer)),
                )));
            const owed = debts.reduce((sum, row) => sum + (row.paidBy === paidTo ? row.amount : -row.amount), 0)
                + payments.reduce((sum, row) => sum + (row.paidBy === payer ? -row.amount : row.amount), 0);
            if (amount > owed) return { status: 409, message: "The payment exceeds your current balance with this member" };

            const [repayment] = await tx.insert(repayments).values({ groupId, paidBy: payer, paidTo, amount }).returning();
            return { repayment };
        });
        if (result.status) return fail(res, result.status, result.message);
        return res.status(201).json(result);
    } catch (error) {
        console.error("Record repayment error:", error?.cause?.code ?? error?.code ?? error?.name);
        return fail(res, 500, "Could not record the payment");
    }
}

module.exports = { getGroupDetails, saveExpense, deleteExpense, recordRepayment };
