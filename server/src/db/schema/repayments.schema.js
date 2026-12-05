const { sql } = require("drizzle-orm");
const { check, index, integer, pgTable, timestamp, uuid } = require("drizzle-orm/pg-core");
const { groups } = require("./groups.schema");
const { users } = require("./user.schema");

const repayments = pgTable("repayments", {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id").notNull().references(() => groups.id),
    paidBy: integer("paid_by").notNull().references(() => users.id),
    paidTo: integer("paid_to").notNull().references(() => users.id),
    amount: integer("amount").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("repayments_group_created_idx").on(table.groupId, table.createdAt),
    check("repayments_positive_amount", sql`${table.amount} > 0`),
    check("repayments_distinct_people", sql`${table.paidBy} <> ${table.paidTo}`),
]);

module.exports = { repayments };
