// Finds rows that belong to exactly one email address (never a pattern match). Server-only.
import { exactEmailPattern, exactEmailRows } from "@/lib/email-match";

type Db = { from: (table: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Ids of the rows in `table` whose email is exactly this address, case-insensitively. */
export async function idsByEmail(db: Db, table: "profiles" | "submissions" | "assessment_credits", email: string): Promise<string[]> {
  const { data } = await db.from(table).select("id,email").ilike("email", exactEmailPattern(email));
  return exactEmailRows(data as { id: string; email: string | null }[] | null, email).map((r) => r.id);
}

/** Deletes exactly those rows; nothing to delete is a success. */
export async function deleteByIds(db: Db, table: string, ids: string[]): Promise<{ error: unknown }> {
  if (!ids.length) return { error: null };
  const { error } = await db.from(table).delete().in("id", ids);
  return { error };
}
