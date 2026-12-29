import { createFileRoute } from "@tanstack/react-router";
import { createHubSupabaseSSR, createHubServiceClient, selectCurrentSubscription } from "@/lib/hub/supabase-server";
import { json, corsHeaders } from "@/lib/hub/http";
import { reconcileSubscriptionForUser } from "@/lib/hub/subscription-sync.server";

export const Route = createFileRoute("/api/public/billing/check-subscription")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: corsHeaders(request) }),
      GET: async ({ request }) => {
        const setCookies: string[] = [];
        const supabase = createHubSupabaseSSR(request, setCookies);
        const { data: { user } } = await supabase.auth.getUser();
        // Optional: ?assessment=<key>&redirect=<IQ page> adds a start decision for that assessment.
        const params = new URL(request.url).searchParams;
        const rawKey = params.get("assessment") ?? "";
        const assessment = /^[a-z0-9]{2,32}$/.test(rawKey) ? rawKey : null;
        const { startDecision, nextUrl } = await import("@/lib/access-mode");
        const accessSrv = await import("@/lib/hub/access.server");
        const mode = assessment ? await accessSrv.modeFor(assessment) : null;
        const safeRedirect = assessment && params.get("redirect")
          ? await (await import("@/lib/return-url.server")).safeReturnUrl(params.get("redirect")).catch(() => null)
          : null;
        const startFields = (facts: Omit<import("@/lib/access-mode").AccessFacts, "mode">) => {
          if (!assessment || !mode) return {};
          const d = startDecision({ ...facts, mode });
          return {
            access_mode: mode,
            can_start: d.can_start,
            start_blocked_reason: d.reason,
            next_url: nextUrl(accessSrv.HUB_ORIGIN, mode, d.reason, safeRedirect),
          };
        };

        if (!user) {
          return json({
            active: false, authenticated: false,
            ...startFields({ signedIn: false, paidPlan: false, planLimitHit: false, trialing: false, trialSlotFree: false, credit: false, emailChecked: false, freeAvailable: false }),
          }, undefined, request);
        }

        const svc = createHubServiceClient();
        const COLUMNS = "status,lookup_key,current_period_end,cancel_at_period_end,stripe_subscription_id,trial_ends_at,trial_assessments_used,trial_assessment_limit,selected_assessments";
        type SubRow = {
          status: string;
          lookup_key: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean | null;
          stripe_subscription_id: string | null;
          trial_ends_at: string | null;
          trial_assessments_used: number | null;
          trial_assessment_limit: number | null;
          selected_assessments: string[] | null;
        };
        let { data, error } = await selectCurrentSubscription<SubRow>(svc, user.id, COLUMNS);
        if (error) return json({ error: "subscription_lookup_failed" }, { status: 500 }, request);

        // Stripe remains the source of truth. This self-heals checkout returns
        // when a webhook is delayed or its delivery configuration is stale.
        if (!data || !["active", "trialing"].includes(data.status)) {
          try {
            await reconcileSubscriptionForUser(user.id, user.email ?? "");
            const refreshed = await selectCurrentSubscription<SubRow>(svc, user.id, COLUMNS);
            if (refreshed.error) throw refreshed.error;
            data = refreshed.data;
          } catch (reconcileError) {
            console.error("[subscription reconciliation]", reconcileError);
          }
        }


        const active = !!data && ["active", "trialing"].includes(data.status);
        const trialing = data?.status === "trialing";
        const trialExhausted = trialing
          && (data?.trial_assessments_used ?? 0) >= (data?.trial_assessment_limit ?? 1);

        // One-time $179 purchases each cover a single assessment.
        const { count: creditsAvailable } = await svc
          .from("assessment_credits")
          .select("id", { count: "exact", head: true })
          .is("consumed_at", null)
          .or(`user_id.eq.${user.id},email.eq.${(user.email ?? "").toLowerCase()}`);

        const { planByLookupKey } = await import("@/lib/hub/stripe");
        const plan = planByLookupKey(data?.lookup_key);
        const planLimit = plan?.tier === "growth" ? (plan.assessments_included ?? 3) : null;

        // One free assessment per account (free_score assessments). Never blocks the reply.
        const free = await accessSrv.freeState(user.id, user.email ?? "")
          .catch(() => ({ emailChecked: false, freeAvailable: false }));
        const picks = data?.selected_assessments ?? [];
        const paidPlan = data?.status === "active";

        return json({
          authenticated: true,
          free_available: free.freeAvailable,
          email_confirmed: free.emailChecked,
          ...startFields({
            signedIn: true, paidPlan,
            planLimitHit: paidPlan && planLimit != null && !!assessment && !picks.includes(assessment) && picks.length >= planLimit,
            trialing, trialSlotFree: trialing && !trialExhausted, credit: (creditsAvailable ?? 0) > 0,
            emailChecked: free.emailChecked, freeAvailable: free.freeAvailable,
          }),
          plan_tier: active ? (plan?.tier ?? "complete") : null,
          selected_assessments: data?.selected_assessments ?? [],
          plan_assessment_limit: planLimit,
          active,
          trialing,
          trial_exhausted: trialExhausted,
          credits_available: creditsAvailable ?? 0,
          entitled: active ? !trialExhausted : (creditsAvailable ?? 0) > 0,
          subscription: data ?? null,
          user: { id: user.id, email: user.email },
        }, undefined, request);

      },
    },
  },
});
