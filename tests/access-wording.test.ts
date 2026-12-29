import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import manifest from "@/lib/hub/manifest.json";
import { resolveMode } from "@/lib/access-mode";
import {
  ACCESS_OFF, appCopy, FREE_RESULT_SHOWS, llmsText, lockedLabel, majorityMode, modeOf, planWording, plansOfferTrial,
  priceLineEnding, refusalMessage, signupEmailLine, signupNotice, startSearch, startWording, type AccessView,
} from "@/lib/access-wording";
import { priceLineFor } from "@/lib/hub/iq-context";

const KEYS = manifest.assessments.map((a) => a.key);
const NAMES = Object.fromEntries(manifest.assessments.map((a) => [a.key, a.name]));
const LLMS = readFileSync("src/content/llms.txt", "utf8");
/** Switch off, even though every app is stored as free_score. */
const OFF_BUT_STORED_FREE: AccessView = { enabled: false, modes: Object.fromEntries(KEYS.map((k) => [k, resolveMode(false, "free_score")])) };
const LAUNCH: AccessView = { enabled: true, modes: Object.fromEntries(KEYS.map((k) => [k, k === "tariffiq" ? "card_trial" : "free_score"])) };

describe("switch off = the wording from before access modes, character for character", () => {
  for (const [label, view] of [["no setting", null], ["off", ACCESS_OFF], ["off with free stored", OFF_BUT_STORED_FREE]] as const) {
    it(`${label}: every assessment and the home page read as a card trial`, () => {
      for (const k of KEYS) expect(modeOf(view, k)).toBe("card_trial");
      expect(majorityMode(view, KEYS)).toBe("card_trial");
      expect(plansOfferTrial(view)).toBe(true);
    });
  }
  it("home hero, plan buttons and plan note", () => {
    expect(startWording("card_trial").heroCta).toBe("Start 7-day trial");
    expect(planWording(true)).toEqual({
      cta: "Start 7-day trial",
      note: "Card required. Cancel before day 7 and you're not charged. The trial assessment shows your score and tier; the full report unlocks when your plan starts.",
      trial: true,
    });
    expect(startSearch("card_trial")).toEqual({ mode: "signup", trial: "1" });
  });
  it("assessment pages and the guide button", () => {
    expect(startWording("card_trial", "GTMIQ")).toEqual({
      heroCta: "Start 7-day trial",
      navCta: "Start free trial",
      productCta: "Start GTMIQ free",
      note: "7-day trial · 1 assessment scored · Cancel anytime",
      closingHeading: "Start GTMIQ free for 7 days.",
      closingBody: "One GEM.IQ subscription unlocks every assessment in the suite and a unified dashboard of your results.",
      closingCta: "Start free trial",
    });
    expect(startSearch("card_trial", "https://gtmiq.globaledgemarkets.com")).toEqual({ mode: "signup", trial: "1", redirect: "https://gtmiq.globaledgemarkets.com" });
  });
  it("sign-up notice, dashboard label, refusal text and sign-up email", () => {
    expect(priceLineFor("card_trial")).toBe("$179 one assessment · $149/mo for three · $249/mo for all — 7-day trial, cancel anytime.");
    expect(priceLineEnding("card_trial", undefined)).toBe(" — 7-day trial, cancel anytime.");
    expect(signupNotice("card_trial", "TariffIQ", false)).toBe("After creating your account, you'll be taken to secure checkout to activate TariffIQ.");
    expect(lockedLabel(false)).toBe("Trial result — the full report unlocks when your plan starts.");
    expect(refusalMessage("trial_limit_reached")).toBe("Your 7-day trial includes 1 free scored assessment. Upgrade to continue.");
    expect(signupEmailLine(true)).toBe("to activate your account and start your 7-day trial.");
  });
  it("llms.txt is served exactly as stored", () => {
    expect(llmsText(LLMS, ACCESS_OFF, NAMES)).toBe(LLMS);
    expect(llmsText(LLMS, OFF_BUT_STORED_FREE, NAMES)).toBe(LLMS);
    expect(llmsText(LLMS, null, NAMES)).toBe(LLMS);
  });
  it("the wording sent to the apps is today's manifest wording", () => {
    const today = { checkout_cta: manifest.pricing.copy.checkout_cta, trial_line: manifest.pricing.copy.trial_line };
    expect(appCopy("card_trial", today)).toEqual({ start_cta: today.checkout_cta, start_note: today.trial_line, locked_label: "Trial result — the full report unlocks when your plan starts." });
  });
});

