import { describe, it, expect } from "vitest";
import {
  decideAccess, startDecision, resolveMode, emailKey, nextUrl, hubspotEntitlement, usesNarrowLockedView,
  type AccessFacts, type AccessMode,
} from "@/lib/access-mode";
import { intentOf, nextStep } from "@/lib/auth-checkout";
import manifest from "@/lib/hub/manifest.json";

const base: AccessFacts = {
  mode: "card_trial", signedIn: true, paidPlan: false, planLimitHit: false, trialing: false,
  trialSlotFree: false, credit: false, emailChecked: false, freeAvailable: false,
};
const f = (o: Partial<AccessFacts>) => ({ ...base, ...o });
const MODES: AccessMode[] = ["free_score", "card_trial", "paid_only"];

describe("access mode setting", () => {
  it("master switch off returns every assessment to card_trial", () => {
    for (const m of MODES) expect(resolveMode(false, m)).toBe("card_trial");
  });
  it("uses the stored mode when on, and card_trial for anything unknown or missing", () => {
    expect(resolveMode(true, "free_score")).toBe("free_score");
    expect(resolveMode(true, "paid_only")).toBe("paid_only");
    expect(resolveMode(true, "bogus")).toBe("card_trial");
    expect(resolveMode(true, null)).toBe("card_trial");
  });
  it("manifest 1.15.0 ships every assessment as card_trial with the switch off, plus the free link", () => {
    expect(manifest.version).toBe("1.15.0");
    expect(manifest.access.enabled).toBe(false);
    for (const a of manifest.assessments) expect((manifest.access.apps as Record<string, { mode: string }>)[a.key]?.mode).toBe("card_trial");
    expect(manifest.access.free.assessments_per_account).toBe(1);
    expect(manifest.deep_links.start_free).toContain("free=1");
    expect(manifest.deep_links.start_free).toContain("redirect={return_url}");
  });
});

describe("card_trial is exactly today's behaviour", () => {
  it("signed-out is accepted as none", () => expect(decideAccess(f({ signedIn: false }))).toEqual({ ok: true, entitlement: "none" }));
  it("signed-in with nothing is accepted as unpaid", () => expect(decideAccess(f({}))).toEqual({ ok: true, entitlement: "unpaid" }));
  it("paid plan covers the run", () => expect(decideAccess(f({ paidPlan: true }))).toEqual({ ok: true, entitlement: "subscription" }));
  it("Growth limit refuses, unless a single credit covers it", () => {
    expect(decideAccess(f({ paidPlan: true, planLimitHit: true }))).toEqual({ ok: false, error: "plan_limit_reached", status: 402 });
    expect(decideAccess(f({ paidPlan: true, planLimitHit: true, credit: true }))).toEqual({ ok: true, entitlement: "single_credit" });
  });
  it("trial slot is used before a credit; a used trial refuses unless a credit covers it", () => {
    expect(decideAccess(f({ trialing: true, trialSlotFree: true, credit: true }))).toEqual({ ok: true, entitlement: "trial" });
    expect(decideAccess(f({ trialing: true }))).toEqual({ ok: false, error: "trial_limit_reached", status: 402 });
    expect(decideAccess(f({ trialing: true, credit: true }))).toEqual({ ok: true, entitlement: "single_credit" });
  });
  it("a free allowance is never used in card_trial mode", () => {
    expect(decideAccess(f({ emailChecked: true, freeAvailable: true }))).toEqual({ ok: true, entitlement: "unpaid" });
  });
});

