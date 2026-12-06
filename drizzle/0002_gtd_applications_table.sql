DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE gtd_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  x_handle TEXT NOT NULL,
  wallet_address TEXT NOT NULL UNIQUE,
  followed_project INTEGER NOT NULL DEFAULT 1,
  followed_owner INTEGER NOT NULL DEFAULT 1,
  liked_retweeted_project INTEGER NOT NULL DEFAULT 1,
  liked_retweeted_owner INTEGER NOT NULL DEFAULT 1,
  commented_project INTEGER NOT NULL DEFAULT 1,
  commented_owner INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
