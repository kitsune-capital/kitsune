import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, count, eq } from "drizzle-orm";
import * as schema from "./schema";

type Db = ReturnType<Ctx["db"]>;

/* ---------------- Shared validators ---------------- */

const xHandleField = z
  .string()
  .trim()
  .min(1, "Enter your X handle")
  .max(30, "X handle is too long")
  .transform((v) => (v.startsWith("@") ? v : `@${v}`))
  .refine((v) => /^@[A-Za-z0-9_]{1,29}$/.test(v), {
    message: "Enter a valid X handle (letters, numbers, underscores)",
  });

const walletField = z
  .string()
  .trim()
  .regex(/^0x[a-fA-F0-9]{40}$/, "Enter a valid EVM wallet address (0x…)");

const xReplyUrl = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Paste the link to your reply on the ${label}`)
    .max(300, "That link is too long")
    .url("That doesn't look like a link — paste the full reply URL")
    .refine(
      (v) =>
        /^https:\/\/(www\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+/.test(v),
      {
        message: `That doesn't look like an X reply link — open your reply on the ${label}, tap Share → Copy link, and paste it here`,
      },
    );

const claimFields = {
  xHandle: xHandleField,
  walletAddress: walletField,
  tasksDone: z.array(z.string().trim().min(1).max(80)).max(50),
  projectReplyUrl: xReplyUrl("project post"),
  ownerReplyUrl: xReplyUrl("owner post"),
};

/* ---------------- Settings & seeding ---------------- */

const DEFAULT_PUZZLE_SPOT_LIMIT = 500;

async function getSetting(db: Db, key: string): Promise<string | null> {
  const rows = await db
    .select({ value: schema.siteSettings.value })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, key))
    .limit(1);
  return rows[0]?.value ?? null;
}

async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db
    .insert(schema.siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: schema.siteSettings.key,
      set: { value },
    });
}

async function getBoolSetting(
  db: Db,
  key: string,
  fallback: boolean,
): Promise<boolean> {
  const v = await getSetting(db, key);
  if (v === null) return fallback;
  return v === "1";
}

async function getPuzzleSpotLimit(db: Db): Promise<number> {
  const v = await getSetting(db, "puzzle_spot_limit");
  const n = v === null ? NaN : Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_PUZZLE_SPOT_LIMIT;
}

const DEFAULT_TASKS: Array<{
  key: string;
  label: string;
  cta: string;
  href: string;
}> = [
  {
    key: "followedProject",
    label: "Follow @Kitsune_Capital on X",
    cta: "Follow",
    href: "https://x.com/Kitsune_Capital",
  },
  {
    key: "followedOwner",
    label: "Follow @platform_360 on X",
    cta: "Follow",
    href: "https://x.com/platform_360",
  },
  {
    key: "likedRetweetedProject",
    label: "Like & retweet the project post",
    cta: "Open post",
    href: "https://x.com/Kitsune_Capital/status/2129632759962644750",
  },
  {
    key: "likedRetweetedOwner",
    label: "Like & retweet the owner post",
    cta: "Open post",
    href: "https://x.com/platform_360/status/2129634099329651013",
  },
  {
    key: "commentedProject",
    label: "Comment something bullish on the project post",
    cta: "Comment",
    href: "https://x.com/Kitsune_Capital/status/2129632759962644750",
  },
  {
    key: "commentedOwner",
    label: "Comment something bullish on the owner post",
    cta: "Comment",
    href: "https://x.com/platform_360/status/2129634099329651013",
  },
];

