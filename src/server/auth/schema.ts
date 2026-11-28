import { sql } from "drizzle-orm";
import { bigint, check, index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    email: text("email").notNull().unique(),
    displayName: text("display_name").notNull(),
    // Null for accounts that only ever sign in with Google or Facebook.
    passwordHash: text("password_hash"),
    role: text("role", { enum: ["seller", "admin"] }).notNull().default("seller"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("users_email_check", sql`${t.email} = lower(${t.email}) and char_length(${t.email}) <= 254`),
    check("users_display_name_check", sql`char_length(${t.displayName}) between 2 and 40`),
    check("users_role_check", sql`${t.role} in ('seller', 'admin')`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("sessions_user_idx").on(t.userId),
    check("sessions_id_check", sql`${t.id} ~ '^[0-9a-f]{64}$'`),
  ],
);

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    provider: text("provider", { enum: ["google", "facebook"] }).notNull(),
    providerUserId: text("provider_user_id").notNull(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerUserId] }),
    index("oauth_accounts_user_idx").on(t.userId),
    check("oauth_accounts_provider_check", sql`${t.provider} in ('google', 'facebook')`),
    check("oauth_accounts_provider_user_id_check", sql`char_length(${t.providerUserId}) between 1 and 255`),
  ],
);

export const authThrottle = pgTable("auth_throttle", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});
