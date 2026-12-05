const {
    pgTable,
    uuid,
    integer,
    timestamp,
    uniqueIndex,
} = require("drizzle-orm/pg-core");

const { groups, groupRoleEnum } = require("./groups.schema");
const { users } = require("./user.schema");

const groupMembers = pgTable("group_members", {
    id: uuid("id").defaultRandom().primaryKey(),

    groupId: uuid("group_id")
        .notNull()
        .references(() => groups.id),

    userId: integer("user_id")
        .notNull()
        .references(() => users.id),

    role: groupRoleEnum("role")
        .notNull()
        .default("member"),

    joinedAt: timestamp("joined_at", {
        withTimezone: true,
    }).defaultNow().notNull(),

}, (table) => [
    uniqueIndex("group_member_unique")
        .on(table.groupId, table.userId),
]);

module.exports = { groupMembers };