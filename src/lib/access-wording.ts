// ONE PLACE for wording that depends on how people get into an assessment. Client-safe.
// card_trial wording is the wording from before access modes existed: with the master switch off,
// every page, email and message reads exactly as it did. Rules: src/lib/access-mode.ts.
import { DEFAULT_MODE, type AccessMode, type RefusalCode } from "@/lib/access-mode";
import { GUARANTEE_LABEL, TRIAL_DAYS, TRIAL_LABEL } from "@/lib/pricing";

/** Live setting as the pages see it (already resolved: off → every assessment card_trial). */
export type AccessView = { enabled: boolean; modes: Record<string, AccessMode> };
export const ACCESS_OFF: AccessView = { enabled: false, modes: {} };

export function modeOf(view: AccessView | null | undefined, key: string): AccessMode {
  return view?.enabled ? view.modes[key] ?? DEFAULT_MODE : DEFAULT_MODE;
}

/** Mode most assessments use (home hero, guide). A tie keeps the card trial, then free score. */
export function majorityMode(view: AccessView | null | undefined, keys: readonly string[]): AccessMode {
  const n: Record<AccessMode, number> = { card_trial: 0, free_score: 0, paid_only: 0 };
  for (const k of keys) n[modeOf(view, k)] += 1;
  const order: AccessMode[] = ["card_trial", "free_score", "paid_only"];
  return order.reduce((best, m) => (n[m] > n[best] ? m : best), DEFAULT_MODE);
}

/**
 * Owner decision: the 7-day trial is offered only where an assessment is card_trial.
 * Plan buttons not tied to an assessment keep the trial only while the switch is off.
 */
export function plansOfferTrial(view: AccessView | null | undefined): boolean {
  return !view?.enabled;
}

/** What a free result shows. Never promise recommendations, advice or a report for it. */
export const FREE_RESULT_SHOWS = "your score, maturity tier and top three gaps";

export type StartWording = {
  /** Home hero button. */
  heroCta: string;
  /** Assessment page header button and the guide button. */
  navCta: string;
  /** Assessment page main button. */
  productCta: string;
  /** Small line beside the main button. */
  note: string;
  closingHeading: string;
  closingBody: string;
  closingCta: string;
};

const SUITE_LINE = "One GEM.IQ subscription unlocks every assessment in the suite and a unified dashboard of your results.";

export function startWording(mode: AccessMode, name = "your assessment"): StartWording {
  if (mode === "free_score") {
    return {
      heroCta: "Get your free score",
      navCta: "Get your free score",
      productCta: "Get your free score",
      note: "No card needed · Your score, maturity tier and top three gaps",
      closingHeading: `Get your free ${name} score.`,
      closingBody: `No card needed. You'll see ${FREE_RESULT_SHOWS}.`,
      closingCta: "Get your free score",
    };
  }
  if (mode === "paid_only") {
    return {
      heroCta: "See plans",
      navCta: "See plans",
      productCta: "See plans",
      note: "Available with a plan or a single-assessment purchase",
      closingHeading: `Choose a plan to start ${name}.`,
      closingBody: SUITE_LINE,
      closingCta: "See plans",
    };
  }
  return {
    heroCta: `Start ${TRIAL_LABEL}`,
    navCta: "Start free trial",
    productCta: `Start ${name} free`,
    note: `${TRIAL_LABEL} · 1 assessment scored · Cancel anytime`,
    closingHeading: `Start ${name} free${TRIAL_DAYS ? ` for ${TRIAL_DAYS} days` : ""}.`,
    closingBody: SUITE_LINE,
    closingCta: "Start free trial",
  };
}

/** Sign-up link for a start button. paid_only has no sign-up link: it goes to the plans. */
export function startSearch(mode: AccessMode, redirect?: string): { mode: "signup"; trial?: "1"; free?: "1"; redirect?: string } | null {
  if (mode === "paid_only") return null;
  const flag = mode === "free_score" ? { free: "1" as const } : { trial: "1" as const };
  return redirect ? { mode: "signup", ...flag, redirect } : { mode: "signup", ...flag };
}

/** Home pricing plan buttons (Growth, Complete). */
export function planWording(offerTrial: boolean): { cta: string; note: string; trial: boolean } {
  // The guarantee comes from manifest pricing (also shown in the home banner, hero and pricing section).
  if (!offerTrial) return { cta: "Choose plan", note: `You're charged at checkout.${GUARANTEE_LABEL ? ` ${GUARANTEE_LABEL}.` : ""}`, trial: false };
  return {
    cta: `Start ${TRIAL_LABEL}`,
    note: `Card required.${TRIAL_DAYS ? ` Cancel before day ${TRIAL_DAYS} and you're not charged.` : ""} The trial assessment shows your score and tier; the full report unlocks when your plan starts.`,
    trial: true,
  };
}

