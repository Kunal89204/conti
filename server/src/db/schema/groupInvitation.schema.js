const {
    pgTable,
    uuid,
    varchar,
    timestamp,
    integer,
} = require("drizzle-orm/pg-core");

const { users } = require("./user.schema");

const { groups } = require("./groups.schema");

// Group invitations
const groupInvitations = pgTable("group_invitations", {
    id: uuid("id").defaultRandom().primaryKey(),

    groupId: uuid("group_id")
        .notNull()
        .references(() => groups.id),

    codeHash: varchar("code_hash", {
        length: 128,
    }).notNull().unique(),

    createdBy: integer("created_by")
        .notNull()
        .references(() => users.id),

    invitedEmail: varchar("invited_email", {
        length: 255,
    }),

    maxUses: integer("max_uses").default(1),

    useCount: integer("use_count")
        .notNull()
        .default(0),

    expiresAt: timestamp("expires_at", {
        withTimezone: true,
    }),

    revokedAt: timestamp("revoked_at", {
        withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
        withTimezone: true,
    }).defaultNow().notNull(),
});

module.exports = { groupInvitations };
