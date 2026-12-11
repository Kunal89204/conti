const {
    pgTable,
    serial,
    varchar,
    timestamp,
} = require("drizzle-orm/pg-core");

const users = pgTable("users", {
    id: serial("id").primaryKey(),

    firstName: varchar("firstName", { length: 255 }).notNull(),
    lastName: varchar("lastName", { length: 255 }).notNull(),

    email: varchar("email", { length: 255 }).unique(),
    username: varchar("username", { length: 32 })
        .notNull()
        .unique(),

    password: varchar("password", { length: 255 }).notNull(),

    createdAt: timestamp("created_at").defaultNow(),
});

module.exports = {users}