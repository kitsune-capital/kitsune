import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const gtdApplications = sqliteTable("gtd_applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  xHandle: text("x_handle").notNull(),
  walletAddress: text("wallet_address").notNull().unique(),
  followedProject: integer("followed_project", { mode: "boolean" })
    .notNull()
    .default(true),
  followedOwner: integer("followed_owner", { mode: "boolean" })
    .notNull()
    .default(true),
  likedRetweetedProject: integer("liked_retweeted_project", {
    mode: "boolean",
  })
    .notNull()
    .default(true),
  likedRetweetedOwner: integer("liked_retweeted_owner", { mode: "boolean" })
    .notNull()
    .default(true),
  commentedProject: integer("commented_project", { mode: "boolean" })
    .notNull()
    .default(true),
  commentedOwner: integer("commented_owner", { mode: "boolean" })
    .notNull()
    .default(true),
  projectReplyUrl: text("project_reply_url").notNull().default(""),
  ownerReplyUrl: text("owner_reply_url").notNull().default(""),
  tasksDone: text("tasks_done").notNull().default("[]"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** Claims from the puzzle path — kept fully separate from GTD applications. */
export const puzzleClaims = sqliteTable("puzzle_claims", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  xHandle: text("x_handle").notNull(),
  walletAddress: text("wallet_address").notNull().unique(),
  tasksDone: text("tasks_done").notNull().default("[]"),
  projectReplyUrl: text("project_reply_url").notNull().default(""),
  ownerReplyUrl: text("owner_reply_url").notNull().default(""),
  puzzlesSolved: integer("puzzles_solved").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** X tasks shown on both claim forms. Editable from the admin panel. */
export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  cta: text("cta").notNull().default("Open"),
  href: text("href").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

/** Puzzle questions. Answers live only server-side / in the admin panel. */
export const puzzles = sqliteTable("puzzles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  prompt: text("prompt").notNull(),
  hint: text("hint").notNull().default(""),
  answer: text("answer").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

/** Key/value settings: pause flags, puzzle spot limit, admin credentials. */
export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
