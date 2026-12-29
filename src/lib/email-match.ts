// Exact, case-insensitive email matching for database lookups. Client-safe.
// In a LIKE/ILIKE pattern "_" and "%" are wildcards (and the data API also reads "*" as "%"),
// so an address must never be passed to ilike() as it is.

/** ILIKE pattern that matches only this address, whatever its letter case: wildcards escaped. */
export function exactEmailPattern(email: string): string {
  return email.trim().replace(/[\\%_]/g, "\\$&");
}

export function sameEmail(a: string | null | undefined, b: string | null | undefined): boolean {
  return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Second check after the query: keeps only rows whose address is exactly this one. */
export function exactEmailRows<T extends { email?: string | null }>(rows: T[] | null | undefined, email: string): T[] {
  return (rows ?? []).filter((r) => sameEmail(r.email, email));
}
