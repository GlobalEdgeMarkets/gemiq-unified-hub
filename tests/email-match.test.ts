import { describe, it, expect, beforeEach } from "vitest";
import { exactEmailPattern, exactEmailRows, sameEmail } from "@/lib/email-match";
import { deleteByIds, idsByEmail } from "@/lib/hub/admin/email-rows.server";

// In-memory stand-in for the database with real ILIKE rules:
// "_" = any one character, "%" (or "*") = any run, backslash escapes the next character.
type Row = Record<string, unknown>;
const store: Record<string, Row[]> = {};
function likeToRegex(p: string): RegExp {
  let re = "";
  for (let i = 0; i < p.length; i++) {
    const c = p[i]!;
    if (c === "\\" && i + 1 < p.length) { re += p[++i]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); continue; }
    re += c === "_" ? "." : c === "%" || c === "*" ? ".*" : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, "i");
}
class Q implements PromiseLike<{ data: Row[]; error: null }> {
  private del = false;
  private tests: ((r: Row) => boolean)[] = [];
  constructor(private table: string) {}
  select() { return this; }
  delete() { this.del = true; return this; }
  ilike(c: string, v: string) { const re = likeToRegex(v); this.tests.push((r) => re.test(String(r[c]))); return this; }
  in(c: string, v: unknown[]) { this.tests.push((r) => v.includes(r[c])); return this; }
  then<A, B>(ok?: ((v: { data: Row[]; error: null }) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    const rows = (store[this.table] ??= []);
    const hit = rows.filter((r) => this.tests.every((t) => t(r)));
    if (this.del) store[this.table] = rows.filter((r) => !hit.includes(r));
    return Promise.resolve({ data: hit, error: null as null }).then(ok, bad);
  }
}
const db = { from: (t: string) => new Q(t) };
const TABLES = ["profiles", "submissions", "assessment_credits"] as const;
const emails = (t: string) => (store[t] ?? []).map((r) => r["email"]);

beforeEach(() => {
  for (const t of TABLES) {
    store[t] = [
      { id: `${t}-1`, email: "pat_x@example.com" },
      { id: `${t}-2`, email: "patax@example.com" },
      { id: `${t}-3`, email: "Pat_X@Example.com" },
      { id: `${t}-4`, email: "p%@example.com" },
      { id: `${t}-5`, email: "paula@example.com" },
    ];
  }
});

describe("the old loose match really was loose (so these tests can fail)", () => {
  it("an underscore address used as a pattern also matches a near-identical address", async () => {
    const { data } = await db.from("submissions").select().ilike("email", "pat_x@example.com");
    expect(data.map((r) => r["email"])).toContain("patax@example.com");
  });
});

describe("Delete user touches only the exact address", () => {
  it("finds only pat_x@ (any letter case) in profiles, results and credits", async () => {
    for (const t of TABLES) expect(await idsByEmail(db, t, "pat_x@example.com")).toEqual([`${t}-1`, `${t}-3`]);
  });
  it("deleting pat_x@ leaves patax@'s profile, results and credits untouched", async () => {
    for (const t of TABLES) {
      expect((await deleteByIds(db, t, await idsByEmail(db, t, "pat_x@example.com"))).error).toBeNull();
      expect(emails(t)).toEqual(["patax@example.com", "p%@example.com", "paula@example.com"]);
    }
  });
  it("a % address deletes only itself, and an unknown address deletes nothing", async () => {
    for (const t of TABLES) {
      await deleteByIds(db, t, await idsByEmail(db, t, "p%@example.com"));
      await deleteByIds(db, t, await idsByEmail(db, t, "nobody@example.com"));
      expect(emails(t)).toHaveLength(4);
      expect(emails(t)).not.toContain("p%@example.com");
    }
  });
});

describe("dashboard results query for an underscore address", () => {
  it("returns only that person's results, never a near-identical address's", async () => {
    const { data } = await db.from("submissions").select().ilike("email", exactEmailPattern("pat_x@example.com"));
    expect(data.map((r) => r["email"])).toEqual(["pat_x@example.com", "Pat_X@Example.com"]);
    expect(exactEmailRows(data as { email: string }[], "pat_x@example.com")).toHaveLength(2);
  });
  it("the second check drops any row that is not the exact address", () => {
    const rows = [{ email: "pat_x@example.com" }, { email: "patax@example.com" }, { email: null }];
    expect(exactEmailRows(rows, "PAT_X@example.com")).toEqual([{ email: "pat_x@example.com" }]);
    expect(sameEmail(" Pat_X@Example.com ", "pat_x@example.com")).toBe(true);
    expect(exactEmailPattern("a\\b_%c@x.com")).toBe("a\\\\b\\_\\%c@x.com");
  });
});