const DEFAULT_PUZZLES: Array<{ prompt: string; hint: string; answer: string }> =
  [
    {
      prompt:
        "The fox ticker prints: 2, 6, 12, 20, 30, … What is the next number?",
      hint: "Look at how the gaps between the numbers grow.",
      answer: "42",
    },
    {
      prompt:
        "Unscramble these letters to name the fox spirit: T K S N U I E",
      hint: "It's hiding in the collection's own name.",
      answer: "kitsune",
    },
    {
      prompt:
        "A fox buys a token at $2.50. The price pumps 20%, then dumps 20%. What is the final price, in dollars?",
      hint: "Percentages don't cancel out — work it through step by step.",
      answer: "2.40",
    },
    {
      prompt:
        "Of the 3,333 foxes: 33 are Legendary, 300 are Epic, 667 are Rare and 1,000 are Uncommon. How many are Common?",
      hint: "Add the four tiers together, then subtract from 3,333.",
      answer: "1333",
    },
    {
      prompt:
        "A chart starts at 100. The candles alternate: green +5, red −2, green +5, red −2… After 10 candles, what is the price?",
      hint: "Group the candles into green + red pairs first.",
      answer: "115",
    },
  ];

/** Seeds the default tasks and puzzles the first time they are needed. */
async function ensureSeeded(db: Db): Promise<void> {
  const taskCount = await db.select({ value: count() }).from(schema.tasks);
  if ((taskCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.tasks).values(
      DEFAULT_TASKS.map((t, i) => ({ ...t, sortOrder: i, enabled: true })),
    );
  }
  const puzzleCount = await db
    .select({ value: count() })
    .from(schema.puzzles);
  if ((puzzleCount[0]?.value ?? 0) === 0) {
    await db.insert(schema.puzzles).values(
      DEFAULT_PUZZLES.map((p, i) => ({ ...p, sortOrder: i, enabled: true })),
    );
  }
}

async function enabledTasks(db: Db) {
  return db
    .select()
    .from(schema.tasks)
    .where(eq(schema.tasks.enabled, true))
    .orderBy(asc(schema.tasks.sortOrder), asc(schema.tasks.id));
}

async function enabledPuzzles(db: Db) {
  return db
    .select()
    .from(schema.puzzles)
    .where(eq(schema.puzzles.enabled, true))
    .orderBy(asc(schema.puzzles.sortOrder), asc(schema.puzzles.id));
}

async function assertTasksDone(
  db: Db,
  tasksDone: string[],
): Promise<string[]> {
  const required = await enabledTasks(db);
  const done = new Set(tasksDone);
  const missing = required.filter((t) => !done.has(t.key));
  if (missing.length > 0) {
    throw new Error(
      `Not all X tasks are confirmed — still missing: ${missing
        .map((t) => t.label)
        .join("; ")}.`,
    );
  }
  return required.map((t) => t.key);
}

/* ---------------- Puzzle answer checking (strict) ---------------- */

function normalizeAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ").replace(/^\$/, "");
}

function answerMatches(expected: string, given: string): boolean {
  const e = normalizeAnswer(expected);
  const g = normalizeAnswer(given);
  if (e === g) return true;
  // Numeric answers accept equivalent forms: "2.4" == "2.40", "1,333" == "1333".
  const en = Number.parseFloat(e.replace(/,/g, ""));
  const gn = Number.parseFloat(g.replace(/,/g, ""));
  if (Number.isFinite(en) && Number.isFinite(gn)) {
    return Math.abs(en - gn) < 0.001 && /^[\d.,\s]+$/.test(g);
  }
  return false;
}

/* ---------------- Admin auth ---------------- */

async function hashSecret(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`kitsune-capital::${value}`),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function createSession(db: Db): Promise<string> {
  const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(
    /-/g,
    "",
  );
  await setSetting(db, "admin_session_token", token);
  await setSetting(
    db,
    "admin_session_expires",
    String(Date.now() + 7 * 24 * 60 * 60 * 1000),
  );
  return token;
}

async function requireAdmin(db: Db, token: string): Promise<void> {
  const stored = await getSetting(db, "admin_session_token");
  const expiresRaw = await getSetting(db, "admin_session_expires");
  const expires = expiresRaw === null ? 0 : Number.parseInt(expiresRaw, 10);
  if (
    !stored ||
    stored !== token ||
    !Number.isFinite(expires) ||
    expires < Date.now()
  ) {
    throw new Error("Admin session expired — please log in again.");
  }
}

