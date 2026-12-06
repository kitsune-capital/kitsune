import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowLeft,
ArrowUpRight,
Brain,
Check,
Download,
ListChecks,
Lock,
LogOut,
PauseCircle,
PlayCircle,
Plus,
Save,
Settings as SettingsIcon,
Trash2,
Users,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type AdminData = ApiResponse<typeof api, "adminGetData">;
type AdminTask = AdminData["tasks"][number];
type AdminPuzzle = AdminData["puzzles"][number];
type AdminSubmission = AdminData["applications"][number];
type AdminClaim = AdminData["claims"][number];

const TOKEN_KEY = "kitsune-admin-token";

/* ---------------- CSV helpers ---------------- */

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function applicationsCsv(data: AdminData): Array<Array<string | number>> {
  return [
    ["id", "x_handle", "wallet_address", "tasks_done", "project_reply_url", "owner_reply_url", "submitted_at"],
    ...data.applications.map((a) => [
      a.id,
      a.xHandle,
      a.walletAddress,
      a.tasksDone.join(" | "),
      a.projectReplyUrl,
      a.ownerReplyUrl,
      a.createdAt,
    ]),
  ];
}

function claimsCsv(data: AdminData): Array<Array<string | number>> {
  return [
    ["id", "x_handle", "wallet_address", "puzzles_solved", "tasks_done", "project_reply_url", "owner_reply_url", "claimed_at"],
    ...data.claims.map((c) => [
      c.id,
      c.xHandle,
      c.walletAddress,
      c.puzzlesSolved,
      c.tasksDone.join(" | "),
      c.projectReplyUrl,
      c.ownerReplyUrl,
      c.createdAt,
    ]),
  ];
}

/* ---------------- Admin panel ---------------- */

type Tab = "gtd" | "puzzle" | "tasks" | "puzzles" | "settings";

