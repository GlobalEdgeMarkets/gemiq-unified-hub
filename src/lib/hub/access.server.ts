// Access modes and the one-free-assessment allowance. Server-only.
// Rules live in client-safe src/lib/access-mode.ts; this file only reads and writes the records.
import { createHubServiceClient } from "./supabase-server";
import manifest from "./manifest.json";
import { DEFAULT_MODE, TRIAL_COUNTS_AS_FREE, emailKey, resolveMode, type AccessMode } from "@/lib/access-mode";

export const HUB_ORIGIN: string = manifest.hub.origin;
const LINK_DAYS = 7;

// The DB types are regenerated from the schema; narrow at this boundary.
function db() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createHubServiceClient() as any;
}

export type AccessConfig = { enabled: boolean; modes: Record<string, AccessMode> };

/** Never throws: if the setting cannot be read, every assessment is card_trial. */
export async function getAccessConfig(): Promise<AccessConfig> {
  try {
    const [g, apps] = await Promise.all([
      db().from("hub_global_settings").select("access_modes_enabled").maybeSingle(),
      db().from("hub_iq_apps").select("key,access_mode"),
    ]);
    if (g.error || apps.error) throw g.error ?? apps.error;
    const enabled = g.data?.access_modes_enabled === true;
    const rows = (apps.data ?? []) as { key: string; access_mode: unknown }[];
    return { enabled, modes: Object.fromEntries(rows.map((a) => [a.key, resolveMode(enabled, a.access_mode)])) };
  } catch (e) {
    console.error("[access] settings unavailable, using card_trial", e);
    return { enabled: false, modes: {} };
  }
}

export async function modeFor(key: string): Promise<AccessMode> {
  return (await getAccessConfig()).modes[key] ?? DEFAULT_MODE;
}

async function keyFor(email: string): Promise<string> {
  const { isTestEmail } = await import("@/lib/hub/e2e/e2e.server");
  return emailKey(email, await isTestEmail(email));
}

/** Has this account confirmed its email with the Hub, and is its one free assessment still unused? */
export async function freeState(userId: string, email: string): Promise<{ emailChecked: boolean; freeAvailable: boolean }> {
  const key = await keyFor(email);
  const [own, same, trial] = await Promise.all([
    db().from("hub_free_access").select("email_verified_at,used_at").eq("user_id", userId).maybeSingle(),
    db().from("hub_free_access").select("user_id").eq("email_key", key).not("used_at", "is", null).limit(1),
    TRIAL_COUNTS_AS_FREE
      ? db().from("subscriptions").select("id", { count: "exact", head: true }).eq("user_id", userId).gt("trial_assessments_used", 0)
      : Promise.resolve({ count: 0, error: null }),
  ]);
  if (own.error || same.error || trial.error) throw new Error("free allowance lookup failed");
  const used = !!own.data?.used_at || (same.data ?? []).length > 0 || (trial.count ?? 0) > 0;
  return { emailChecked: !!own.data?.email_verified_at, freeAvailable: !used };
}

/**
 * Takes the account's one free assessment. Atomic: the update only matches an unused,
 * email-checked record, so two simultaneous submits cannot both win.
 */
export async function claimFree(userId: string, email: string, assessmentKey: string): Promise<boolean> {
  const state = await freeState(userId, email);
  if (!state.emailChecked || !state.freeAvailable) return false;
  const now = new Date().toISOString();
  const { data, error } = await db().from("hub_free_access")
    .update({ used_at: now, assessment_key: assessmentKey, updated_at: now })
    .eq("user_id", userId).is("used_at", null).not("email_verified_at", "is", null)
    .select("user_id");
  if (error) {
    if (error.code === "23505") return false; // same mailbox already used it on another account
    throw new Error(`free claim failed: ${error.message}`);
  }
  return (data ?? []).length === 1;
}

export async function attachFree(userId: string, submissionId: string) {
  await db().from("hub_free_access").update({ submission_id: submissionId }).eq("user_id", userId);
}