describe("wording when free score is on", () => {
  it("free score: the approved phrases", () => {
    const w = startWording("free_score", "GTMIQ");
    expect(w.heroCta).toBe("Get your free score");
    expect(w.navCta).toBe("Get your free score");
    expect(w.productCta).toBe("Get your free score");
    expect(w.note).toContain("No card needed");
    expect(lockedLabel(true)).toBe("Free result — choose a plan to unlock");
    expect(startSearch("free_score", "https://gtmiq.globaledgemarkets.com")).toEqual({ mode: "signup", free: "1", redirect: "https://gtmiq.globaledgemarkets.com" });
    expect(appCopy("free_score", { checkout_cta: "x", trial_line: "y" })).toEqual({ start_cta: "Get your free score", start_note: "No card needed", locked_label: "Free result — choose a plan to unlock" });
  });
  it("free wording never promises recommendations, advice or a report, and never mentions a trial", () => {
    const w = startWording("free_score", "GTMIQ");
    const all = [...Object.values(w), signupNotice("free_score", "GTMIQ", false), FREE_RESULT_SHOWS, ...Object.values(appCopy("free_score", { checkout_cta: "x", trial_line: "y" }))].join(" ");
    expect(all).not.toMatch(/recommend|advice|report|trial|diagnos/i);
    expect(FREE_RESULT_SHOWS).toBe("your score, maturity tier and top three gaps");
  });
  it("paid only: plans, no sign-up link, no trial wording", () => {
    const w = startWording("paid_only", "TariffIQ");
    expect(w.heroCta).toBe("See plans");
    expect(startSearch("paid_only")).toBeNull();
    expect(Object.values(w).join(" ")).not.toMatch(/trial|free/i);
  });
  it("plan buttons charge at checkout with no trial wording", () => {
    expect(plansOfferTrial(LAUNCH)).toBe(false);
    const p = planWording(false);
    expect(p.cta).toBe("Choose plan");
    expect(p.trial).toBe(false);
    expect(p.note).toBe("You're charged at checkout. 14-day money-back guarantee.");
    expect(`${p.cta} ${p.note}`).not.toMatch(/7-day|free|card required/i);
  });
  it("home hero follows the majority; a card-trial assessment keeps its trial wording", () => {
    expect(majorityMode(LAUNCH, KEYS)).toBe("free_score");
    expect(modeOf(LAUNCH, "tariffiq")).toBe("card_trial");
    expect(startWording(modeOf(LAUNCH, "tariffiq"), "TariffIQ").productCta).toBe("Start TariffIQ free");
    expect(priceLineFor(modeOf(LAUNCH, "tariffiq"))).toContain("7-day trial");
    expect(priceLineFor("free_score")).not.toMatch(/trial/i);
    const half: AccessView = { enabled: true, modes: Object.fromEntries(KEYS.map((k, i) => [k, i % 2 ? "free_score" : "card_trial"])) };
    expect(majorityMode(half, KEYS)).toBe("card_trial");
  });
  it("llms.txt lists each mode and drops the blanket trial line", () => {
    const t = llmsText(LLMS, LAUNCH, NAMES);
    expect(t).not.toBe(LLMS);
    expect(t).toContain("pricing, and a free score with no card.");
    expect(t).toContain("- Card trial (TariffIQ): 7 days");
    expect(t).toMatch(/- Free score \(GTMIQ, SalesIQ, ProductIQ, AITransformIQ, UXIQ\): no card/);
    expect(t).not.toContain("with 7-day free trial signup");
  });
  it("sign-up email drops the trial sentence", () => {
    expect(signupEmailLine(false)).toBe("to activate your account.");
  });
});