export function AdminPanel({ onExit }: { onExit: () => void }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? window.localStorage.getItem(TOKEN_KEY)
      : null,
  );
  const [tab, setTab] = useState<Tab>("gtd");

  const status = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => api.adminStatus({}),
    enabled: !token,
  });

  const data = useQuery({
    queryKey: ["admin-data", token],
    queryFn: () => api.adminGetData({ token: token ?? "" }),
    enabled: !!token,
  });

  useEffect(() => {
    if (data.isError && token) {
      window.localStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }, [data.isError, token]);

  function handleAuthed(newToken: string) {
    window.localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
  }

  const logout = useMutation({
    mutationFn: async () => await api.adminLogout({ token: token ?? "" }),
    onSettled: () => {
      window.localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      void queryClient.removeQueries({ queryKey: ["admin-data"] });
    },
  });

  const admin = data.data;

  return (
    <div className="min-h-screen bg-[#0d1526] font-[family-name:var(--font-body)] text-[#f4ecd8]">
      <header className="sticky top-0 z-40 border-b-[3px] border-[#0a0f1e] bg-[#0d1526]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <p className="flex items-center gap-2 font-display text-sm tracking-wide sm:text-base">
            <Lock className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
            KITSUNE <span className="text-[#d9232e]">ADMIN</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="comic-frame-sm flex items-center gap-1.5 rounded-full bg-[#131f3a] px-4 py-2 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to site
            </button>
            {token ? (
              <button
                type="button"
                onClick={() => logout.mutate()}
                className="comic-frame-sm flex items-center gap-1.5 rounded-full bg-[#d9232e] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#b91c26]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {!token ? (
          <AdminGate
            hasPassword={status.data?.hasPassword ?? null}
            loading={status.isLoading}
            onAuthed={handleAuthed}
          />
        ) : data.isLoading || !admin ? (
          <p className="py-10 text-center text-sm font-semibold text-[#a8b2c8]">
            Loading the admin vault…
          </p>
        ) : (
          <>
            {/* Overview strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "GTD applications",
                  value: admin.applications.length.toLocaleString(),
                },
                {
                  label: "Puzzle claims",
                  value: admin.claims.length.toLocaleString(),
                },
                {
                  label: "Puzzle spots left",
                  value: Math.max(
                    0,
                    admin.settings.puzzleSpotLimit - admin.claims.length,
                  ).toLocaleString(),
                },
                {
                  label: "Forms status",
                  value:
                    admin.settings.gtdOpen && admin.settings.puzzleOpen
                      ? "Both open"
                      : !admin.settings.gtdOpen && !admin.settings.puzzleOpen
                        ? "Both paused"
                        : admin.settings.gtdOpen
                          ? "Puzzle paused"
                          : "GTD paused",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="comic-frame-sm rounded-2xl bg-[#131f3a] px-4 py-3.5 text-center"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a8b2c8]">
                    {s.label}
                  </p>
                  <p className="font-display mt-1 text-lg text-[#f4ecd8]">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div
              className="mt-7 flex flex-wrap gap-2"
              role="tablist"
              aria-label="Admin sections"
            >
              {(
                [
                  { id: "gtd", label: "GTD applications", icon: Users },
                  { id: "puzzle", label: "Puzzle claims", icon: Brain },
                  { id: "tasks", label: "X tasks", icon: ListChecks },
                  { id: "puzzles", label: "Puzzles", icon: Brain },
                  { id: "settings", label: "Settings", icon: SettingsIcon },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`comic-frame-sm flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                    tab === t.id
                      ? "bg-[#f2b234] text-[#0d1526]"
                      : "bg-[#131f3a] text-[#f4ecd8] hover:bg-[#1b2a4d]"
                  }`}
                >
                  <t.icon className="h-4 w-4" aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-6">
              {tab === "gtd" ? (
                <SubmissionsList
                  title="GTD applications"
                  emptyText="No GTD applications yet — they will land here the moment the first fox applies."
                  rows={admin.applications}
                  onDownload={() =>
                    downloadCsv("kitsune-gtd-applications.csv", applicationsCsv(admin))
                  }
                />
              ) : null}
              {tab === "puzzle" ? (
                <SubmissionsList
                  title="Puzzle GTD claims"
                  emptyText="No puzzle claims yet — solvers who crack every puzzle and finish the tasks will land here."
                  rows={admin.claims}
                  onDownload={() =>
                    downloadCsv("kitsune-puzzle-claims.csv", claimsCsv(admin))
                  }
                />
              ) : null}
              {tab === "tasks" && token ? (
                <TasksEditor token={token} tasks={admin.tasks} />
              ) : null}
              {tab === "puzzles" && token ? (
                <PuzzlesEditor token={token} puzzles={admin.puzzles} />
              ) : null}
              {tab === "settings" && token ? (
                <SettingsEditor token={token} data={admin} />
              ) : null}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/* ---------------- Login / first-run setup ---------------- */

function AdminGate({
  hasPassword,
  loading,
  onAuthed,
}: {
  hasPassword: boolean | null;
  loading: boolean;
  onAuthed: (token: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: async () => await api.adminLogin({ password }),
    onSuccess: (res) => onAuthed(res.token),
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Login failed."),
  });
  const setup = useMutation({
    mutationFn: async () => await api.adminSetup({ password }),
    onSuccess: (res) => onAuthed(res.token),
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Setup failed."),
  });

  const isSetup = hasPassword === false;

  function handleSubmit() {
    setError(null);
    if (isSetup) {
      if (password.length < 8) {
        setError("Use at least 8 characters for the admin password.");
        return;
      }
      if (password !== confirm) {
        setError("The two passwords don't match.");
        return;
      }
      setup.mutate();
    } else {
      login.mutate();
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="comic-frame rounded-3xl bg-[#f4ecd8] p-6 text-[#0d1526] sm:p-8">
        <span className="comic-frame-sm inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f2b234]">
          <Lock className="h-7 w-7 text-[#0d1526]" aria-hidden="true" />
        </span>
        <h1 className="font-display mt-4 text-2xl">
          {isSetup ? "SET UP ADMIN ACCESS" : "ADMIN LOGIN"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#3d4763]">
          {loading
            ? "Checking…"
            : isSetup
              ? "No admin password exists yet. Create one now — you'll use it to manage submissions, tasks, puzzles and the pause switches. Keep it somewhere safe; there's no email reset."
              : "Enter the admin password to manage submissions, tasks, puzzles and settings."}
        </p>
        <div className="mt-5 grid gap-4">
          <div>
            <label htmlFor="admin-password" className="text-sm font-semibold">
              {isSetup ? "Create admin password" : "Admin password"}
            </label>
            <input
              id="admin-password"
              {...FIELDS.adminLogin.password}
              {...FIELDS.adminSetup.password}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isSetup) handleSubmit();
              }}
              autoComplete={isSetup ? "new-password" : "current-password"}
              className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 text-base font-medium text-[#0d1526] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
            />
          </div>
          {isSetup ? (
            <div>
              <label htmlFor="admin-password-2" className="text-sm font-semibold">
                Repeat it
              </label>
              <input
                id="admin-password-2"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
                autoComplete="new-password"
                className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 text-base font-medium text-[#0d1526] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
              />
            </div>
          ) : null}
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border-2 border-[#d9232e] bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#a1121c]"
          >
            {error}
          </p>
        ) : null}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={login.isPending || setup.isPending || loading}
          className="comic-frame mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#d9232e] px-7 py-3.5 text-base font-bold text-white transition hover:bg-[#b91c26] disabled:cursor-wait disabled:opacity-70"
        >
          {login.isPending || setup.isPending
            ? "One moment…"
            : isSetup
              ? "Create password & enter"
              : "Log in"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- Submissions ---------------- */

function SubmissionsList({
  title,
  emptyText,
  rows,
  onDownload,
}: {
  title: string;
  emptyText: string;
  rows: Array<AdminSubmission | AdminClaim>;
  onDownload: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl">
          {title}{" "}
          <span className="text-[#f2b234]">({rows.length.toLocaleString()})</span>
        </h2>
        <button
          type="button"
          onClick={onDownload}
          disabled={rows.length === 0}
          className="comic-frame-sm flex items-center gap-2 rounded-full bg-[#19b8c4] px-4 py-2.5 text-sm font-bold text-[#0d1526] transition hover:bg-[#25cdd9] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download CSV
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="mt-5 rounded-2xl border-2 border-dashed border-[#2a3a5f] px-5 py-8 text-center text-sm leading-relaxed text-[#a8b2c8]">
          {emptyText}
        </p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-base">
                  #{row.id}{" "}
                  <a
                    href={`https://x.com/${row.xHandle.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#19b8c4] underline decoration-2 underline-offset-2"
                  >
                    {row.xHandle}
                  </a>
                </p>
                <p className="text-xs font-semibold text-[#a8b2c8]">
                  {new Date(row.createdAt).toLocaleString()}
                </p>
              </div>
              <p className="mt-1.5 break-all font-mono text-xs text-[#f4ecd8] sm:text-sm">
                {row.walletAddress}
              </p>
              {"puzzlesSolved" in row ? (
                <p className="mt-1.5 text-sm font-semibold text-[#f2b234]">
                  Solved {(row as AdminClaim).puzzlesSolved} puzzles
                </p>
              ) : null}
              <p className="mt-1.5 text-xs leading-relaxed text-[#a8b2c8]">
                Tasks confirmed:{" "}
                {row.tasksDone.length > 0
                  ? row.tasksDone.join(", ")
                  : "recorded before task tracking (legacy row)"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {row.projectReplyUrl ? (
                  <a
                    href={row.projectReplyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded-full bg-[#0d1526] px-3 py-1.5 text-xs font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
                  >
                    Project reply <ArrowUpRight className="h-3 w-3" />
                  </a>
                ) : null}
                {row.ownerReplyUrl ? (
                  <a
                    href={row.ownerReplyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded-full bg-[#0d1526] px-3 py-1.5 text-xs font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
                  >
                    Owner reply <ArrowUpRight className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Tasks editor ---------------- */

const inputCls =
  "w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#f2b234]";
const labelCls = "text-xs font-bold uppercase tracking-[0.14em] text-[#a8b2c8]";

function TaskRowEditor({
  token,
  task,
}: {
  token: string;
  task: AdminTask;
}) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState(task.label);
  const [cta, setCta] = useState(task.cta);
  const [href, setHref] = useState(task.href);
  const [enabled, setEnabled] = useState(task.enabled);
  const [sortOrder, setSortOrder] = useState(String(task.sortOrder));
  const [note, setNote] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () =>
      await api.adminSaveTask({
        token,
        id: task.id,
        label: label.trim(),
        cta: cta.trim(),
        href: href.trim(),
        enabled,
        sortOrder: Number.parseInt(sortOrder, 10) || 0,
      }),
    onSuccess: () => {
      setNote("Saved.");
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Save failed."),
  });
  const remove = useMutation({
    mutationFn: async () => await api.adminDeleteTask({ token, id: task.id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Delete failed."),
  });

  return (
    <li className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`task-label-${task.id}`} className={labelCls}>
            Task label
          </label>
          <input
            id={`task-label-${task.id}`}
            {...FIELDS.adminSaveTask.label}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={`${inputCls} mt-1`}
          />
        </div>
        <div>
          <label htmlFor={`task-cta-${task.id}`} className={labelCls}>
            Button text
          </label>
          <input
            id={`task-cta-${task.id}`}
            {...FIELDS.adminSaveTask.cta}
            value={cta}
            onChange={(e) => setCta(e.target.value)}
            className={`${inputCls} mt-1`}
          />
        </div>
        <div>
          <label htmlFor={`task-order-${task.id}`} className={labelCls}>
            Order
          </label>
          <input
            id={`task-order-${task.id}`}
            {...FIELDS.adminSaveTask.sortOrder}
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className={`${inputCls} mt-1`}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`task-href-${task.id}`} className={labelCls}>
            Link (opens when the button is tapped)
          </label>
          <input
            id={`task-href-${task.id}`}
            {...FIELDS.adminSaveTask.href}
            value={href}
            onChange={(e) => setHref(e.target.value)}
            spellCheck={false}
            className={`${inputCls} mt-1`}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-5 w-5 cursor-pointer accent-[#19b8c4]"
          />
          Shown on the forms (required when on)
        </label>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => remove.mutate()}
          disabled={remove.isPending}
          className="flex items-center gap-1.5 rounded-full bg-[#0d1526] px-3.5 py-2 text-xs font-bold text-[#fda4af] transition hover:bg-[#1b2a4d] disabled:opacity-60"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="flex items-center gap-1.5 rounded-full bg-[#f2b234] px-4 py-2 text-xs font-bold text-[#0d1526] transition hover:bg-[#ffc94d] disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {save.isPending ? "Saving…" : "Save task"}
        </button>
      </div>
      {note ? (
        <p className="mt-2 text-xs font-semibold text-[#a8b2c8]">{note}</p>
      ) : null}
    </li>
  );
}

function TasksEditor({ token, tasks }: { token: string; tasks: AdminTask[] }) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [cta, setCta] = useState("Open");
  const [href, setHref] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: async () =>
      await api.adminSaveTask({
        token,
        label: label.trim(),
        cta: cta.trim() || "Open",
        href: href.trim(),
        enabled: true,
        sortOrder: tasks.length,
      }),
    onSuccess: () => {
      setLabel("");
      setCta("Open");
      setHref("");
      setNote("Task added — it now appears on both forms.");
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Could not add the task."),
  });

  return (
    <div>
      <h2 className="font-display text-xl">
        X tasks <span className="text-[#f2b234]">({tasks.length})</span>
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#a8b2c8]">
        These tasks appear on both the GTD application form and the puzzle
        claim form. Applicants must confirm every enabled task before they can
        submit. Changes go live immediately.
      </p>
      <ul className="mt-5 grid gap-3">
        {tasks.map((task) => (
          <TaskRowEditor key={task.id} token={token} task={task} />
        ))}
      </ul>

      <div className="comic-frame-sm mt-5 rounded-2xl bg-[#131f3a] p-4 sm:p-5">
        <p className="flex items-center gap-2 font-display text-base">
          <Plus className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
          ADD A TASK
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new-task-label" className={labelCls}>
              Task label
            </label>
            <input
              id="new-task-label"
              {...FIELDS.adminSaveTask.label}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Join the Kitsune Telegram"
              className={`${inputCls} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="new-task-cta" className={labelCls}>
              Button text
            </label>
            <input
              id="new-task-cta"
              {...FIELDS.adminSaveTask.cta}
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              placeholder="Open"
              className={`${inputCls} mt-1`}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-task-href" className={labelCls}>
              Link
            </label>
            <input
              id="new-task-href"
              {...FIELDS.adminSaveTask.href}
              value={href}
              onChange={(e) => setHref(e.target.value)}
              placeholder="https://…"
              spellCheck={false}
              className={`${inputCls} mt-1`}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setNote(null);
            setFormError(null);
            if (!label.trim() || !href.trim()) {
              setFormError("Give the task a label and a link first.");
              return;
            }
            add.mutate();
          }}
          disabled={add.isPending}
          className="comic-frame-sm mt-4 flex items-center gap-2 rounded-full bg-[#19b8c4] px-5 py-2.5 text-sm font-bold text-[#0d1526] transition hover:bg-[#25cdd9] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {add.isPending ? "Adding…" : "Add task"}
        </button>
        {formError ? (
          <p role="alert" className="mt-2 text-xs font-bold text-[#fda4af]">
            {formError}
          </p>
        ) : null}
        {note ? (
          <p className="mt-2 text-xs font-semibold text-[#a8b2c8]">{note}</p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Puzzles editor ---------------- */

function PuzzleRowEditor({
  token,
  puzzle,
}: {
  token: string;
  puzzle: AdminPuzzle;
}) {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState(puzzle.prompt);
  const [hint, setHint] = useState(puzzle.hint);
  const [answer, setAnswer] = useState(puzzle.answer);
  const [enabled, setEnabled] = useState(puzzle.enabled);
  const [sortOrder, setSortOrder] = useState(String(puzzle.sortOrder));
  const [note, setNote] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () =>
      await api.adminSavePuzzle({
        token,
        id: puzzle.id,
        prompt: prompt.trim(),
        hint: hint.trim(),
        answer: answer.trim(),
        enabled,
        sortOrder: Number.parseInt(sortOrder, 10) || 0,
      }),
    onSuccess: () => {
      setNote("Saved.");
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Save failed."),
  });
  const remove = useMutation({
    mutationFn: async () =>
      await api.adminDeletePuzzle({ token, id: puzzle.id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Delete failed."),
  });

  return (
    <li className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5">
      <div className="grid gap-3">
        <div>
          <label htmlFor={`puzzle-prompt-${puzzle.id}`} className={labelCls}>
            Question
          </label>
          <textarea
            id={`puzzle-prompt-${puzzle.id}`}
            {...FIELDS.adminSavePuzzle.prompt}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            className={`${inputCls} mt-1`}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`puzzle-answer-${puzzle.id}`} className={labelCls}>
              Correct answer (checked strictly)
            </label>
            <input
              id={`puzzle-answer-${puzzle.id}`}
              {...FIELDS.adminSavePuzzle.answer}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className={`${inputCls} mt-1`}
            />
          </div>
          <div>
            <label htmlFor={`puzzle-order-${puzzle.id}`} className={labelCls}>
              Order
            </label>
            <input
              id={`puzzle-order-${puzzle.id}`}
              {...FIELDS.adminSavePuzzle.sortOrder}
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className={`${inputCls} mt-1`}
            />
          </div>
        </div>
        <div>
          <label htmlFor={`puzzle-hint-${puzzle.id}`} className={labelCls}>
            Hint (optional)
          </label>
          <input
            id={`puzzle-hint-${puzzle.id}`}
            {...FIELDS.adminSavePuzzle.hint}
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            className={`${inputCls} mt-1`}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-5 w-5 cursor-pointer accent-[#19b8c4]"
          />
          Live on the site (must be solved when on)
        </label>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => remove.mutate()}
          disabled={remove.isPending}
          className="flex items-center gap-1.5 rounded-full bg-[#0d1526] px-3.5 py-2 text-xs font-bold text-[#fda4af] transition hover:bg-[#1b2a4d] disabled:opacity-60"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="flex items-center gap-1.5 rounded-full bg-[#f2b234] px-4 py-2 text-xs font-bold text-[#0d1526] transition hover:bg-[#ffc94d] disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {save.isPending ? "Saving…" : "Save puzzle"}
        </button>
      </div>
      {note ? (
        <p className="mt-2 text-xs font-semibold text-[#a8b2c8]">{note}</p>
      ) : null}
    </li>
  );
}

function PuzzlesEditor({
  token,
  puzzles,
}: {
  token: string;
  puzzles: AdminPuzzle[];
}) {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [hint, setHint] = useState("");
  const [answer, setAnswer] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: async () =>
      await api.adminSavePuzzle({
        token,
        prompt: prompt.trim(),
        hint: hint.trim(),
        answer: answer.trim(),
        enabled: true,
        sortOrder: puzzles.length,
      }),
    onSuccess: () => {
      setPrompt("");
      setHint("");
      setAnswer("");
      setNote("Puzzle added — solvers must now crack this one too.");
      void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Could not add the puzzle."),
  });

  return (
    <div>
      <h2 className="font-display text-xl">
        Puzzles <span className="text-[#f2b234]">({puzzles.length})</span>
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#a8b2c8]">
        Solvers must answer every live puzzle correctly — checking is strict
        (case and spacing are forgiven; numeric equivalents like 2.4 for 2.40
        are accepted). Answers are never shown on the public page.
      </p>
      <ul className="mt-5 grid gap-3">
        {puzzles.map((puzzle) => (
          <PuzzleRowEditor key={puzzle.id} token={token} puzzle={puzzle} />
        ))}
      </ul>

      <div className="comic-frame-sm mt-5 rounded-2xl bg-[#131f3a] p-4 sm:p-5">
        <p className="flex items-center gap-2 font-display text-base">
          <Plus className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
          ADD A PUZZLE
        </p>
        <div className="mt-3 grid gap-3">
          <div>
            <label htmlFor="new-puzzle-prompt" className={labelCls}>
              Question
            </label>
            <textarea
              id="new-puzzle-prompt"
              {...FIELDS.adminSavePuzzle.prompt}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={2}
              className={`${inputCls} mt-1`}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-puzzle-answer" className={labelCls}>
                Correct answer
              </label>
              <input
                id="new-puzzle-answer"
                {...FIELDS.adminSavePuzzle.answer}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className={`${inputCls} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="new-puzzle-hint" className={labelCls}>
                Hint (optional)
              </label>
              <input
                id="new-puzzle-hint"
                {...FIELDS.adminSavePuzzle.hint}
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                className={`${inputCls} mt-1`}
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setNote(null);
            setFormError(null);
            if (!prompt.trim() || !answer.trim()) {
              setFormError("Give the puzzle a question and an answer first.");
              return;
            }
            add.mutate();
          }}
          disabled={add.isPending}
          className="comic-frame-sm mt-4 flex items-center gap-2 rounded-full bg-[#19b8c4] px-5 py-2.5 text-sm font-bold text-[#0d1526] transition hover:bg-[#25cdd9] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {add.isPending ? "Adding…" : "Add puzzle"}
        </button>
        {formError ? (
          <p role="alert" className="mt-2 text-xs font-bold text-[#fda4af]">
            {formError}
          </p>
        ) : null}
        {note ? (
          <p className="mt-2 text-xs font-semibold text-[#a8b2c8]">{note}</p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Settings ---------------- */

function SettingsEditor({ token, data }: { token: string; data: AdminData }) {
  const queryClient = useQueryClient();
  const [spotLimit, setSpotLimit] = useState(
    String(data.settings.puzzleSpotLimit),
  );
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    void queryClient.invalidateQueries({ queryKey: ["public-config"] });
  };

  const update = useMutation({
    mutationFn: async (args: {
      gtdOpen?: boolean;
      puzzleOpen?: boolean;
      puzzleSpotLimit?: number;
    }) => await api.adminUpdateSettings({ token, ...args }),
    onSuccess: refresh,
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Update failed."),
  });

  const changePw = useMutation({
    mutationFn: async () =>
      await api.adminChangePassword({
        token,
        currentPassword: currentPw,
        newPassword: newPw,
      }),
    onSuccess: () => {
      setCurrentPw("");
      setNewPw("");
      setNote("Admin password changed.");
    },
    onError: (err) =>
      setNote(err instanceof Error ? err.message : "Password change failed."),
  });

  const toggleRow = (
    label: string,
    description: string,
    open: boolean,
    onToggle: (next: boolean) => void,
  ) => (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#0d1526] px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{label}</p>
        <p className="text-xs leading-relaxed text-[#a8b2c8]">{description}</p>
      </div>
      <span
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
          open ? "bg-[#14532d] text-[#86efac]" : "bg-[#5f1d22] text-[#fda4af]"
        }`}
      >
        {open ? (
          <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {open ? "Open" : "Paused"}
      </span>
      <button
        type="button"
        onClick={() => onToggle(!open)}
        disabled={update.isPending}
        className={`comic-frame-sm rounded-full px-4 py-2 text-xs font-bold transition disabled:opacity-60 ${
          open
            ? "bg-[#d9232e] text-white hover:bg-[#b91c26]"
            : "bg-[#19b8c4] text-[#0d1526] hover:bg-[#25cdd9]"
        }`}
      >
        {open ? "Pause submissions" : "Resume submissions"}
      </button>
    </div>
  );

  return (
    <div className="grid gap-5">
      <div className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5">
        <h2 className="font-display text-xl">PAUSE / RESUME</h2>
        <div className="mt-4 grid gap-3">
          {toggleRow(
            "GTD applications",
            "The regular application form at the bottom of the site.",
            data.settings.gtdOpen,
            (next) => update.mutate({ gtdOpen: next }),
          )}
          {toggleRow(
            "Puzzle GTD claims",
            "The puzzle vault — solvers claiming direct GTD spots.",
            data.settings.puzzleOpen,
            (next) => update.mutate({ puzzleOpen: next }),
          )}
        </div>
      </div>

      <div className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5">
        <h2 className="font-display text-xl">PUZZLE SPOT LIMIT</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#a8b2c8]">
          How many direct GTD spots puzzle solvers can claim in total.
          Currently {data.claims.length.toLocaleString()} claimed.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="spot-limit" className={labelCls}>
              Total puzzle spots
            </label>
            <input
              id="spot-limit"
              {...FIELDS.adminUpdateSettings.puzzleSpotLimit}
              type="number"
              value={spotLimit}
              onChange={(e) => setSpotLimit(e.target.value)}
              className={`${inputCls} mt-1 w-40`}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const n = Number.parseInt(spotLimit, 10);
              if (!Number.isFinite(n) || n < 1) {
                setNote("Enter a spot limit of at least 1.");
                return;
              }
              update.mutate({ puzzleSpotLimit: n });
            }}
            disabled={update.isPending}
            className="flex items-center gap-1.5 rounded-full bg-[#f2b234] px-4 py-2.5 text-sm font-bold text-[#0d1526] transition hover:bg-[#ffc94d] disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Save limit
          </button>
        </div>
      </div>

      <div className="comic-frame-sm rounded-2xl bg-[#131f3a] p-4 sm:p-5">
        <h2 className="font-display text-xl">ADMIN PASSWORD</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="current-pw" className={labelCls}>
              Current password
            </label>
            <input
              id="current-pw"
              {...FIELDS.adminChangePassword.currentPassword}
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              autoComplete="current-password"
              className={`${inputCls} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="new-pw" className={labelCls}>
              New password (8+ characters)
            </label>
            <input
              id="new-pw"
              {...FIELDS.adminChangePassword.newPassword}
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              autoComplete="new-password"
              className={`${inputCls} mt-1`}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setNote(null);
            changePw.mutate();
          }}
          disabled={changePw.isPending || !currentPw || !newPw}
          className="comic-frame-sm mt-4 flex items-center gap-2 rounded-full bg-[#131f3a] px-5 py-2.5 text-sm font-bold text-[#f4ecd8] ring-2 ring-[#2a3a5f] transition hover:bg-[#1b2a4d] disabled:opacity-60"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          {changePw.isPending ? "Changing…" : "Change password"}
        </button>
      </div>

      {note ? (
        <p
          role="alert"
          className="rounded-xl border-2 border-[#f2b234] bg-[#131f3a] px-4 py-3 text-sm font-semibold text-[#f2b234]"
        >
          {note}
        </p>
      ) : null}
    </div>
  );
}
