const {
    pgTable,
    pgEnum,
    uuid,
    integer,
    varchar,
    text,
    timestamp,
} = require("drizzle-orm/pg-core");

const { users } = require("./user.schema");

// Enums
const groupRoleEnum = pgEnum("group_role", [
    "admin",
    "member",
]);

// Groups
const groups = pgTable("groups", {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),

    // Invitation
    inviteCodeHash: varchar("invite_code", { length: 128 })
        .notNull()
        .unique(),

    createdBy: integer("created_by")
        .notNull()
        .references(() => users.id),

    createdAt: timestamp("created_at", {
        withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
        withTimezone: true,
    }).defaultNow().notNull(),

    archivedAt: timestamp("archived_at", {
        withTimezone: true,
    }),
});


module.exports = {
    groups,
    groupRoleEnum,
};