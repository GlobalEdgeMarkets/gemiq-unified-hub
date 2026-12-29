// ONE PLACE for how a person gets into an assessment. Client-safe (no DB, no secrets).
// Stored per assessment in hub_iq_apps.access_mode; master switch in hub_global_settings.
// Restated for the apps in manifest `access` and `contracts.access_rule` — change both together.

export const ACCESS_MODES = ["free_score", "card_trial", "paid_only"] as const;
export type AccessMode = (typeof ACCESS_MODES)[number];
/** Today's behaviour, and the fallback whenever the setting is off, missing or unreadable. */
export const DEFAULT_MODE: AccessMode = "card_trial";
export const MODE_LABELS: Record<AccessMode, string> = {
  free_score: "Free score (no card)",
  card_trial: "Card trial (today)",
  paid_only: "Paid only",
};

/** Owner decisions (29 Dec 2026). */
export const FREE_ASSESSMENTS_PER_ACCOUNT = 1;
/** A trial assessment already used counts as the account's one free assessment. */
export const TRIAL_COUNTS_AS_FREE = true;
/** In paid_only mode an unused trial assessment does not open the assessment. */
export const PAID_ONLY_ALLOWS_TRIAL = false;

export function isAccessMode(v: unknown): v is AccessMode {
  return typeof v === "string" && (ACCESS_MODES as readonly string[]).includes(v);
}

/** Master switch off → every assessment is card_trial. Unknown values → card_trial. */
export function resolveMode(enabled: boolean, stored: unknown): AccessMode {
  return enabled && isAccessMode(stored) ? stored : DEFAULT_MODE;
}

export type Entitlement = "subscription" | "trial" | "single_credit" | "free" | "unpaid" | "none";
/**
 * The narrow locked view (score, tier, three lowest dimensions by name and tier, no numbers)
 * applies to "free" results only. Trial and unpaid results keep the locked view they have today.
 */
export function usesNarrowLockedView(entitlement: unknown): boolean {
  return entitlement === "free";
}

/** Entitlements that give the full report without an active plan. Everything else is locked. */
export const UNLOCKED_ENTITLEMENTS: readonly string[] = ["subscription", "single_credit"];

export type AccessFacts = {
  mode: AccessMode;
  signedIn: boolean;
  /** Active paid plan (not a trial). */
  paidPlan: boolean;
  /** Growth plan already holds its full set of picks and this assessment is not one of them. */
  planLimitHit: boolean;
  trialing: boolean;
  trialSlotFree: boolean;
  /** An unused single-assessment purchase. */
  credit: boolean;
  emailChecked: boolean;
  freeAvailable: boolean;
};

export type RefusalCode = "plan_limit_reached" | "trial_limit_reached" | "free_limit_reached" | "email_not_confirmed" | "payment_required";
export type AccessDecision =
  | { ok: true; entitlement: Entitlement }
  | { ok: false; error: RefusalCode; status: 402 | 403 };

const no = (error: RefusalCode, status: 402 | 403 = 402): AccessDecision => ({ ok: false, error, status });
const yes = (entitlement: Entitlement): AccessDecision => ({ ok: true, entitlement });

/**
 * What covers one submission. Order: paid plan → unused trial slot → single credit → free → refuse.
 * In card_trial mode this is exactly the behaviour before access modes existed.
 */
export function decideAccess(f: AccessFacts): AccessDecision {
  if (!f.signedIn) return yes("none");
  if (f.paidPlan) {
    if (!f.planLimitHit) return yes("subscription");
    return f.credit ? yes("single_credit") : no("plan_limit_reached");
  }
  if (f.trialing) {
    const trialAllowed = f.mode !== "paid_only" || PAID_ONLY_ALLOWS_TRIAL;
    if (f.trialSlotFree && trialAllowed) return yes("trial");
    if (f.credit) return yes("single_credit");
    return f.trialSlotFree ? no("payment_required") : no("trial_limit_reached");
  }
  if (f.credit) return yes("single_credit");
  if (f.mode === "card_trial") return yes("unpaid");
  if (f.mode === "paid_only") return no("payment_required");
  if (!f.emailChecked) return no("email_not_confirmed", 403);
  return f.freeAvailable ? yes("free") : no("free_limit_reached");
}

export type StartReason = "sign_in" | "confirm_email" | "free_used" | "trial_used" | "plan_limit" | "payment_required";
const REASON: Record<RefusalCode, StartReason> = {
  plan_limit_reached: "plan_limit",
  trial_limit_reached: "trial_used",
  free_limit_reached: "free_used",
  email_not_confirmed: "confirm_email",
  payment_required: "payment_required",
};

/** May this person start the assessment now? Same rule as submit, plus: no plan at all is not a start. */
export function startDecision(f: AccessFacts): { can_start: boolean; reason: StartReason | null } {
  if (!f.signedIn) return { can_start: false, reason: "sign_in" };
  const d = decideAccess(f);
  if (!d.ok) return { can_start: false, reason: REASON[d.error] };
  if (d.entitlement === "unpaid") return { can_start: false, reason: "payment_required" };
  return { can_start: true, reason: null };
}

/** Hub page to send a person who cannot start. `redirect` must already be a checked return address. */
export function nextUrl(hub: string, mode: AccessMode, reason: StartReason | null, redirect: string | null): string | null {
  if (!reason) return null;
  const r = redirect ? `redirect=${encodeURIComponent(redirect)}` : "";
  const join = (base: string) => (r ? `${base}${base.includes("?") ? "&" : "?"}${r}` : base);
  if (reason === "confirm_email") return join(`${hub}/auth?mode=signin&free=1`);
  if (reason === "sign_in" || reason === "payment_required") {
    if (mode === "free_score" && reason === "sign_in") return join(`${hub}/auth?mode=signup&free=1`);
    if (mode === "card_trial") return join(`${hub}/auth?mode=signup&trial=1`);
  }
  return join(`${hub}/unlock`);
}

/** One key per mailbox: `name+tag@x` counts as `name@x`. Test addresses keep their tag. */
export function emailKey(email: string, isTest = false): string {
  const e = email.trim().toLowerCase();
  if (isTest) return e;
  const at = e.lastIndexOf("@");
  if (at < 1) return e;
  const local = e.slice(0, at);
  const plus = local.indexOf("+");
  return `${plus > 0 ? local.slice(0, plus) : local}${e.slice(at)}`;
}

/**
 * HubSpot's gem_entitlement dropdown has no "free" option yet (adding one needs separate approval),
 * so a free result is sent as "none". Every other value is sent exactly as before.
 */
export function hubspotEntitlement(value: string): string {
  return value === "free" ? "none" : value;
}