describe("free_score", () => {
  const m = { mode: "free_score" as const };
  it("gives the one free assessment to a signed-in, email-checked account", () => {
    expect(decideAccess(f({ ...m, emailChecked: true, freeAvailable: true }))).toEqual({ ok: true, entitlement: "free" });
  });
  it("refuses with free_limit_reached once it is used", () => {
    expect(decideAccess(f({ ...m, emailChecked: true }))).toEqual({ ok: false, error: "free_limit_reached", status: 402 });
  });
  it("refuses with email_not_confirmed (403) before the email check", () => {
    expect(decideAccess(f({ ...m, freeAvailable: true }))).toEqual({ ok: false, error: "email_not_confirmed", status: 403 });
  });
  it("uses plan, trial slot and credit before the free assessment", () => {
    const free = { ...m, emailChecked: true, freeAvailable: true };
    expect(decideAccess(f({ ...free, paidPlan: true }))).toEqual({ ok: true, entitlement: "subscription" });
    expect(decideAccess(f({ ...free, trialing: true, trialSlotFree: true }))).toEqual({ ok: true, entitlement: "trial" });
    expect(decideAccess(f({ ...free, credit: true }))).toEqual({ ok: true, entitlement: "single_credit" });
  });
  it("a trial user whose trial assessment is used gets the trial refusal, not a free one", () => {
    expect(decideAccess(f({ ...m, trialing: true, emailChecked: true, freeAvailable: true }))).toEqual({ ok: false, error: "trial_limit_reached", status: 402 });
  });
});

describe("paid_only", () => {
  const m = { mode: "paid_only" as const };
  it("needs a paid plan or a single purchase", () => {
    expect(decideAccess(f(m))).toEqual({ ok: false, error: "payment_required", status: 402 });
    expect(decideAccess(f({ ...m, emailChecked: true, freeAvailable: true }))).toEqual({ ok: false, error: "payment_required", status: 402 });
    expect(decideAccess(f({ ...m, paidPlan: true }))).toEqual({ ok: true, entitlement: "subscription" });
    expect(decideAccess(f({ ...m, credit: true }))).toEqual({ ok: true, entitlement: "single_credit" });
  });
  it("an unused trial assessment does not count", () => {
    expect(decideAccess(f({ ...m, trialing: true, trialSlotFree: true }))).toEqual({ ok: false, error: "payment_required", status: 402 });
    expect(decideAccess(f({ ...m, trialing: true, trialSlotFree: true, credit: true }))).toEqual({ ok: true, entitlement: "single_credit" });
  });
});

describe("start decision for the apps", () => {
  it("signed-out must sign in, with the link for the mode", () => {
    expect(startDecision(f({ signedIn: false }))).toEqual({ can_start: false, reason: "sign_in" });
    expect(nextUrl("https://hub", "free_score", "sign_in", "https://iq/x?a=1")).toBe("https://hub/auth?mode=signup&free=1&redirect=https%3A%2F%2Fiq%2Fx%3Fa%3D1");
    expect(nextUrl("https://hub", "card_trial", "sign_in", null)).toBe("https://hub/auth?mode=signup&trial=1");
    expect(nextUrl("https://hub", "paid_only", "sign_in", null)).toBe("https://hub/unlock");
  });
  it("card_trial with no plan cannot start and goes to the trial link", () => {
    expect(startDecision(f({}))).toEqual({ can_start: false, reason: "payment_required" });
    expect(nextUrl("https://hub", "card_trial", "payment_required", null)).toBe("https://hub/auth?mode=signup&trial=1");
  });
  it("free used goes to the plan page with the return address", () => {
    expect(startDecision(f({ mode: "free_score", emailChecked: true }))).toEqual({ can_start: false, reason: "free_used" });
    expect(nextUrl("https://hub", "free_score", "free_used", "https://iq/")).toBe("https://hub/unlock?redirect=https%3A%2F%2Fiq%2F");
  });
  it("email not confirmed goes back to the Hub to confirm", () => {
    expect(startDecision(f({ mode: "free_score", freeAvailable: true }))).toEqual({ can_start: false, reason: "confirm_email" });
    expect(nextUrl("https://hub", "free_score", "confirm_email", null)).toBe("https://hub/auth?mode=signin&free=1");
  });
  it("a free, trial, credit or plan start is allowed with no next link", () => {
    expect(startDecision(f({ mode: "free_score", emailChecked: true, freeAvailable: true }))).toEqual({ can_start: true, reason: null });
    expect(startDecision(f({ trialing: true, trialSlotFree: true }))).toEqual({ can_start: true, reason: null });
    expect(nextUrl("https://hub", "free_score", null, "https://iq/")).toBeNull();
  });
});

