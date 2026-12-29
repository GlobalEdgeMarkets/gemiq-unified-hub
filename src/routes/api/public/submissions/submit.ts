import { createFileRoute } from "@tanstack/react-router";
import { createHubSupabaseSSR, createHubServiceClient, selectCurrentSubscription } from "@/lib/hub/supabase-server";
import { SubmissionPayloadSchema } from "@/lib/hub/schemas";
import { upsertContactByEmail, createLeadForContact, classifyLead } from "@/lib/hub/hubspot";
import { isReportLocked } from "@/lib/report-settings";
import { REGISTRY_BY_KEY } from "@/lib/hub/assessments";
import type { SubmissionForMapping } from "@/lib/hub/assessments/types";
import { json, corsHeaders } from "@/lib/hub/http";
import { captureServer, sourceFromRequest } from "@/lib/analytics.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

const NOTIFY_RECIPIENTS = ["info@globaledgemarkets.com", "alexr@globaledgemarkets.com"];

async function sendSubmissionNotification(args: {
  submissionId: string;
  email: string;
  payload: any;
  hsContactId: string | null;
  hsLeadId: string | null;
  temperature: string | null;
  assessmentLabel: string;
  submittedAt: string;
}) {
  const { submissionId, email, payload, hsContactId, hsLeadId, temperature, assessmentLabel, submittedAt } = args;
  const fname = (payload.metadata?.first_name as string | undefined) ?? "";
  const lname = (payload.metadata?.last_name as string | undefined) ?? "";
  const contactName = `${fname} ${lname}`.trim() || email;
  const dims = payload.dimensions && typeof payload.dimensions === "object"
    ? Object.entries(payload.dimensions).map(([name, score]) => ({ name, score: score as any }))
    : [];
  const portalId = process.env.HUBSPOT_PORTAL_ID;
  const hubspotContactUrl = hsContactId && portalId ? `https://app.hubspot.com/contacts/${portalId}/contact/${hsContactId}` : null;
  const hubspotLeadUrl = hsLeadId && portalId ? `https://app.hubspot.com/contacts/${portalId}/record/0-136/${hsLeadId}` : null;
  const reportUrl = (payload.report_url as string | undefined) ?? (payload.metadata?.report_url as string | undefined) ?? (payload.metadata?.pdf_url as string | undefined) ?? null;

  const templateData = {
    assessmentLabel,
    assessmentKey: payload.assessment_key,
    contactName,
    email,
    company: payload.metadata?.company as string | undefined,
    phone: payload.metadata?.phone as string | undefined,
    score: payload.score ?? null,
    tier: payload.tier ?? null,
    temperature,
    dimensions: dims,
    reportUrl,
    submittedAt,
    hubspotContactUrl,
    hubspotLeadUrl,
  };

  await Promise.all(NOTIFY_RECIPIENTS.map((to) =>
    sendTemplateEmail("submission-notification", to, {
      templateData,
      idempotencyKey: `submission-notify-${submissionId}-${to}`,
    }).catch((e) => { console.error("[submit] notification email failed", to, e); return null; })
  ));
}

