// What a result may show on the dashboard card and the Hub report page. Pure and client-safe.
// The narrow view applies to locked FREE results only (usesNarrowLockedView); trial and unpaid
// results keep exactly the view they had before access modes existed.
import { usesNarrowLockedView } from "@/lib/access-mode";
import { trialSections, type SectionKey, type TrialAccess } from "@/lib/report-settings";

export type Dim = { key: string; label: string; score: number };
/** One gap line of the narrow view: name and tier only, never a number. */
export type GapLine = { key: string; label: string; tier: string | null; tier_label: string | null };
export type TierOf = (score: number) => { key: string; label: string } | null;

export function entitlementOf(metadata: unknown): string | null {
  const e = metadata && typeof metadata === "object" ? (metadata as { entitlement?: unknown }).entitlement : null;
  return typeof e === "string" ? e : null;
}

/** The single test for the narrow view: the result is locked and it is a free result. */
export function isNarrowLocked(locked: boolean, metadata: unknown): boolean {
  return locked && usesNarrowLockedView(entitlementOf(metadata));
}

export function prettify(key: string) {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function toDimensions(raw: unknown): Dim[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const out: Dim[] = [];
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
    if (!Number.isFinite(n)) continue;
    // Dimension scores arrive on a 0-100 or 0-9 scale depending on the IQ.
    const pct = n <= 10 ? Math.round((n / 9) * 100) : Math.round(n);
    out.push({ key: k, label: prettify(k), score: Math.max(0, Math.min(100, pct)) });
  }
  return out;
}

/** The three lowest dimensions by name and tier. Fewer than three → what exists; none → []. */
export function topGaps(dims: Dim[], tierOf: TierOf, n = 3): GapLine[] {
  return [...dims]
    .sort((a, b) => a.score - b.score || a.label.localeCompare(b.label))
    .slice(0, n)
    .map((d) => {
      const t = tierOf(d.score);
      return { key: d.key, label: d.label, tier: t?.key ?? null, tier_label: t?.label ?? null };
    });
}

export type CardDimensions = {
  /** "free" = narrow view; "standard" = the locked view trial results have always had; null = unlocked. */
  locked_view: "free" | "standard" | null;
  dimensions: Dim[];
  strongest: Dim | null;
  weakest: Dim | null;
  top_gaps: GapLine[] | null;
};

/** Dimension data the server sends for one dashboard card. */
export function cardDimensions(row: { dimensions: unknown; metadata: unknown }, locked: boolean, tierOf: TierOf): CardDimensions {
  const dims = toDimensions(row.dimensions).sort((a, b) => b.score - a.score);
  if (isNarrowLocked(locked, row.metadata)) {
    return { locked_view: "free", dimensions: [], strongest: null, weakest: null, top_gaps: topGaps(dims, tierOf) };
  }
  return {
    locked_view: locked ? "standard" : null,
    dimensions: dims,
    strongest: dims[0] ?? null,
    weakest: dims.length ? dims[dims.length - 1] ?? null : null,
    top_gaps: null,
  };
}

export type ReportShape = {
  narrow: boolean;
  sections: { key: SectionKey; locked: boolean }[];
  dimensions: Dim[];
  top_gaps: GapLine[] | null;
  /** True → the report text is neither sent nor generated. */
  withhold_content: boolean;
  benchmark: "full" | "teaser" | "none";
};

/** What the server sends for one Hub report page. */
export function reportShape(a: {
  dims: Dim[];
  metadata: unknown;
  locked: boolean;
  isAdmin: boolean;
  trialAccess: TrialAccess;
  enabled: SectionKey[];
  tierOf: TierOf;
}): ReportShape {
  if (isNarrowLocked(a.locked, a.metadata) && !a.isAdmin) {
    return {
      narrow: true,
      sections: [{ key: "score_tier", locked: false }],
      dimensions: [],
      top_gaps: topGaps(a.dims, a.tierOf),
      withhold_content: true,
      benchmark: "none",
    };
  }
  const allowed = new Set(trialSections(a.trialAccess));
  return {
    narrow: false,
    sections: a.enabled.map((key) => ({ key, locked: a.locked && !allowed.has(key) && key !== "talk_to_gem" })),
    dimensions: a.trialAccess === "score" && a.locked ? [] : a.dims,
    top_gaps: null,
    withhold_content: a.locked && !a.isAdmin,
    benchmark: a.enabled.includes("benchmark") || a.enabled.includes("dimensions") ? (a.locked && !a.isAdmin ? "teaser" : "full") : "none",
  };
}
