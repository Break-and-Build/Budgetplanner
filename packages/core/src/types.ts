// ─── Income ───────────────────────────────────────────────────────────────────

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
}

// ─── Priority Expenses ────────────────────────────────────────────────────────

export interface PriorityExpense {
  id: string;
  name: string;
  amount: number;
  isFixed: boolean;
}

// ─── Savings ──────────────────────────────────────────────────────────────────

export type SavingsType = 'amount' | 'percentage';

export interface SavingsEntry {
  id: string;
  name: string;
  type: SavingsType;
  value: number;
}

export interface SavingsData {
  enabled: boolean;
  entries: SavingsEntry[];
}

// ─── Flexible Buckets ─────────────────────────────────────────────────────────

export interface BucketsData {
  needs: number;
  lifestyle: number;
  niceToHave: number;
}

// ─── Monthly Reflection ───────────────────────────────────────────────────────

export interface ReflectionData {
  tight: string;
  flexible: string;
  intentional: string;
}

// ─── Split Plan ───────────────────────────────────────────────────────────────

export interface SplitPlan {
  essentials: number;
  growth: number;
  stability: number;
  rewards: number;
}

// ─── v2: Tracking model ───────────────────────────────────────────────────────
// Added by the v1→v2 migration. The wizard model above continues to live inside
// MonthState.plan; v2 layers transactions on top of it.

/**
 * A category id. User-defined categories use arbitrary string ids (generated
 * at creation). Legacy installs keep the original four ids
 * ('essentials' | 'growth' | 'stability' | 'rewards') so their transactions
 * still map after the migration to custom categories.
 */
export type CategoryId = string;

/**
 * A user-defined spending category. Percentage-based: every category owns a
 * share (`percent`) of the month's flexible budget, and all categories in a
 * plan sum to 100. `color` is a hex string chosen from the preset palette.
 */
export interface CategoryDef {
  id: string;
  name: string;
  color: string;
  percent: number;
  /**
   * Optional single-emoji personalization (v1.2+). When present, surfaces
   * with room (category chips, detail headers) render it beside the color;
   * compact dots fall back to color-only so small inline uses stay legible.
   */
  emoji?: string;
}

/** A time of day (24h) for a daily reminder. */
export interface ReminderTime {
  hour: number;
  minute: number;
}

/**
 * A single logged spend. Money only — income is captured per-month in `plan`.
 * `monthKey` is the YYYY-MM the transaction is bucketed under (independent of
 * the system clock at log time, so a late-logged transaction can be backdated).
 */
export interface Transaction {
  id: string;
  amount: number;
  categoryId: CategoryId;
  note?: string;
  /** ISO timestamp of when the spend occurred. */
  loggedAt: string;
  /** YYYY-MM. The month this transaction counts against. */
  monthKey: string;
}

/** A frozen snapshot of the user's plan at the start of a month. */
export interface BudgetPlan {
  income: IncomeSource[];
  priorities: PriorityExpense[];
  savings: SavingsData;
  /**
   * The user's spending categories. Percentages sum to 100. Replaces the old
   * fixed four-key `split`; migrated automatically from legacy blobs.
   */
  categories: CategoryDef[];
}

/**
 * Everything about a single calendar month. The active month sits at the top
 * of `BudgetBlob.months[]`; historical months keep `closedAt`.
 */
export interface MonthState {
  /** YYYY-MM. */
  monthKey: string;
  plan: BudgetPlan;
  transactions: Transaction[];
  reflection?: ReflectionData;
  /** ISO timestamp. Present only when the user has closed out the month. */
  closedAt?: string;
  /**
   * True when the month was created by rolling forward and the user hasn't yet
   * confirmed its plan. Home surfaces a review banner while this is set; it
   * flips to false (or is removed) once the user confirms the plan is right.
   * Optional for backwards-compat with blobs saved before this flag existed.
   */
  needsReview?: boolean;
}

/**
 * A recurring transaction rule — a subscription, gym fee, etc. that auto-
 * generates a `Transaction` on the configured day of each month.
 *
 * Distinct from `PriorityExpense` (which is a pre-budget deduction with no
 * category and never becomes a transaction). Recurring rules ARE budget
 * spend and DO have a category.
 */