export const Route = createFileRoute("/api/public/submissions/submit")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: corsHeaders(request) }),
      POST: async ({ request }) => {
        const parsed = SubmissionPayloadSchema.safeParse(await request.json().catch(() => ({})));
        if (!parsed.success) return json({ error: "invalid_payload", issues: parsed.error.issues }, { status: 400 }, request);
        const payload = parsed.data;

        // Optional user context (submissions are allowed anonymous)
        const setCookies: string[] = [];
        const supabase = createHubSupabaseSSR(request, setCookies);
        const { data: { user } } = await supabase.auth.getUser();

        const svc = createHubServiceClient();
        const email = payload.email.toLowerCase();

        // Idempotency: a repeat of the same attempt returns the original result
        // and never counts toward trial use, credits or HubSpot again.
        const findAttempt = async () => {
          if (!payload.attempt_id) return null;
          const { data } = await svc.from("submissions")
            .select("id,user_id,hubspot_contact_id,report_unlocked_override,metadata")
            .eq("email", email).eq("assessment_key", payload.assessment_key)
            .eq("attempt_id", payload.attempt_id).maybeSingle();
          return data;
        };
        const attemptReply = async (row: NonNullable<Awaited<ReturnType<typeof findAttempt>>>) => {
          let planActive = false;
          if (row.user_id) {
            const { data: s } = await selectCurrentSubscription<{ status: string }>(svc, row.user_id, "status");
            planActive = s?.status === "active";
          }
          return json({
            id: row.id, deduped: true, hubspot_contact_id: row.hubspot_contact_id,
            report_locked: isReportLocked(row, planActive),
            report_url: `https://gemiq.globaledgemarkets.com/report/${row.id}`,
          }, undefined, request);
        };
        {
          const prior = await findAttempt();
          if (prior) return attemptReply(prior);
        }

        // Entitlement: an unconsumed one-time assessment credit ($179 purchase)
        // covers exactly one submission, whether or not a trial is in play.
        // Only the signed-in owner can spend a credit: match their user id, or
        // their own verified account email — never the email in the request body.
        const ownEmail = user?.email?.toLowerCase() ?? null;
        let creditId: string | null = null;
        if (user?.id) {
          const filter = ownEmail
            ? `user_id.eq.${user.id},email.eq.${ownEmail}`
            : `user_id.eq.${user.id}`;
          const { data: credit } = await svc
            .from("assessment_credits")
            .select("id")
            .is("consumed_at", null)
            .or(filter)
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle();
          creditId = credit?.id ?? null;
        }

        // What covers this run is decided once, in src/lib/access-mode.ts (decideAccess):
        // paid plan → unused trial slot → single credit → free → refuse. In card_trial
        // mode (the default) this is the behaviour from before access modes existed.
        // Anonymous submissions are stored as "none" and are locked.
        const { decideAccess } = await import("@/lib/access-mode");
        const access = await import("@/lib/hub/access.server");
        const mode = await access.modeFor(payload.assessment_key);
        const unlockUrl = `${access.HUB_ORIGIN}/unlock`;
        let entitlement: import("@/lib/access-mode").Entitlement = "none";
        let trialSubId: string | null = null;
        let trialUsedBefore = 0;
        let hasPaidSub = false;
        let freeUserId: string | null = null;
        if (user?.id) {
          const { data: sub } = await selectCurrentSubscription<{
            id: string;
            status: string;
            trial_assessments_used: number | null;
            trial_assessment_limit: number | null;
            lookup_key: string | null;
            selected_assessments: string[] | null;
          }>(svc, user.id, "id,status,trial_assessments_used,trial_assessment_limit,lookup_key,selected_assessments");

          const paidPlan = sub?.status === "active";
          const trialing = sub?.status === "trialing";
          const used = sub?.trial_assessments_used ?? 0;
          const trialLimit = sub?.trial_assessment_limit ?? 1;

          // Growth plan: covers a fixed number of different assessments, picked
          // once — the first ones taken. Retakes of a picked assessment are free;
          // a new one beyond the limit needs an upgrade (or a single credit).
          const picks = sub?.selected_assessments ?? [];
          let planLimit: number | null = null;
          let planLimitHit = false;
          let addPick = false;
          if (sub && paidPlan) {
            const { planByLookupKey } = await import("@/lib/hub/stripe");
            const plan = planByLookupKey(sub.lookup_key);
            planLimit = plan?.tier === "growth" ? (plan.assessments_included ?? 3) : null;
            if (planLimit != null && !picks.includes(payload.assessment_key)) {
              if (picks.length >= planLimit) planLimitHit = true;
              else addPick = true;
            }
          }

          // The free allowance is only looked up when nothing else can cover the run.
          const needsFree = mode === "free_score" && !paidPlan && !trialing && !creditId;
          const free = needsFree
            ? await access.freeState(user.id, ownEmail ?? email)
            : { emailChecked: false, freeAvailable: false };

          const decision = decideAccess({
            mode, signedIn: true, paidPlan, planLimitHit, trialing,
            trialSlotFree: used < trialLimit, credit: !!creditId,
            emailChecked: free.emailChecked, freeAvailable: free.freeAvailable,
          });
          if (!decision.ok) {
            const source = sourceFromRequest(request);
            await captureServer(decision.error, user.id, { assessment_key: payload.assessment_key, source, mode, picks, used, limit: decision.error === "trial_limit_reached" ? trialLimit : planLimit });
            switch (decision.error) {
              case "plan_limit_reached":
                return json({
                  error: "plan_limit_reached",
                  selected_assessments: picks,
                  plan_assessment_limit: planLimit,
                  message: `Your Growth plan covers ${planLimit} assessments (${picks.join(", ")}). Upgrade to Complete to add more.`,
                }, { status: 402 }, request);
              case "trial_limit_reached":
                return json({
                  error: "trial_limit_reached",
                  trial_assessments_used: used,
                  trial_assessment_limit: trialLimit,
                  message: "Your 7-day trial includes 1 free scored assessment. Upgrade to continue.",
                }, { status: 402 }, request);
              case "free_limit_reached":
                return json({
                  error: "free_limit_reached", unlock_url: unlockUrl,
                  message: "Your free assessment has been used. Choose a plan to continue.",
                }, { status: 402 }, request);
              case "email_not_confirmed":
                return json({
                  error: "email_not_confirmed", confirm_url: `${access.HUB_ORIGIN}/auth?mode=signin&free=1`,
                  message: "Confirm your email address to take your free assessment.",
                }, { status: 403 }, request);
              case "payment_required":
                return json({
                  error: "payment_required", unlock_url: unlockUrl,
                  message: "This assessment needs a plan or a single-assessment purchase.",
                }, { status: 402 }, request);
            }
          }
          entitlement = decision.entitlement;
          hasPaidSub = entitlement === "subscription";
          if (hasPaidSub && addPick && sub) {
            await svc.from("subscriptions")
              .update({ selected_assessments: [...picks, payload.assessment_key] })
              .eq("id", sub.id);
          }
          if (entitlement === "trial" && sub) { trialSubId = sub.id; trialUsedBefore = used; }
          if (entitlement === "free") freeUserId = user.id;
        }


        // Dedupe: within last 10 minutes, same email+assessment → return existing
        const tenMinAgo = new Date(Date.now() - 10 * 60_000).toISOString();
        const { data: dupe } = await svc
          .from("submissions")
          .select("id,hubspot_contact_id,hubspot_synced_at")
          .eq("email", email)
          .eq("assessment_key", payload.assessment_key)
          .gte("created_at", tenMinAgo)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (dupe && !payload.attempt_id) return json({ id: dupe.id, deduped: true, hubspot_contact_id: dupe.hubspot_contact_id }, undefined, request);

        // Take the account's one free assessment before saving, so two simultaneous
        // submits cannot both be accepted. It is given back if the save fails.
        if (freeUserId && !(await access.claimFree(freeUserId, ownEmail ?? email, payload.assessment_key))) {
          return json({
            error: "free_limit_reached", unlock_url: unlockUrl,
            message: "Your free assessment has been used. Choose a plan to continue.",
          }, { status: 402 }, request);
        }

        // Persist. `detail` is folded into metadata alongside anything the IQ sent.
        // `entitlement` records what covered the run (see decideAccess above).
        const mergedMetadata = { ...(payload.metadata ?? {}), detail: payload.detail ?? {}, entitlement, ...(payload.recommendations ? { recommendations: payload.recommendations } : {}) };
        const { data: inserted, error: insErr } = await svc
          .from("submissions")
          .insert({
            user_id: user?.id ?? null,
            email,
            assessment_key: payload.assessment_key,
            score: payload.score ?? null,
            tier: payload.tier ?? null,
            dimensions: payload.dimensions ?? {},
            answers: payload.answers ?? null,
            metadata: mergedMetadata,
            submitted_at: payload.submitted_at ?? new Date().toISOString(),
            content_version: payload.content_version ?? null,
            attempt_id: payload.attempt_id ?? null,
          })
          .select("id,submitted_at")
          .single();
        if ((insErr || !inserted) && freeUserId) await access.releaseFree(freeUserId);
        if (insErr?.code === "23505" && payload.attempt_id) {
          const prior = await findAttempt();
          if (prior) return attemptReply(prior);
        }
        if (insErr || !inserted) return json({ error: "db_insert_failed", detail: insErr?.message }, { status: 500 }, request);

        if (freeUserId) await access.attachFree(freeUserId, inserted.id);

        // Increment trial usage after a successful insert. Best-effort; a rare race
        // could allow a second concurrent submission — acceptable for a $99 trial.
        if (trialSubId) {
          await svc.from("subscriptions")
            .update({ trial_assessments_used: trialUsedBefore + 1 })
            .eq("id", trialSubId);
        }

        {
          const { checkScore } = await import("@/lib/hub/content.server");
          await checkScore(inserted.id, payload.assessment_key, payload.content_version ?? null, payload.score ?? null, payload.answers ?? null);
          const { checkDimensions } = await import("@/lib/hub/content.server");
          await checkDimensions(inserted.id, payload.assessment_key, payload.dimensions ?? null);
        }

        // Consume a one-time credit only when nothing else covered this run
        // (no paid subscription, and it wasn't taken out of the free trial).
        if (creditId && entitlement === "single_credit") {
          await svc.from("assessment_credits")
            .update({
              consumed_at: new Date().toISOString(),
              consumed_submission_id: inserted.id,
              consumed_assessment_key: payload.assessment_key,
              ...(user?.id ? { user_id: user.id } : {}),
            })
            .eq("id", creditId)
            .is("consumed_at", null);
        }


        const current: SubmissionForMapping = {
          email,
          assessment_key: payload.assessment_key,
          score: payload.score ?? null,
          tier: payload.tier ?? null,
          dimensions: payload.dimensions ?? null,
          detail: payload.detail ?? null,
          submitted_at: inserted.submitted_at,
          metadata: mergedMetadata as Record<string, unknown>,
        };

        const { buildSubmissionProperties } = await import("@/lib/hub/submission-properties.server");
        const props = await buildSubmissionProperties(svc, {
          email,
          current,
          contact: {
            first_name: (payload.metadata?.first_name as string | undefined),
            last_name:  (payload.metadata?.last_name  as string | undefined),
            company:    (payload.metadata?.company    as string | undefined),
            phone:      (payload.metadata?.phone      as string | undefined),
          },
          workflow: {
            submission_id: inserted.id,
            // Customer report (same rule as the dashboard); gating drops it when locked/trial.
            report_url: await (await import("@/lib/hub/report-control.server")).customerReportUrlFor({ id: inserted.id, assessment_key: payload.assessment_key, metadata: mergedMetadata }),
            report_locked: isReportLocked({ report_unlocked_override: null, metadata: mergedMetadata }, hasPaidSub),
            entitlement,
          },
        });

        const temperature = classifyLead(payload.score);
        const assessmentLabel = REGISTRY_BY_KEY[payload.assessment_key]?.displayName ?? payload.assessment_key;
        let hsContactId: string | null = null;
        let hsLeadId: string | null = null;
        let skippedProps: string[] = [];
        let queuedForRetry = false;

        try {
          const { id: hsId, skipped } = await upsertContactByEmail(email, props, { label: "GEM.IQ", detail: assessmentLabel });
          hsContactId = hsId;
          skippedProps = skipped;
          await svc.from("submissions").update({
            hubspot_contact_id: hsId,
            hubspot_synced_at: new Date().toISOString(),
            hubspot_sync_error: skipped.length ? `skipped_props:${skipped.join(",")}` : null,
          }).eq("id", inserted.id);
          if (user?.id) await svc.from("profiles").update({ hubspot_contact_id: hsId }).eq("id", user.id);

          const fname = (payload.metadata?.first_name as string | undefined) ?? "";
          const lname = (payload.metadata?.last_name as string | undefined) ?? "";
          const contactName = `${fname} ${lname}`.trim() || email;
          const lead = await createLeadForContact({
            contactId: hsId, contactName, assessmentLabel,
            score: payload.score ?? null, temperature,
          }).catch(e => { console.error("[submit] createLead error", e); return null; });
          hsLeadId = lead?.id ?? null;
        } catch (e: any) {
          console.error("[submit] hubspot upsert failed", e);
          await svc.from("submissions").update({ hubspot_sync_error: e.message }).eq("id", inserted.id);
          await svc.from("retry_queue").insert({
            job_type: "hubspot_upsert",
            submission_id: inserted.id,
            payload: { email, properties: props },
          });
          queuedForRetry = true;
        }

        await captureServer("assessment_submitted", user?.id ?? email, {
          email,
          assessment_key: payload.assessment_key,
          source: sourceFromRequest(request),
          signed_in: !!user?.id,
          score: payload.score ?? null,
          tier: payload.tier ?? null,
          entitlement,
          lead_temperature: temperature,
        });
        await captureServer(hsContactId ? "hubspot_synced" : "hubspot_sync_failed", user?.id ?? email, {
          assessment_key: payload.assessment_key,
          hubspot_contact_id: hsContactId,
          hubspot_lead_created: !!hsLeadId,
          skipped_properties: skippedProps.length,
          queued_for_retry: queuedForRetry,
        });

        // Always send the internal notification, regardless of HubSpot outcome —
        // except for automated end-to-end test addresses.
        const { isTestEmail } = await import("@/lib/hub/e2e/e2e.server");
        if (!(await isTestEmail(email))) await sendSubmissionNotification({
          submissionId: inserted.id,
          email,
          payload,
          hsContactId,
          hsLeadId,
          temperature,
          assessmentLabel,
          submittedAt: inserted.submitted_at,
        }).catch(e => console.error("[submit] notification wrapper failed", e));

        return json({
          id: inserted.id,
          hubspot_contact_id: hsContactId,
          hubspot_lead_id: hsLeadId,
          lead_temperature: temperature,
          skipped_properties: skippedProps,
          queued_for_retry: queuedForRetry,
          // Trial runs show score + tier; the full report unlocks when the plan starts.
          report_locked: isReportLocked({ report_unlocked_override: null, metadata: mergedMetadata }, hasPaidSub),
          // Hub-built report page (always available; IQs in "hub" report mode link here).
          report_url: `https://gemiq.globaledgemarkets.com/report/${inserted.id}`,
        }, queuedForRetry ? { status: 202 } : undefined, request);

      },
    },
  },
});
