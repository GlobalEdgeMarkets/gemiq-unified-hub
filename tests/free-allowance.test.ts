import { describe, it, expect, vi, beforeEach } from "vitest";

// In-memory stand-in for the database, with the same "one used free assessment per mailbox" rule.
type Row = Record<string, unknown>;
const store: Record<string, Row[]> = {};
const sent: { template: string; to: string }[] = [];

class Q implements PromiseLike<{ data: Row[]; error: { code?: string; message: string } | null; count: number }> {
  private op: "select" | "update" | "delete" | "upsert" = "select";
  private patch: Row = {};
  private tests: ((r: Row) => boolean)[] = [];
  constructor(private table: string) {}
  select() { return this; }
  update(p: Row) { this.op = "update"; this.patch = p; return this; }
  delete() { this.op = "delete"; return this; }
  upsert(p: Row) { this.op = "upsert"; this.patch = p; return this; }
  eq(c: string, v: unknown) { this.tests.push((r) => r[c] === v); return this; }
  is(c: string, _v: null) { this.tests.push((r) => r[c] == null); return this; }
  not(c: string, _o: string, _v: null) { this.tests.push((r) => r[c] != null); return this; }
  in(c: string, v: unknown[]) { this.tests.push((r) => v.includes(r[c])); return this; }
  // Like the database: "_" matches any one character and "%" any run of characters.
  ilike(c: string, v: string) {
    const re = new RegExp(`^${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".")}$`, "i");
    this.tests.push((r) => re.test(String(r[c])));
    return this;
  }
  gt(c: string, v: number) { this.tests.push((r) => Number(r[c]) > v); return this; }
  gte(c: string, v: string) { this.tests.push((r) => String(r[c] ?? "") >= v); return this; }
  limit() { return this; }
  async maybeSingle() { const r = await this.run(); return { data: r.data[0] ?? null, error: r.error }; }
  then<A, B>(ok?: ((v: { data: Row[]; error: { code?: string; message: string } | null; count: number }) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, bad);
  }
  private async run() {
    const rows = (store[this.table] ??= []);
    const hit = rows.filter((r) => this.tests.every((t) => t(r)));
    if (this.op === "upsert") {
      const cur = rows.find((r) => r["user_id"] === this.patch["user_id"]);
      if (cur) Object.assign(cur, this.patch); else rows.push({ email_verified_at: null, used_at: null, ...this.patch });
      return { data: [], error: null, count: 0 };
    }
    if (this.op === "delete") {
      store[this.table] = rows.filter((r) => !hit.includes(r));
      return { data: hit, error: null, count: hit.length };
    }
    if (this.op === "update") {
      for (const r of hit) {
        const next = { ...r, ...this.patch };
        const clash = this.table === "hub_free_access" && next["used_at"] != null
          && rows.some((o) => o !== r && o["used_at"] != null && o["email_key"] === next["email_key"]);
        if (clash) return { data: [], error: { code: "23505", message: "duplicate" }, count: 0 };
        Object.assign(r, this.patch);
      }
    }
    return { data: hit, error: null, count: hit.length };
  }
}

vi.mock("@/lib/hub/supabase-server", () => ({ createHubServiceClient: () => ({ from: (t: string) => new Q(t) }) }));
vi.mock("@/lib/hub/e2e/e2e.server", () => ({ isTestEmail: async (e: string) => /^alexr\+gemtest-[a-z0-9-]+@social2b\.com$/.test(e) }));
vi.mock("@/lib/email-templates/send-email", () => ({
  sendTemplateEmail: async (template: string, to: string, o: { templateData: { confirmUrl: string } }) => { sent.push({ template, to: `${to}|${o.templateData.confirmUrl}` }); return { sent: true }; },
}));

import * as access from "@/lib/hub/access.server";

async function account(id: string, email: string, confirmed = true) {
  await access.startEmailCheck({ id, email }, "https://hub.test", null);
  if (confirmed) {
    const token = new URL(sent[sent.length - 1]!.to.split("|")[1]!).searchParams.get("token")!;
    expect(await access.confirmEmailCheck(token)).toBe(true);
  }
}

beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; sent.length = 0; });