/** Gives the free assessment back (the result could not be saved). */
export async function releaseFree(userId: string) {
  await db().from("hub_free_access").update({ used_at: null, assessment_key: null, submission_id: null }).eq("user_id", userId);
}

/** "Reset all reports": results are gone, so everyone's free assessment is available again. */
export async function restoreAllFree(): Promise<string | null> {
  const { error } = await db().from("hub_free_access")
    .update({ used_at: null, assessment_key: null, submission_id: null }).not("used_at", "is", null);
  return error ? error.message : null;
}

/** "Delete user": remove the allowance record with the account. */
export async function deleteFreeRecords(email: string, userIds: string[]): Promise<string | null> {
  // Exact address only (stored lower-cased): never a pattern, so "_" and "%" in an address match nothing else.
  const a = await db().from("hub_free_access").delete().eq("email", email.trim().toLowerCase());
  const b = userIds.length ? await db().from("hub_free_access").delete().in("user_id", userIds) : { error: null };
  return a.error?.message ?? b.error?.message ?? null;
}

/** Free starts = accounts that began a free start (email check sent); used = free assessments completed. */
export async function freeUsage(): Promise<{ total: number; last7: number; starts: number; starts7: number }> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = () => db().from("hub_free_access").select("user_id", { count: "exact", head: true });
  const [t, w, s, s7] = await Promise.all([
    count().not("used_at", "is", null),
    count().gte("used_at", since),
    count(),
    count().gte("created_at", since),
  ]);
  return { total: t.count ?? 0, last7: w.count ?? 0, starts: s.count ?? 0, starts7: s7.count ?? 0 };
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Hub-run email check for free starts only (sign-up itself stays instant for every app).
 * Sends a confirm link unless the account is already confirmed.
 */
export async function startEmailCheck(
  user: { id: string; email: string; firstName?: string | null },
  origin: string,
  redirect: string | null,
  resend = false,
): Promise<"verified" | "sent" | "pending"> {
  const email = user.email.toLowerCase();
  const { data: row, error } = await db().from("hub_free_access").select("email_verified_at,verify_sent_at").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("free allowance lookup failed");
  if (row?.email_verified_at) return "verified";
  // A link already sent stays valid; only an explicit "send a new link" replaces it.
  const sentAt = row?.verify_sent_at ? new Date(row.verify_sent_at).getTime() : 0;
  if (!resend && Date.now() - sentAt < LINK_DAYS * 86_400_000) return "pending";

  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = new Date().toISOString();
  const up = await db().from("hub_free_access").upsert({
    user_id: user.id, email, email_key: await keyFor(email),
    verify_token_hash: await sha256Hex(token), verify_sent_at: now, updated_at: now,
  }, { onConflict: "user_id" });
  if (up.error) throw new Error(`could not start email check: ${up.error.message}`);

  const confirmUrl = `${origin}/confirm-email?token=${token}${redirect ? `&redirect=${encodeURIComponent(redirect)}` : ""}`;
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  const newLinkUrl = `${origin}/auth?mode=signin&free=1${redirect ? `&redirect=${encodeURIComponent(redirect)}` : ""}`;
  await sendTemplateEmail("confirm-email", email, { templateData: { confirmUrl, newLinkUrl, firstName: user.firstName ?? undefined } });
  return "sent";
}

/** Marks the account's email as confirmed. The link stays valid for a week and can be opened twice. */
export async function confirmEmailCheck(token: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  const hash = await sha256Hex(token);
  const { data: row } = await db().from("hub_free_access")
    .select("user_id,email_verified_at,verify_sent_at").eq("verify_token_hash", hash).maybeSingle();
  if (!row) return false;
  if (row.email_verified_at) return true;
  const sent = row.verify_sent_at ? new Date(row.verify_sent_at).getTime() : 0;
  if (Date.now() - sent > LINK_DAYS * 86_400_000) return false;
  const now = new Date().toISOString();
  const { error } = await db().from("hub_free_access").update({ email_verified_at: now, updated_at: now }).eq("user_id", row.user_id);
  return !error;
}