describe("one mailbox, one free assessment", () => {
  it("name+tag addresses count as the same mailbox", () => {
    expect(emailKey("Alex+One@Example.com")).toBe("alex@example.com");
    expect(emailKey("alex@example.com")).toBe("alex@example.com");
  });
  it("test addresses keep their tag so automated runs stay separate", () => {
    expect(emailKey("alexr+gemtest-gtmiq-1@social2b.com", true)).toBe("alexr+gemtest-gtmiq-1@social2b.com");
  });
});

describe("free link on the sign-in page", () => {
  it("reads free=1 as a free start, after single and trial", () => {
    expect(intentOf({ free: "1" })).toBe("free");
    expect(intentOf({ free: "1", trial: "1" })).toBe("trial");
    expect(intentOf({ free: "1", buy: "single" })).toBe("single");
  });
  it("never goes to checkout: no plan → email check, any plan → straight back", () => {
    for (const flowOn of [true, false]) for (const ret of [true, false]) {
      expect(nextStep("free", "none", ret, flowOn)).toEqual({ kind: "confirm" });
      expect(nextStep("free", "trialing", ret, flowOn)).toEqual({ kind: "return" });
      expect(nextStep("free", "active", ret, flowOn)).toEqual({ kind: "return" });
    }
  });
});

describe("HubSpot entitlement", () => {
  it("never sends free (sent as none); every other value is sent as before", () => {
    expect(hubspotEntitlement("free")).toBe("none");
    for (const v of ["subscription", "trial", "single_credit", "unpaid", "none"]) expect(hubspotEntitlement(v)).toBe(v);
  });
});

describe("narrow locked view", () => {
  it("applies to free results only, never to trial or unpaid", () => {
    expect(usesNarrowLockedView("free")).toBe(true);
    for (const v of ["trial", "unpaid", "none", "subscription", "single_credit", undefined]) expect(usesNarrowLockedView(v)).toBe(false);
    expect(manifest.access.free.locked_view_applies_to).toEqual(["free"]);
  });
});

describe("switch off = behaviour before access modes (every combination)", () => {
  // The submit rule exactly as it was written before this change.
  function before(x: { signedIn: boolean; paidPlan: boolean; planLimitHit: boolean; trialing: boolean; trialSlotFree: boolean; credit: boolean }) {
    if (!x.signedIn) return "none";
    let hasPaid = x.paidPlan;
    if (x.paidPlan && x.planLimitHit) { if (!x.credit) return "plan_limit_reached"; hasPaid = false; }
    let trial = false;
    if (x.trialing) { if (!x.trialSlotFree && !x.credit) return "trial_limit_reached"; if (x.trialSlotFree) trial = true; }
    return hasPaid ? "subscription" : trial ? "trial" : x.credit ? "single_credit" : "unpaid";
  }
  it("card_trial gives the same answer for all 128 cases, whatever the free allowance says", () => {
    const B = [true, false];
    let n = 0;
    for (const signedIn of B) for (const paidPlan of B) for (const trialing of B) for (const trialSlotFree of B)
      for (const credit of B) for (const planLimitHit of B) for (const freeOn of B) {
        if (paidPlan && trialing) continue; // a subscription is one or the other
        const x = { signedIn, paidPlan, planLimitHit: paidPlan && planLimitHit, trialing, trialSlotFree: trialing && trialSlotFree, credit: signedIn && credit };
        const d = decideAccess({ ...x, mode: resolveMode(false, "free_score"), emailChecked: freeOn, freeAvailable: freeOn });
        expect(d.ok ? d.entitlement : d.error).toBe(before(x));
        n++;
      }
    expect(n).toBeGreaterThan(60);
  });
});
