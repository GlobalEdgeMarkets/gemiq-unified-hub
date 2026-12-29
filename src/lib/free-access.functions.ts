// Free start: the Hub's own email check (sign-up stays instant for every other path).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Live access modes for the Hub's own pages. Never throws: unreadable → switch off (card trial). */
export const getAccessView = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { getAccessConfig } = await import("@/lib/hub/access.server");
    const c = await getAccessConfig();
    return { enabled: c.enabled, modes: c.modes };
  } catch {
    return { enabled: false, modes: {} };
  }
});

/** Signed-in visitor on a free link: already confirmed, or send the confirm email. */
export const beginFreeStart = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ redirect: z.string().max(2000).optional(), resend: z.boolean().optional() }).parse(d ?? {}))
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { createHubSupabaseSSR } = await import("@/lib/hub/supabase-server");
    const request = getRequest();
    const supabase = createHubSupabaseSSR(request, []);
    const { data: auth } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    const user = auth?.user;
    if (!user?.email) return { status: "signed_out" as const, email: null };
    try {
      const { safeReturnUrl } = await import("@/lib/return-url.server");
      const { startEmailCheck } = await import("@/lib/hub/access.server");
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const firstName = typeof meta["first_name"] === "string" ? (meta["first_name"] as string) : null;
      const status = await startEmailCheck(
        { id: user.id, email: user.email, firstName },
        new URL(request.url).origin,
        await safeReturnUrl(data.redirect),
        data.resend === true,
      );
      return { status, email: user.email };
    } catch (e) {
      console.error("[free-start] email check failed", e);
      return { status: "error" as const, email: user.email };
    }
  });

/** Opens from the confirm link. Returns only whether it worked and the checked return address. */
export const confirmFreeEmail = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: z.string().max(200), redirect: z.string().max(2000).optional() }).parse(d))
  .handler(async ({ data }) => {
    const { confirmEmailCheck } = await import("@/lib/hub/access.server");
    const { safeReturnUrl } = await import("@/lib/return-url.server");
    const ok = await confirmEmailCheck(data.token).catch(() => false);
    return { ok, url: ok ? await safeReturnUrl(data.redirect) : null };
  });
