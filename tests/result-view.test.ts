import { describe, it, expect } from "vitest";
import { DEFAULT_REPORT_SETTINGS, SECTION_KEYS, tierFor, trialSections, type TrialAccess } from "@/lib/report-settings";
import { cardDimensions, isNarrowLocked, reportShape, toDimensions, topGaps, type Dim } from "@/lib/result-view";
import { rollupDimensions } from "@/lib/hub/dimensions";
import manifest from "@/lib/hub/manifest.json";
import { usesNarrowLockedView } from "@/lib/access-mode";

const tierOf = (n: number) => tierFor(n, DEFAULT_REPORT_SETTINGS.tiers);
// Distinctive values so a leaked number is easy to spot.
const RAW = { market_fit: 37, pricing_power: 41, channel_reach: 53, sales_motion: 67, brand_trust: 83 };
const NUMBERS = ["37", "41", "53", "67", "83"];
const row = (entitlement: string | undefined) => ({ dimensions: RAW, metadata: entitlement ? { entitlement } : {} });
const ENABLED = SECTION_KEYS.filter((k) => k !== "summary");
const ACCESS: TrialAccess[] = ["score", "score_tier", "score_tier_dimensions"];

/** The dashboard card's dimension data exactly as it was built before this change. */
function cardBefore(r: { dimensions: unknown }) {
  const dims = toDimensions(r.dimensions).sort((a, b) => b.score - a.score);
  return { dimensions: dims, strongest: dims[0] ?? null, weakest: dims.length ? dims[dims.length - 1] : null };
}
/** The Hub report's data rules exactly as they were written before this change. */
function reportBefore(a: { dims: Dim[]; locked: boolean; isAdmin: boolean; trialAccess: TrialAccess }) {
  const allowed = new Set(trialSections(a.trialAccess));
  const enabledKeys = new Set(ENABLED);
  return {
    sections: ENABLED.map((key) => ({ key, locked: a.locked && !allowed.has(key) && key !== "talk_to_gem" })),
    dimensions: a.trialAccess === "score" && a.locked ? [] : a.dims,
    withhold_content: a.locked && !a.isAdmin,
    benchmark: enabledKeys.has("benchmark") || enabledKeys.has("dimensions") ? (a.locked && !a.isAdmin ? "teaser" : "full") : "none",
  };
}

describe("the one test for the narrow view", () => {
  it("is a locked result whose entitlement is in access.free.locked_view_applies_to", () => {
    for (const e of ["free", "trial", "unpaid", "none", "subscription", "single_credit"]) {
      expect(usesNarrowLockedView(e)).toBe(manifest.access.free.locked_view_applies_to.includes(e));
      expect(isNarrowLocked(true, { entitlement: e })).toBe(e === "free");
      expect(isNarrowLocked(false, { entitlement: e })).toBe(false);
    }
  });
});

describe("trial and unpaid results: the server returns the same data as before", () => {
  for (const e of ["trial", "unpaid", "none", undefined, "subscription", "single_credit"]) {
    for (const locked of [true, false]) {
      it(`dashboard card: ${e ?? "(unmarked)"}, ${locked ? "locked" : "unlocked"}`, () => {
        const now = cardDimensions(row(e), locked, tierOf);
        expect({ dimensions: now.dimensions, strongest: now.strongest, weakest: now.weakest }).toEqual(cardBefore(row(e)));
        expect(now.top_gaps).toBeNull();
        expect(now.locked_view).toBe(locked ? "standard" : null);
      });
    }
  }
  it("Hub report page: every lock state, Admin trial-access setting and viewer", () => {
    const dims = toDimensions(RAW).sort((a, b) => b.score - a.score);
    let n = 0;
    for (const e of ["trial", "unpaid", "none", undefined, "subscription"]) for (const locked of [true, false]) for (const isAdmin of [true, false]) for (const trialAccess of ACCESS) {
      const now = reportShape({ dims, metadata: row(e).metadata, locked, isAdmin, trialAccess, enabled: ENABLED, tierOf });
      expect({ sections: now.sections, dimensions: now.dimensions, withhold_content: now.withhold_content, benchmark: now.benchmark })
        .toEqual(reportBefore({ dims, locked, isAdmin, trialAccess }));
      expect(now.narrow).toBe(false);
      expect(now.top_gaps).toBeNull();
      n++;
    }
    expect(n).toBe(60);
  });
  it("a locked trial card still carries its dimension numbers, as today", () => {
    expect(JSON.stringify(cardDimensions(row("trial"), true, tierOf))).toContain("37");
  });
});