/** End of the price line on the sign-up notice. */
export function priceLineEnding(mode: AccessMode, trialDays: number | undefined): string {
  return mode === "card_trial" ? ` — ${trialDays ?? 7}-day trial, cancel anytime.` : ".";
}

/** Second line of the sign-up notice when the visitor came from an assessment without a free link. */
export function signupNotice(mode: AccessMode, name: string, buying: boolean): string {
  if (mode === "card_trial" || buying) return `After creating your account, you'll be taken to secure checkout to activate ${name}.`;
  if (mode === "free_score") return `No card needed. ${name} will ask you to confirm your email before your free score.`;
  return `After creating your account, choose a plan or a single assessment to start ${name}.`;
}

/** Label on a locked dashboard card. `narrow` = a free result (see usesNarrowLockedView). */
export function lockedLabel(narrow: boolean): string {
  return narrow ? "Free result — choose a plan to unlock" : "Trial result — the full report unlocks when your plan starts.";
}

/** Text sent to an assessment app with a refused submission. */
export function refusalMessage(code: Exclude<RefusalCode, "plan_limit_reached">): string {
  switch (code) {
    case "trial_limit_reached": return "Your 7-day trial includes 1 free scored assessment. Upgrade to continue.";
    case "free_limit_reached": return "Your free assessment has been used. Choose a plan to continue.";
    case "email_not_confirmed": return "Confirm your email address to take your free assessment.";
    case "payment_required": return "This assessment needs a plan or a single-assessment purchase.";
  }
}

/** Account-confirmation email (sent only if confirmation for every sign-up is ever switched on). */
export function signupEmailLine(offerTrial: boolean): string {
  return offerTrial ? "to activate your account and start your 7-day trial." : "to activate your account.";
}

/** Wording published to the assessment apps in the manifest (`access.apps.<key>.copy`). */
export function appCopy(mode: AccessMode, today: { checkout_cta: string; trial_line: string }): { start_cta: string; start_note: string; locked_label: string } {
  if (mode === "free_score") return { start_cta: "Get your free score", start_note: "No card needed", locked_label: lockedLabel(true) };
  if (mode === "paid_only") return { start_cta: "See plans", start_note: startWording("paid_only").note, locked_label: lockedLabel(false) };
  return { start_cta: today.checkout_cta, start_note: today.trial_line, locked_label: lockedLabel(false) };
}

// ---- llms.txt: the file is stored with the card-trial wording; other wording is swapped in by mode ----
const LLMS_HOME = "pricing, and the 7-day free trial.";
const LLMS_AUTH = "Unified authentication for the GEM.IQ Hub with 7-day free trial signup.";
const LLMS_TRIAL = "- Trial: 7 days, one assessment included (score and tier shown; the full report unlocks when the plan starts), card required.";

export function llmsText(raw: string, view: AccessView | null | undefined, names: Record<string, string>): string {
  if (!view?.enabled) return raw;
  const keys = Object.keys(names);
  const free = keys.filter((k) => modeOf(view, k) === "free_score").map((k) => names[k]);
  const trial = keys.filter((k) => modeOf(view, k) === "card_trial").map((k) => names[k]);
  const paid = keys.filter((k) => modeOf(view, k) === "paid_only").map((k) => names[k]);
  const lines = [
    free.length ? `- Free score (${free.join(", ")}): no card; confirm your email, then one free assessment per account showing ${FREE_RESULT_SHOWS}. A plan unlocks the full report.` : "",
    trial.length ? `- Card trial (${trial.join(", ")}): 7 days, one assessment included (score and tier shown; the full report unlocks when the plan starts), card required.` : "",
    paid.length ? `- Paid only (${paid.join(", ")}): a plan or a single-assessment purchase is needed first.` : "",
  ].filter(Boolean).join("\n");
  const lead = free.length ? "a free score with no card" : trial.length ? "the 7-day free trial" : "plans";
  return raw
    .replace(LLMS_HOME, `pricing, and ${lead}.`)
    .replace(LLMS_AUTH, free.length ? "Unified authentication for the GEM.IQ Hub; a free score needs no card." : trial.length ? LLMS_AUTH : "Unified authentication for the GEM.IQ Hub.")
    .replace(LLMS_TRIAL, lines);
}