/* ---------------- Response schemas ---------------- */

const statsResponse = z.object({
  totalApplications: z.number(),
});

const submitResponse = z.object({
  ok: z.literal(true),
  id: z.number(),
  totalApplications: z.number(),
});

const publicTask = z.object({
  id: z.number(),
  key: z.string(),
  label: z.string(),
  cta: z.string(),
  href: z.string(),
});

const publicPuzzle = z.object({
  id: z.number(),
  prompt: z.string(),
  hint: z.string(),
});

const publicConfigResponse = z.object({
  totalApplications: z.number(),
  puzzleClaims: z.number(),
  puzzleSpotLimit: z.number(),
  puzzleSpotsLeft: z.number(),
  gtdOpen: z.boolean(),
  puzzleOpen: z.boolean(),
  tasks: z.array(publicTask),
  puzzles: z.array(publicPuzzle),
});

const checkAnswerResponse = z.object({ correct: z.boolean() });

const puzzleClaimResponse = z.object({
  ok: z.literal(true),
  id: z.number(),
  totalClaims: z.number(),
  spotsLeft: z.number(),
});

const adminStatusResponse = z.object({ hasPassword: z.boolean() });

const adminLoginResponse = z.object({ token: z.string() });

const okResponse = z.object({ ok: z.literal(true) });

const adminSubmission = z.object({
  id: z.number(),
  xHandle: z.string(),
  walletAddress: z.string(),
  tasksDone: z.array(z.string()),
  projectReplyUrl: z.string(),
  ownerReplyUrl: z.string(),
  createdAt: z.string(),
});

const adminClaim = adminSubmission.extend({ puzzlesSolved: z.number() });

const adminTaskRow = z.object({
  id: z.number(),
  key: z.string(),
  label: z.string(),
  cta: z.string(),
  href: z.string(),
  sortOrder: z.number(),
  enabled: z.boolean(),
});

const adminPuzzleRow = z.object({
  id: z.number(),
  prompt: z.string(),
  hint: z.string(),
  answer: z.string(),
  sortOrder: z.number(),
  enabled: z.boolean(),
});

const adminDataResponse = z.object({
  applications: z.array(adminSubmission),
  claims: z.array(adminClaim),
  tasks: z.array(adminTaskRow),
  puzzles: z.array(adminPuzzleRow),
  settings: z.object({
    gtdOpen: z.boolean(),
    puzzleOpen: z.boolean(),
    puzzleSpotLimit: z.number(),
  }),
});