describe("locked free results never send dimension numbers to the browser", () => {
  it("dashboard card: three lowest dimensions by name and tier only", () => {
    const c = cardDimensions(row("free"), true, tierOf);
    expect(c).toEqual({
      locked_view: "free", dimensions: [], strongest: null, weakest: null,
      top_gaps: [
        { key: "market_fit", label: "Market Fit", tier: "reactive", tier_label: "Reactive" },
        { key: "pricing_power", label: "Pricing Power", tier: "developing", tier_label: "Developing" },
        { key: "channel_reach", label: "Channel Reach", tier: "developing", tier_label: "Developing" },
      ],
    });
    const sent = JSON.stringify(c);
    for (const n of NUMBERS) expect(sent).not.toContain(n);
    expect(sent).not.toContain("score");
  });
  it("Hub report page: only the score section, no dimensions, text or benchmark, whatever Admin's trial setting", () => {
    const dims = toDimensions(RAW);
    for (const trialAccess of ACCESS) {
      const r = reportShape({ dims, metadata: { entitlement: "free" }, locked: true, isAdmin: false, trialAccess, enabled: ENABLED, tierOf });
      expect(r.narrow).toBe(true);
      expect(r.sections).toEqual([{ key: "score_tier", locked: false }]);
      expect(r.dimensions).toEqual([]);
      expect(r.withhold_content).toBe(true);
      expect(r.benchmark).toBe("none");
      expect(r.top_gaps?.map((g) => g.label)).toEqual(["Market Fit", "Pricing Power", "Channel Reach"]);
      const sent = JSON.stringify(r);
      for (const n of NUMBERS) expect(sent).not.toContain(n);
      expect(sent).not.toContain("\"score\":");
    }
  });
  it("fewer than three dimensions shows what exists; none shows score and tier only", () => {
    expect(cardDimensions({ dimensions: { a_one: 20, b_two: 90 }, metadata: { entitlement: "free" } }, true, tierOf).top_gaps?.map((g) => g.key)).toEqual(["a_one", "b_two"]);
    expect(cardDimensions({ dimensions: {}, metadata: { entitlement: "free" } }, true, tierOf).top_gaps).toEqual([]);
    expect(cardDimensions({ dimensions: null, metadata: { entitlement: "free" } }, true, tierOf).top_gaps).toEqual([]);
    expect(topGaps([], tierOf)).toEqual([]);
  });
  it("is left out of the combined strengths and gaps bars", () => {
    const free = cardDimensions(row("free"), true, tierOf);
    const trial = cardDimensions({ dimensions: { market_fit: 60 }, metadata: { entitlement: "trial" } }, true, tierOf);
    const bars = rollupDimensions([
      { assessment_key: "gtmiq", display_name: "GTMIQ", dimensions: free.dimensions },
      { assessment_key: "salesiq", display_name: "SalesIQ", dimensions: trial.dimensions },
    ]);
    expect(bars.map((b) => b.sources).flat()).toEqual(["SalesIQ"]);
  });
  it("once unlocked (paid plan or Admin override) a free result shows in full; Admin preview is unchanged", () => {
    expect(cardDimensions(row("free"), false, tierOf).dimensions).toHaveLength(5);
    const dims = toDimensions(RAW);
    expect(reportShape({ dims, metadata: { entitlement: "free" }, locked: true, isAdmin: true, trialAccess: "score_tier", enabled: ENABLED, tierOf }).narrow).toBe(false);
    expect(reportShape({ dims, metadata: { entitlement: "free" }, locked: false, isAdmin: false, trialAccess: "score_tier", enabled: ENABLED, tierOf }).dimensions).toHaveLength(5);
  });
});