describe("one free assessment per account", () => {
  it("is not available until the email is confirmed, then is used exactly once", async () => {
    await account("u1", "pat@example.com", false);
    expect(await access.freeState("u1", "pat@example.com")).toEqual({ emailChecked: false, freeAvailable: true });
    expect(await access.claimFree("u1", "pat@example.com", "gtmiq")).toBe(false);
    await account("u2", "sam@example.com");
    expect(await access.claimFree("u2", "sam@example.com", "gtmiq")).toBe(true);
    expect(await access.freeState("u2", "sam@example.com")).toEqual({ emailChecked: true, freeAvailable: false });
    expect(await access.claimFree("u2", "sam@example.com", "salesiq")).toBe(false);
  });
  it("two submits at the same moment: only one is accepted", async () => {
    await account("u1", "pat@example.com");
    const won = await Promise.all([access.claimFree("u1", "pat@example.com", "gtmiq"), access.claimFree("u1", "pat@example.com", "salesiq")]);
    expect(won.filter(Boolean)).toHaveLength(1);
  });
  it("name+tag addresses share one free assessment, even at the same moment", async () => {
    await account("u1", "pat+one@example.com");
    await account("u2", "pat+two@example.com");
    const won = await Promise.all([access.claimFree("u1", "pat+one@example.com", "gtmiq"), access.claimFree("u2", "pat+two@example.com", "gtmiq")]);
    expect(won.filter(Boolean)).toHaveLength(1);
    await account("u3", "pat+three@example.com");
    expect((await access.freeState("u3", "pat+three@example.com")).freeAvailable).toBe(false);
  });
  it("Hub test addresses each get their own free assessment", async () => {
    await account("t1", "alexr+gemtest-gtmiq-1@social2b.com");
    await account("t2", "alexr+gemtest-gtmiq-2@social2b.com");
    expect(await access.claimFree("t1", "alexr+gemtest-gtmiq-1@social2b.com", "gtmiq")).toBe(true);
    expect(await access.claimFree("t2", "alexr+gemtest-gtmiq-2@social2b.com", "gtmiq")).toBe(true);
  });
  it("a trial assessment already used counts as the free one", async () => {
    await account("u1", "pat@example.com");
    store["subscriptions"] = [{ id: "s1", user_id: "u1", trial_assessments_used: 1 }];
    expect((await access.freeState("u1", "pat@example.com")).freeAvailable).toBe(false);
    expect(await access.claimFree("u1", "pat@example.com", "gtmiq")).toBe(false);
  });
  it("is given back when the result could not be saved", async () => {
    await account("u1", "pat@example.com");
    expect(await access.claimFree("u1", "pat@example.com", "gtmiq")).toBe(true);
    await access.releaseFree("u1");
    expect(await access.claimFree("u1", "pat@example.com", "gtmiq")).toBe(true);
  });
});

describe("restoring the free assessment", () => {
  it("Reset all reports makes it available again and keeps the email confirmation", async () => {
    await account("u1", "pat@example.com");
    await access.claimFree("u1", "pat@example.com", "gtmiq");
    expect(await access.restoreAllFree()).toBeNull();
    expect(await access.freeState("u1", "pat@example.com")).toEqual({ emailChecked: true, freeAvailable: true });
  });
  it("Delete user removes the record, so the same address can use it again", async () => {
    for (const email of ["pat+x@example.com", "alexr+gemtest-gtmiq-9@social2b.com"]) {
      await account("old", email);
      expect(await access.claimFree("old", email, "gtmiq")).toBe(true);
      expect(await access.deleteFreeRecords(email, ["old"])).toBeNull();
      await account("new", email);
      expect(await access.claimFree("new", email, "gtmiq")).toBe(true);
      await access.deleteFreeRecords(email, ["new"]);
    }
  });
});

describe("Delete user matches the exact address only", () => {
  it("deleting pat_x@ leaves patax@ (and a % address leaves everyone else) untouched", async () => {
    await account("u-under", "pat_x@example.com");
    await account("u-other", "patax@example.com");
    await account("u-pct", "p%@example.com");
    for (const [id, e] of [["u-under", "pat_x@example.com"], ["u-other", "patax@example.com"], ["u-pct", "p%@example.com"]] as const) {
      expect(await access.claimFree(id, e, "gtmiq")).toBe(true);
    }
    expect(await access.deleteFreeRecords("Pat_X@example.com", [])).toBeNull();
    expect(await access.deleteFreeRecords("p%@example.com", [])).toBeNull();
    expect((store["hub_free_access"] ?? []).map((r) => r["email"])).toEqual(["patax@example.com"]);
    expect((await access.freeState("u-other", "patax@example.com")).freeAvailable).toBe(false);
  });
});

describe("email check", () => {
  it("sends one confirm link, keeps it valid on a second visit, and replaces it only on resend", async () => {
    expect(await access.startEmailCheck({ id: "u1", email: "pat@example.com" }, "https://hub.test", "https://gtmiq.globaledgemarkets.com/")).toBe("sent");
    expect(sent[0]!.to).toContain("redirect=https%3A%2F%2Fgtmiq.globaledgemarkets.com%2F");
    expect(await access.startEmailCheck({ id: "u1", email: "pat@example.com" }, "https://hub.test", null)).toBe("pending");
    expect(sent).toHaveLength(1);
    expect(await access.startEmailCheck({ id: "u1", email: "pat@example.com" }, "https://hub.test", null, true)).toBe("sent");
    expect(sent).toHaveLength(2);
  });
  it("refuses unknown or malformed links", async () => {
    expect(await access.confirmEmailCheck("a".repeat(64))).toBe(false);
    expect(await access.confirmEmailCheck("not-a-token")).toBe(false);
  });
});