export interface RecurringTransaction {
  id: string;
  name: string;
  amount: number;
  categoryId: CategoryId;
  note?: string;
  /**
   * Calendar day-of-month the transaction fires on. 1–31. If the month has
   * fewer days, falls back to the last day (e.g., 31 → Feb 28).
   */
  dayOfMonth: number;
  /**
   * YYYY-MM of the last month we generated a transaction for this rule.
   * Prevents double-firing if the app is opened multiple times in the same
   * month after the trigger day.
   */
  lastGeneratedMonth?: string;
  /** False to pause without deleting. */
  active: boolean;
  /** ISO timestamp the rule was created. */
  createdAt: string;
}

/**
 * A single contribution toward a goal. Goals track their own contribution
 * log rather than linking to monthly transactions — contributing to a goal
 * is a separate act from spending, even if the money moves in the same
 * direction, and we want goal progress to be independent of the transaction
 * list's monthly reset cycle.
 */
export interface GoalContribution {
  id: string;
  amount: number;
  /** ISO timestamp. */
  loggedAt: string;
  note?: string;
}

/**
 * A named savings goal — "Lagos trip ₦400k by June". The companion to
 * safe-to-spend: safe-to-spend answers "can I spend?", goals answer
 * "what am I saving toward?". Progress = sum(contributions) / targetAmount.
 *
 * `targetDate` is optional — not every goal has a hard deadline ("emergency
 * fund ₦500k" has no date). When present, UI can show "N months to go" and
 * compute the implied per-month contribution rate.
 */
export interface Goal {
  id: string;
  name: string;
  /** Target amount in the user's chosen currency. */
  targetAmount: number;
  /** Optional ISO date (YYYY-MM-DD) by which the user wants to hit the target. */
  targetDate?: string;
  /** Hex colour from the palette, so the goal can share the category-tint vocabulary. */
  color: string;
  /** ISO timestamp the goal was created. */
  createdAt: string;
  /** All contributions made toward this goal, oldest first. */
  contributions: GoalContribution[];
  /**
   * Set when the user marks the goal reached (or deletes a reached goal
   * without hitting the target). Archived goals don't appear in the active
   * list but stay in history for the record.
   */
  archivedAt?: string;
}

/**
 * The persisted shape. One blob per device. `current` is the active month;
 * `history` is closed months in reverse-chronological order.
 */
export interface BudgetBlob {
  schemaVersion: 2;
  currency: string;
  current: MonthState;
  history: MonthState[];
  /** Recurring subscription rules. Auto-generates transactions on their day. */
  recurring: RecurringTransaction[];
  /**
   * Named savings goals. Optional on older blobs (schemaVersion 2 shipped
   * before goals existed); hydrator defaults to [].
   */
  goals?: Goal[];
  /** Where the setup wizard left off, if it's mid-flow. 1-indexed, 1..6. */
  setupStep?: number;
  /** True once the user has completed setup at least once. Drives FirstRun gate. */
  setupComplete: boolean;
  /**
   * The daily reminder times. Reminders are on by default once the OS grants
   * permission; this controls *when* they fire. Each entry schedules its own
   * repeating daily notification. Defaults to a single 20:00 (8pm) nudge.
   */
  reminderTimes?: ReminderTime[];
  /** @deprecated Single-time model — migrated into `reminderTimes`. */
  reminderHour?: number;
  /** @deprecated Single-time model — migrated into `reminderTimes`. */
  reminderMinute?: number;
  /** @deprecated Reminders are now on-by-default; kept only for old-blob parse. */
  remindersEnabled?: boolean;
  /** @deprecated No longer used — the reminders nudge was removed. */
  remindersPromptDismissed?: boolean;
  /**
   * True once the user has seen (or skipped) the first-run spotlight tour.
   * Keeps the walkthrough from re-appearing on every launch.
   */
  walkthroughSeen?: boolean;
  /**
   * Privacy mode — when true, all monetary amounts render masked (••••) so
   * figures aren't visible to someone glancing at the screen. Toggle lives on
   * Home. Off by default.
   */
  privacyMode?: boolean;
}

// ─── Legacy v1 shape (for migration only) ────────────────────────────────────
// Kept verbatim so the migration is mechanical and testable.

export interface BudgetBlobV1 {
  currentStep?: number;
  currency?: string;
  incomeSources?: IncomeSource[];
  expenses?: PriorityExpense[];
  savings?: SavingsData | { enabled?: boolean; type?: SavingsType; value?: number };
  buckets?: BucketsData;
  reflection?: ReflectionData;
  splitPlan?: SplitPlan | null;
}
