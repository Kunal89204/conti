const { sql } = require("drizzle-orm");
const { check, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar } = require("drizzle-orm/pg-core");
const { groups } = require("./groups.schema");
const { users } = require("./user.schema");

const expenseSplitType = pgEnum("expense_split_type", ["equal", "exact"]);

const expenses = pgTable("expenses", {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id").notNull().references(() => groups.id),
    title: varchar("title", { length: 150 }).notNull(),
    description: text("description"),
    amount: integer("amount").notNull(),
    paidBy: integer("paid_by").notNull().references(() => users.id),
    splitType: expenseSplitType("split_type").notNull(),
    createdBy: integer("created_by").notNull().references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("expenses_group_created_idx").on(table.groupId, table.createdAt),
    check("expenses_positive_amount", sql`${table.amount} > 0`),
]);

const expenseSplits = pgTable("expense_splits", {
    id: uuid("id").defaultRandom().primaryKey(),
    expenseId: uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id),
    amount: integer("amount").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    uniqueIndex("expense_splits_expense_user_unique").on(table.expenseId, table.userId),
    check("expense_splits_nonnegative_amount", sql`${table.amount} >= 0`),
]);

module.exports = { expenseSplitType, expenses, expenseSplits };
