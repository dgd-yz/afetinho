import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  date,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export type GameSettings = {
  reminderTimes: string[]; // "HH:MM" no fuso da turma
  showInboxCount: boolean;
  showLeaderboard: boolean;
  allowWeekend: boolean;
};

export const DEFAULT_SETTINGS: GameSettings = {
  reminderTimes: ["07:00", "12:30", "19:30"],
  showInboxCount: true,
  showLeaderboard: true,
  allowWeekend: true,
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    role: text("role", { enum: ["student", "admin"] }).notNull().default("student"),
    name: text("name").notNull(),
    nickname: text("nickname"),
    // HMAC-SHA256(CPF) — nunca guardamos o CPF em texto puro
    cpfHash: text("cpf_hash").unique(),
    cpfMasked: text("cpf_masked"),
    username: text("username").unique(),
    // null = a senha é o próprio CPF
    passwordHash: text("password_hash"),
    avatar: text("avatar").notNull().default("🦊"),
    color: text("color").notNull().default("#FFC93C"),
    active: boolean("active").notNull().default(true),
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    drawSeenAt: timestamp("draw_seen_at", { withTimezone: true }),
    pwaInstalledAt: timestamp("pwa_installed_at", { withTimezone: true }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 do token do cookie
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const games = pgTable("games", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  status: text("status", { enum: ["setup", "active", "revealed"] }).notNull().default("setup"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  extraLimit: integer("extra_limit").notNull().default(2),
  settings: jsonb("settings").$type<GameSettings>().notNull().default(DEFAULT_SETTINGS),
  drawnAt: timestamp("drawn_at", { withTimezone: true }),
  startedAt: timestamp("started_at", { withTimezone: true }),
  revealedAt: timestamp("revealed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assignments = pgTable(
  "assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    giverId: uuid("giver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    receiverId: uuid("receiver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("assign_giver_uq").on(t.gameId, t.giverId),
    uniqueIndex("assign_receiver_uq").on(t.gameId, t.receiverId),
  ],
);

export const drawRestrictions = pgTable("draw_restrictions", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  aId: uuid("a_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  bId: uuid("b_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const daysOff = pgTable(
  "days_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    reason: text("reason"),
  },
  (t) => [uniqueIndex("days_off_uq").on(t.gameId, t.day)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    // "teacher": cartinha do professor para um aluno (uma por aluno). A coluna é texto puro: não precisa de migração.
    kind: text("kind", { enum: ["daily", "extra", "teacher"] }).notNull(),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Só para cartinhas diárias (as Coringa ficam com null)
    day: date("day"),
    body: text("body").notNull(),
    paper: text("paper").notNull().default("pautado"),
    stickers: jsonb("stickers").$type<string[]>().notNull().default([]),
    gift: text("gift"),
    seal: text("seal"),
    channel: text("channel", { enum: ["site", "paper"] }).notNull().default("site"),
    late: boolean("late").notNull().default(false),
    flagged: boolean("flagged").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    reaction: text("reaction"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // NULLs são distintos no Postgres: Coringas (day null) não colidem
    uniqueIndex("messages_daily_uq").on(t.gameId, t.senderId, t.day),
    index("messages_recipient_idx").on(t.gameId, t.recipientId),
  ],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["image", "video", "audio", "doodle", "paper"] }).notNull(),
    status: text("status", { enum: ["processing", "ready", "failed"] }).notNull(),
    path: text("path").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull().default(0),
    durationSec: integer("duration_sec"),
    thumbPath: text("thumb_path"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attachments_message_idx").on(t.messageId)],
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  failures: integer("failures").notNull().default(0),
  lastOkAt: timestamp("last_ok_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notificationLog = pgTable("notification_log", {
  slot: text("slot").primaryKey(), // ex.: "2026-12-07 07:00" — garante envio único
  sentCount: integer("sent_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Attachment = typeof attachments.$inferSelect;