function parseTasksDone(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

/* ---------------- Actions ---------------- */

export const Actions = {
  getStats: defineAction({
    description:
      "Returns the total number of GTD applications submitted so far.",
    request: z.object({}),
    response: statsResponse,
    async handler(ctx): Promise<z.infer<typeof statsResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select({ value: count() })
        .from(schema.gtdApplications);
      return { totalApplications: rows[0]?.value ?? 0 };
    },
  }),

  getPublicConfig: defineAction({
    description:
      "Returns everything the public page needs: application and puzzle-claim counts, whether each form is open, the puzzle GTD spot limit and spots left, the current X task list, and the puzzle questions (never the answers).",
    request: z.object({}),
    response: publicConfigResponse,
    async handler(ctx): Promise<z.infer<typeof publicConfigResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSeeded(db);
      const [
        apps,
        claims,
        taskRows,
        puzzleRows,
        spotLimit,
        gtdOpen,
        puzzleOpen,
      ] = await Promise.all([
        db.select({ value: count() }).from(schema.gtdApplications),
        db.select({ value: count() }).from(schema.puzzleClaims),
        enabledTasks(db),
        enabledPuzzles(db),
        getPuzzleSpotLimit(db),
        getBoolSetting(db, "gtd_open", true),
        getBoolSetting(db, "puzzle_open", true),
      ]);
      const claimCount = claims[0]?.value ?? 0;
      return {
        totalApplications: apps[0]?.value ?? 0,
        puzzleClaims: claimCount,
        puzzleSpotLimit: spotLimit,
        puzzleSpotsLeft: Math.max(0, spotLimit - claimCount),
        gtdOpen,
        puzzleOpen,
        tasks: taskRows.map((t) => ({
          id: t.id,
          key: t.key,
          label: t.label,
          cta: t.cta,
          href: t.href,
        })),
        puzzles: puzzleRows.map((p) => ({
          id: p.id,
          prompt: p.prompt,
          hint: p.hint,
        })),
      };
    },
  }),

  checkPuzzleAnswer: defineAction({
    description:
      "Checks one puzzle answer server-side (strict match; numeric equivalents like 2.4 vs 2.40 accepted). Returns only whether it is correct — never the answer.",
    request: z.object({
      puzzleId: z.number().int().positive(),
      answer: z.string().trim().min(1).max(200),
    }),
    response: checkAnswerResponse,
    async handler(ctx, args): Promise<z.infer<typeof checkAnswerResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSeeded(db);
      const rows = await db
        .select({ answer: schema.puzzles.answer })
        .from(schema.puzzles)
        .where(eq(schema.puzzles.id, args.puzzleId))
        .limit(1);
      const puzzle = rows[0];
      if (!puzzle) throw new Error("That puzzle no longer exists.");
      return { correct: answerMatches(puzzle.answer, args.answer) };
    },
  }),

  submitApplication: defineAction({
    description:
      "Submits one GTD (guaranteed mint spot) application: X handle, wallet address, the keys of all completed X tasks, and the links to the applicant's bullish reply comments on both posts. Rejects duplicate wallets and submissions while the form is paused.",
    request: z.object(claimFields),
    response: submitResponse,
    async handler(ctx, args): Promise<z.infer<typeof submitResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSeeded(db);
      if (!(await getBoolSetting(db, "gtd_open", true))) {
        throw new Error(
          "GTD applications are paused right now — follow @Kitsune_Capital on X for the reopen announcement.",
        );
      }
      const requiredKeys = await assertTasksDone(db, args.tasksDone);
      const wallet = args.walletAddress.toLowerCase();

      const existing = await db
        .select({ id: schema.gtdApplications.id })
        .from(schema.gtdApplications)
        .where(eq(schema.gtdApplications.walletAddress, wallet))
        .limit(1);
      if (existing.length > 0) {
        throw new Error(
          "This wallet address has already applied for a GTD spot.",
        );
      }

      const done = new Set(requiredKeys);
      const inserted = await db
        .insert(schema.gtdApplications)
        .values({
          xHandle: args.xHandle,
          walletAddress: wallet,
          followedProject: done.has("followedProject"),
          followedOwner: done.has("followedOwner"),
          likedRetweetedProject: done.has("likedRetweetedProject"),
          likedRetweetedOwner: done.has("likedRetweetedOwner"),
          commentedProject: done.has("commentedProject"),
          commentedOwner: done.has("commentedOwner"),
          projectReplyUrl: args.projectReplyUrl,
          ownerReplyUrl: args.ownerReplyUrl,
          tasksDone: JSON.stringify(requiredKeys),
        })
        .returning({ id: schema.gtdApplications.id });
      const row = inserted[0];
      if (!row) throw new Error("Application failed to save — try again.");

      const totals = await db
        .select({ value: count() })
        .from(schema.gtdApplications);

      ctx.invalidateQueries();
      return {
        ok: true as const,
        id: row.id,
        totalApplications: totals[0]?.value ?? 0,
      };
    },
  }),

  submitPuzzleClaim: defineAction({
    description:
      "Submits a puzzle-path GTD claim, stored separately from regular applications. The server re-verifies every puzzle answer strictly, requires all X tasks, enforces the puzzle spot limit (first come, first served), and rejects duplicate wallets.",
    request: z.object({
      ...claimFields,
      answers: z
        .array(
          z.object({
            puzzleId: z.number().int().positive(),
            answer: z.string().trim().min(1).max(200),
          }),
        )
        .min(1)
        .max(50),
    }),
    response: puzzleClaimResponse,
    async handler(ctx, args): Promise<z.infer<typeof puzzleClaimResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSeeded(db);
      if (!(await getBoolSetting(db, "puzzle_open", true))) {
        throw new Error(
          "Puzzle GTD claims are paused right now — follow @Kitsune_Capital on X for the reopen announcement.",
        );
      }

      const spotLimit = await getPuzzleSpotLimit(db);
      const claimRows = await db
        .select({ value: count() })
        .from(schema.puzzleClaims);
      const claimCount = claimRows[0]?.value ?? 0;
      if (claimCount >= spotLimit) {
        throw new Error(
          `All ${spotLimit} puzzle GTD spots have been claimed. The regular GTD application below is still open.`,
        );
      }

      // Strict re-verification of every enabled puzzle, server-side.
      const puzzleRows = await enabledPuzzles(db);
      if (puzzleRows.length === 0) {
        throw new Error("No puzzles are live right now — check back soon.");
      }
      const given = new Map(args.answers.map((a) => [a.puzzleId, a.answer]));
      const unsolved = puzzleRows.filter((p) => {
        const attempt = given.get(p.id);
        return attempt === undefined || !answerMatches(p.answer, attempt);
      });
      if (unsolved.length > 0) {
        throw new Error(
          `${unsolved.length} puzzle answer${unsolved.length === 1 ? " is" : "s are"} not correct yet — every puzzle must be solved to claim a spot.`,
        );
      }

      const requiredKeys = await assertTasksDone(db, args.tasksDone);
      const wallet = args.walletAddress.toLowerCase();

      const existing = await db
        .select({ id: schema.puzzleClaims.id })
        .from(schema.puzzleClaims)
        .where(eq(schema.puzzleClaims.walletAddress, wallet))
        .limit(1);
      if (existing.length > 0) {
        throw new Error(
          "This wallet has already claimed a puzzle GTD spot — one per fox.",
        );
      }

      const inserted = await db
        .insert(schema.puzzleClaims)
        .values({
          xHandle: args.xHandle,
          walletAddress: wallet,
          tasksDone: JSON.stringify(requiredKeys),
          projectReplyUrl: args.projectReplyUrl,
          ownerReplyUrl: args.ownerReplyUrl,
          puzzlesSolved: puzzleRows.length,
        })
        .returning({ id: schema.puzzleClaims.id });
      const row = inserted[0];
      if (!row) throw new Error("Claim failed to save — try again.");

      const totals = await db
        .select({ value: count() })
        .from(schema.puzzleClaims);
      const totalClaims = totals[0]?.value ?? 0;

      ctx.invalidateQueries();
      return {
        ok: true as const,
        id: row.id,
        totalClaims,
        spotsLeft: Math.max(0, spotLimit - totalClaims),
      };
    },
  }),

  /* ---------------- Admin ---------------- */

  adminStatus: defineAction({
    description:
      "Reports whether an admin password has been set for the admin panel yet.",
    request: z.object({}),
    response: adminStatusResponse,
    async handler(ctx): Promise<z.infer<typeof adminStatusResponse>> {
      const db = ctx.db<typeof schema>();
      const hash = await getSetting(db, "admin_password_hash");
      return { hasPassword: hash !== null && hash.length > 0 };
    },
  }),

  adminSetup: defineAction({
    description:
      "First-run admin setup: creates the admin password (only works while none is set) and returns an admin session token.",
    request: z.object({
      password: z
        .string()
        .min(8, "Use at least 8 characters for the admin password")
        .max(100),
    }),
    response: adminLoginResponse,
    async handler(ctx, args): Promise<z.infer<typeof adminLoginResponse>> {
      const db = ctx.db<typeof schema>();
      const existing = await getSetting(db, "admin_password_hash");
      if (existing) {
        throw new Error(
          "An admin password is already set — log in with it instead.",
        );
      }
      await setSetting(
        db,
        "admin_password_hash",
        await hashSecret(args.password),
      );
      const token = await createSession(db);
      return { token };
    },
  }),

  adminLogin: defineAction({
    description:
      "Logs the admin in with the admin password and returns a session token for the admin panel actions.",
    request: z.object({ password: z.string().min(1).max(100) }),
    response: adminLoginResponse,
    async handler(ctx, args): Promise<z.infer<typeof adminLoginResponse>> {
      const db = ctx.db<typeof schema>();
      const stored = await getSetting(db, "admin_password_hash");
      if (!stored) {
        throw new Error("No admin password is set yet — create one first.");
      }
      if ((await hashSecret(args.password)) !== stored) {
        throw new Error("Wrong admin password.");
      }
      const token = await createSession(db);
      return { token };
    },
  }),

  adminLogout: defineAction({
    description: "Ends the current admin session.",
    request: z.object({ token: z.string().min(1).max(200) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await setSetting(db, "admin_session_token", "");
      await setSetting(db, "admin_session_expires", "0");
      return { ok: true as const };
    },
  }),

  adminGetData: defineAction({
    description:
      "Admin only: returns all GTD applications, all puzzle claims, the full task list, the full puzzle list (with answers), and the current settings.",
    request: z.object({ token: z.string().min(1).max(200) }),
    response: adminDataResponse,
    async handler(ctx, args): Promise<z.infer<typeof adminDataResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await ensureSeeded(db);
      const [
        apps,
        claims,
        taskRows,
        puzzleRows,
        spotLimit,
        gtdOpen,
        puzzleOpen,
      ] = await Promise.all([
        db
          .select()
          .from(schema.gtdApplications)
          .orderBy(asc(schema.gtdApplications.id)),
        db
          .select()
          .from(schema.puzzleClaims)
          .orderBy(asc(schema.puzzleClaims.id)),
        db
          .select()
          .from(schema.tasks)
          .orderBy(asc(schema.tasks.sortOrder), asc(schema.tasks.id)),
        db
          .select()
          .from(schema.puzzles)
          .orderBy(asc(schema.puzzles.sortOrder), asc(schema.puzzles.id)),
        getPuzzleSpotLimit(db),
        getBoolSetting(db, "gtd_open", true),
        getBoolSetting(db, "puzzle_open", true),
      ]);
      return {
        applications: apps.map((a) => ({
          id: a.id,
          xHandle: a.xHandle,
          walletAddress: a.walletAddress,
          tasksDone: parseTasksDone(a.tasksDone),
          projectReplyUrl: a.projectReplyUrl,
          ownerReplyUrl: a.ownerReplyUrl,
          createdAt: a.createdAt.toISOString(),
        })),
        claims: claims.map((c) => ({
          id: c.id,
          xHandle: c.xHandle,
          walletAddress: c.walletAddress,
          tasksDone: parseTasksDone(c.tasksDone),
          projectReplyUrl: c.projectReplyUrl,
          ownerReplyUrl: c.ownerReplyUrl,
          puzzlesSolved: c.puzzlesSolved,
          createdAt: c.createdAt.toISOString(),
        })),
        tasks: taskRows.map((t) => ({
          id: t.id,
          key: t.key,
          label: t.label,
          cta: t.cta,
          href: t.href,
          sortOrder: t.sortOrder,
          enabled: t.enabled,
        })),
        puzzles: puzzleRows.map((p) => ({
          id: p.id,
          prompt: p.prompt,
          hint: p.hint,
          answer: p.answer,
          sortOrder: p.sortOrder,
          enabled: p.enabled,
        })),
        settings: { gtdOpen, puzzleOpen, puzzleSpotLimit: spotLimit },
      };
    },
  }),

  adminUpdateSettings: defineAction({
    description:
      "Admin only: pauses or resumes GTD applications and/or puzzle claims, and can change the puzzle GTD spot limit.",
    request: z.object({
      token: z.string().min(1).max(200),
      gtdOpen: z.boolean().optional(),
      puzzleOpen: z.boolean().optional(),
      puzzleSpotLimit: z.number().int().min(1).max(100000).optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      if (args.gtdOpen !== undefined) {
        await setSetting(db, "gtd_open", args.gtdOpen ? "1" : "0");
      }
      if (args.puzzleOpen !== undefined) {
        await setSetting(db, "puzzle_open", args.puzzleOpen ? "1" : "0");
      }
      if (args.puzzleSpotLimit !== undefined) {
        await setSetting(
          db,
          "puzzle_spot_limit",
          String(args.puzzleSpotLimit),
        );
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  adminSaveTask: defineAction({
    description:
      "Admin only: creates a new X task or updates an existing one (label, button text, link, enabled, order).",
    request: z.object({
      token: z.string().min(1).max(200),
      id: z.number().int().positive().optional(),
      label: z.string().trim().min(1).max(200),
      cta: z.string().trim().min(1).max(40),
      href: z.string().trim().url().max(500),
      enabled: z.boolean(),
      sortOrder: z.number().int().min(0).max(999),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await ensureSeeded(db);
      if (args.id !== undefined) {
        await db
          .update(schema.tasks)
          .set({
            label: args.label,
            cta: args.cta,
            href: args.href,
            enabled: args.enabled,
            sortOrder: args.sortOrder,
          })
          .where(eq(schema.tasks.id, args.id));
      } else {
        const slug =
          args.label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 40) || "task";
        const key = `${slug}-${crypto.randomUUID().slice(0, 6)}`;
        await db.insert(schema.tasks).values({
          key,
          label: args.label,
          cta: args.cta,
          href: args.href,
          enabled: args.enabled,
          sortOrder: args.sortOrder,
        });
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  adminDeleteTask: defineAction({
    description: "Admin only: deletes an X task from both claim forms.",
    request: z.object({
      token: z.string().min(1).max(200),
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await db.delete(schema.tasks).where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  adminSavePuzzle: defineAction({
    description:
      "Admin only: creates a new puzzle or updates an existing one (question, hint, answer, enabled, order).",
    request: z.object({
      token: z.string().min(1).max(200),
      id: z.number().int().positive().optional(),
      prompt: z.string().trim().min(1).max(1000),
      hint: z.string().trim().max(500),
      answer: z.string().trim().min(1).max(200),
      enabled: z.boolean(),
      sortOrder: z.number().int().min(0).max(999),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await ensureSeeded(db);
      if (args.id !== undefined) {
        await db
          .update(schema.puzzles)
          .set({
            prompt: args.prompt,
            hint: args.hint,
            answer: args.answer,
            enabled: args.enabled,
            sortOrder: args.sortOrder,
          })
          .where(eq(schema.puzzles.id, args.id));
      } else {
        await db.insert(schema.puzzles).values({
          prompt: args.prompt,
          hint: args.hint,
          answer: args.answer,
          enabled: args.enabled,
          sortOrder: args.sortOrder,
        });
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  adminDeletePuzzle: defineAction({
    description: "Admin only: deletes a puzzle.",
    request: z.object({
      token: z.string().min(1).max(200),
      id: z.number().int().positive(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      await db.delete(schema.puzzles).where(eq(schema.puzzles.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  adminChangePassword: defineAction({
    description:
      "Admin only: changes the admin password after confirming the current one.",
    request: z.object({
      token: z.string().min(1).max(200),
      currentPassword: z.string().min(1).max(100),
      newPassword: z
        .string()
        .min(8, "Use at least 8 characters for the admin password")
        .max(100),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await requireAdmin(db, args.token);
      const stored = await getSetting(db, "admin_password_hash");
      if (!stored || (await hashSecret(args.currentPassword)) !== stored) {
        throw new Error("Current password is wrong.");
      }
      await setSetting(
        db,
        "admin_password_hash",
        await hashSecret(args.newPassword),
      );
      return { ok: true as const };
    },
  }),
} satisfies ActionsModule;
