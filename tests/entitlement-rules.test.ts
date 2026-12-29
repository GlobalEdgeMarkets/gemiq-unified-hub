import { describe, it, expect } from "vitest";
import { isReportLocked } from "@/lib/report-settings";
import { selectCurrentSubscription } from "@/lib/hub/supabase-server";

const row = (entitlement: string) => ({ report_unlocked_override: null, metadata: { entitlement } });

describe("report lock", () => {
  it("locks trial results until a paid plan is active", () => {
    expect(isReportLocked(row("trial"), false)).toBe(true);
    expect(isReportLocked(row("trial"), true)).toBe(false);
  });
  it("locks signed-in results with no entitlement", () => {
    expect(isReportLocked(row("unpaid"), false)).toBe(true);
  });
  it("locks free results until a paid plan is active", () => {
    expect(isReportLocked(row("free"), false)).toBe(true);
    expect(isReportLocked(row("free"), true)).toBe(false);
  });
  it("locks anonymous and unmarked results (no entitlement no longer means unlocked)", () => {
    expect(isReportLocked(row("none"), false)).toBe(true);
    expect(isReportLocked({ report_unlocked_override: null, metadata: {} }, false)).toBe(true);
    expect(isReportLocked({ report_unlocked_override: null, metadata: null }, false)).toBe(true);
  });
  it("keeps plan and single-purchase results unlocked", () => {
    expect(isReportLocked(row("subscription"), false)).toBe(false);
    expect(isReportLocked(row("single_credit"), false)).toBe(false);
  });
  it("lets the admin override win both ways", () => {
    expect(isReportLocked({ report_unlocked_override: true, metadata: { entitlement: "free" } }, false)).toBe(false);
    expect(isReportLocked({ report_unlocked_override: false, metadata: { entitlement: "subscription" } }, true)).toBe(true);
  });
});

describe("current subscription", () => {
  it("prefers active over a newer trialing row", async () => {
    const rows = [{ status: "trialing" }, { status: "active" }];
    const q: any = { select: () => q, eq: () => q, order: () => q, limit: async () => ({ data: rows, error: null }) };
    const { data } = await selectCurrentSubscription<{ status: string }>({ from: () => q }, "u", "status");
    expect(data?.status).toBe("active");
  });
});
