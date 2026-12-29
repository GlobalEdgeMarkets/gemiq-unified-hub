import { createFileRoute } from "@tanstack/react-router";
import { getAccessView } from "@/lib/free-access.functions";
import { FREE_RESULT_SHOWS, modeOf } from "@/lib/access-wording";
import { MODE_LABELS } from "@/lib/access-mode";
import { HubHeader } from "@/components/HubHeader";
import { IQ_PRODUCTS, TIER_SCALE, TRACK_META, CAPABILITY_IQS, SPECIALIST_IQS } from "@/lib/iq-catalog";
import manifest from "@/lib/hub/manifest.json";
import { buildHead } from "@/lib/seo";
import {
  GROWTH_PRICE,
  GROWTH_PICKS,
  COMPLETE_MONTHLY_PRICE,
  COMPLETE_ANNUAL_PRICE,
  ONE_TIME,
  ONE_TIME_PRICE,
  TRIAL_DAYS,
  TRIAL_PHRASE,
  GUARANTEE_DAYS,
  GUARANTEE_LABEL,
} from "@/lib/pricing";

/** Everything below is derived — never retype a value that lives in the catalog or manifest. */
const IQ_COUNT = IQ_PRODUCTS.length;
const IQ_NAMES = IQ_PRODUCTS.map((p) => p.name).join(", ");
const IQ_KEYS_COMMENT = IQ_PRODUCTS.map((p) => `"${p.key}"`).join(" | ");
const TIER_UNION = TIER_SCALE.map((t) => `"${t}"`).join(" | ");
const PRIMARY_KEY = IQ_PRODUCTS[0].key;
const TRACK_SUMMARY = `${CAPABILITY_IQS.length} ${TRACK_META.capability.label.toLowerCase()} and ${SPECIALIST_IQS.length} ${TRACK_META.specialist.label.toLowerCase()}`;
/** Trial length must never print "undefined" into SEO or a social card. */
const TRIAL_CLAUSE = TRIAL_DAYS ? `the ${TRIAL_DAYS}-day trial` : "the free trial";

export const Route = createFileRoute("/docs")({
  loader: () => getAccessView(),
  head: () =>
    buildHead({
      title: "GEM.IQ Hub — Developer Docs (Trial + Submit)",
      path: "/docs",
      description: `How the ${IQ_COUNT} live GEM.IQ assessments (${IQ_NAMES}) start ${TRIAL_CLAUSE} and submit results via @gemiq/hub-sdk.`,
      ogTitle: "GEM.IQ Hub — Developer Docs",
      ogDescription: `SDK integration guide for ${TRIAL_CLAUSE}, checkout, and result submission across all GEM.IQ assessments.`,
      ogType: "article",
      twitterCard: "summary",
      twitterText: true,
      twitterDescription: `SDK integration guide for ${TRIAL_CLAUSE}, checkout, and result submission.`,
    }),
  component: DocsPage,
});


function Code({ children }: { children: string }) {
  return (
    <pre className="my-4 overflow-x-auto rounded-lg border border-white/10 bg-[#0b1020] p-4 text-[13px] leading-relaxed text-slate-100">
      <code>{children}</code>
    </pre>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-white/10 py-10 first:border-t-0">
      <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-300">
        {children}
      </div>
    </section>
  );
}

function DocsPage() {
  const access = Route.useLoaderData();
  return (
    <div className="min-h-screen bg-[#0a0f1f] text-slate-200">
      <HubHeader />
      <main className="mx-auto max-w-4xl px-6 py-12">
        <header className="pb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Developer Docs
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-5xl">
            Start the {TRIAL_PHRASE} &amp; submit results
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            For all {IQ_COUNT} live IQs — {IQ_NAMES} ({TRACK_SUMMARY}) — and any future IQ. Everything
            runs through <code className="rounded bg-white/10 px-1.5 py-0.5">@gemiq/hub-sdk</code>{" "}
            — no direct Stripe, Supabase, or HubSpot calls from your IQ.
          </p>


          <nav className="mt-6 flex flex-wrap gap-2 text-sm">
            {[
              ["install", "1. Install"],
              ["init", "2. Initialize"],
              ["gate", "3. Gate the assessment"],
              ["trial", "4. Start the trial"],
              ["resume", "5. Resume page"],
              ["submit", "6. Submit results"],
              ["limits", "7. Trial limits"],
              ["deeplink", "8. Deep links"],
              ["manifest", "9. Central manifest"],
              ["reference", "Reference"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300 hover:bg-white/10"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>

        <Section id="install" title="1. Install the SDK (auto-pull)">
          <p>
            The Hub owns the SDK. Your IQ pulls it on every build so you always ship against
            the current contract.
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Copy <code>packages/hub-sdk/pull-hub-sdk.mjs</code> from the Hub repo into your
              IQ at <code>scripts/pull-hub-sdk.mjs</code>.
            </li>
            <li>Add scripts to your IQ's <code>package.json</code>:</li>
          </ol>
          <Code>{`{
  "scripts": {
    "pull:hub-sdk": "node scripts/pull-hub-sdk.mjs",
    "prebuild":     "node scripts/pull-hub-sdk.mjs"
  }
}`}</Code>
          <p>
            Run <code>node scripts/pull-hub-sdk.mjs</code> once locally. It writes{" "}
            <code>src/lib/hub.ts</code>. Never edit that file — it's regenerated on every build.
          </p>
        </Section>

        <Section id="init" title="2. Initialize the client">
          <Code>{`// src/lib/hub-client.ts
import { createHubClient } from "@/lib/hub";

export const hub = createHubClient({
  hubOrigin: "https://gemiq.globaledgemarkets.com",
});`}</Code>
          <p>
            Because the Hub sets its auth cookie on <code>.globaledgemarkets.com</code>, every
            IQ subdomain sees the same session — no token passing.
          </p>
        </Section>

        <Section id="gate" title="3. Gate the assessment on session + subscription">
          <p>Call this at the entry point of the assessment (or any paywalled page):</p>
          <Code>{`const status = await hub.subscription.check();

if (!status.authenticated) {
  return hub.redirectToLogin(window.location.href);
}

if (!status.active) {
  // Not subscribed and not trialing — send them to checkout.
  await hub.subscription.startCheckout("gemiq_complete_monthly", {
    successUrl: window.location.origin + "/resume?sid={CHECKOUT_SESSION_ID}",
    cancelUrl:  window.location.href,
  });
  return; // browser navigates to Stripe
}

// status.active === true → let the assessment run.`}</Code>
          <p>
            <code>status.active</code> is <code>true</code> for both{" "}
            <code>active</code> and <code>trialing</code> Stripe states.
          </p>
        </Section>

        {access.enabled && (
          <Section id="access" title="Access modes: free score, card trial or paid only">
            <p>
              Each assessment has an access mode, set in the Hub and read from the manifest at{" "}
              <code>access.apps[key].mode</code>. Current modes:{" "}
              {IQ_PRODUCTS.map((p) => `${p.name}: ${MODE_LABELS[modeOf(access, p.key)]}`).join(" · ")}.
            </p>
            <p>{manifest.contracts.access_rule}</p>
            <p>
              The trial steps below apply only to assessments whose mode is <code>card_trial</code>. A free result shows {FREE_RESULT_SHOWS}.
            </p>
          </Section>
        )}

        <Section id="trial" title={`4. Start the ${TRIAL_PHRASE}`}>
          <p>
            Add a <strong>Start {TRIAL_PHRASE}</strong> button next to your existing subscribe
            CTA. Pass <code>trial: true</code>:
          </p>
          <Code>{`await hub.subscription.startCheckout("gemiq_complete_monthly", {
  successUrl: window.location.origin + "/resume?sid={CHECKOUT_SESSION_ID}",
  cancelUrl:  window.location.href,
  trial: true,
});`}</Code>
          <p>
            Use <code>gemiq_growth_monthly</code> or <code>gemiq_complete_annual</code> for the other plans. Card is required
            up-front
            {TRIAL_DAYS ? `; the subscription auto-converts on day ${TRIAL_DAYS}` : "; the subscription auto-converts when the trial ends"}
            . Stripe sends the reminder email 3 days before conversion automatically.
          </p>

          <p>
            Trial ships <strong>one free assessment across any IQ</strong> — enforced by the
            Hub, not by your IQ. A trial assessment is scored (score and tier are always shown), but
            the submit response returns <code>report_locked: true</code>: show the score and tier, and
            hold back the full report until the plan starts. Submission history re-computes{" "}
            <code>report_locked</code>, so the report unlocks automatically once the trial converts.
          </p>
        </Section>

        <Section id="resume" title="5. Resume page after Stripe returns">
          <p>
            Stripe redirects back to your <code>successUrl</code> with{" "}
            <code>?sid=&lt;checkout_session_id&gt;</code>. The webhook usually lands within a
            second but can lag a few. Poll until active:
          </p>
          <Code>{`// /resume route
const status = await hub.subscription.waitUntilActive({ timeoutMs: 15000 });
if (status.active) {
  router.replace("/start");
} else {
  showRetryButton();
}`}</Code>
        </Section>

        <Section id="submit" title="6. Submit results">
          <p>At the end of the assessment:</p>
          <Code>{`await hub.results.submit({
  email: user.email,
  assessment_key: "${PRIMARY_KEY}", // one of: ${IQ_KEYS_COMMENT}
  score,
  tier,          // canonical 5-tier scale, lowercase: ${TIER_UNION}
  dimensions,    // { [dimensionKey]: number }
  detail: {
    // IQ-specific rich payload — stored verbatim, mapped to gem_* HubSpot properties
    // by the Hub's registry entry for this IQ.
  },
  metadata: { first_name, last_name, company },
  report_url: "https://.../report.pdf", // shown in internal notification email
});`}</Code>
          <p>The Hub handles all of the following — you do not:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Dedupe (10-minute window per email + IQ)</li>
            <li>DB insert into <code>submissions</code></li>
            <li>HubSpot contact upsert with <code>gem_*</code> properties</li>
            <li>
              HubSpot Lead creation: <strong>Warm</strong> on every submit,{" "}
              <strong>Hot</strong> when <code>score ≥ 80</code>
            </li>
            <li>
              Internal notification email to <code>info@globaledgemarkets.com</code> and{" "}
              <code>alexr@globaledgemarkets.com</code>
            </li>
            <li>Retry queue on HubSpot failure</li>
            <li>Trial assessment counter increment</li>
          </ul>
        </Section>

        <Section id="limits" title="7. Handling the trial limit (402)">
          <p>
            Once a trialing user consumes their one free assessment,{" "}
            <code>hub.results.submit()</code> throws with{" "}
            <code>status === 402</code> and{" "}
            <code>body.error === "trial_limit_reached"</code>. Prompt an upgrade:
          </p>
          <Code>{`try {
  await hub.results.submit(payload);
} catch (e: any) {
  if (e.status === 402 && e.body?.error === "trial_limit_reached") {
    // Trial exhausted — upgrade to full subscription (no trial flag).
    await hub.subscription.startCheckout("gemiq_complete_monthly", {
      successUrl: window.location.origin + "/resume?sid={CHECKOUT_SESSION_ID}",
      cancelUrl:  window.location.href,
    });
    return;
  }
  throw e;
}`}</Code>
          <p>Optional UX polish using <code>status</code>:</p>
          <Code>{`const status = await hub.subscription.check();

if (status.trialing) {
  // Show "Trial — 1 free assessment" badge in your header
}
if (status.trial_exhausted) {
  // Swap the primary CTA to "Upgrade to continue"
}`}</Code>
        </Section>

        <Section id="deeplink" title="8. Deep-link straight to signup + trial">
          <p>
            Marketing pages and blog CTAs can send visitors directly into the Hub signup with
            the trial preselected:
          </p>
          <Code>{`${manifest.deep_links.signup_trial_monthly}
${manifest.deep_links.signup_trial_quarterly}   // quarterly is the default plan
${manifest.deep_links.signup_trial_annual}
${manifest.deep_links.buy_single_assessment}
${manifest.deep_links.unlock}   // locked result → plan choice → checkout → back`}</Code>
          <p>Add <code>&redirect=</code> with your URL-encoded page address to any trial or purchase link (for unlock, replace <code>{"{return_url}"}</code>). The Hub runs checkout, then returns there; only registered IQ hosts are honoured. Direct SDK checkout calls from registered IQ sites still work until every IQ has moved to these links.</p>
          {TRIAL_DAYS !== undefined && (
            <p>
              After signup, the Hub auto-initiates Stripe checkout with{" "}
              <code>trial_period_days: {TRIAL_DAYS}</code> on the chosen plan.
            </p>
          )}

        </Section>

        <Section id="manifest" title="9. Central manifest — brand, pricing, deep links">
          <p>
            The Hub publishes a single manifest at{" "}
            <code>/api/public/manifest</code> that every IQ should treat as the source of
            truth for brand tokens, pricing, deep links, and the assessment registry.
            The manifest is also committed to GitHub at{" "}
            <code>src/lib/hub/manifest.json</code> so IQ builds can pin it.
          </p>

          <h3 className="mt-6 font-display text-lg font-semibold text-white">
            Build-time pull (recommended)
          </h3>
          <p>
            The updated <code>pull-hub-sdk.mjs</code> now pulls both the SDK and the
            manifest on every build, and fails the build if your IQ's local manifest is
            ahead of the Hub's:
          </p>
          <Code>{`↓ SDK      https://raw.githubusercontent.com/.../sdk.ts
↓ manifest https://raw.githubusercontent.com/.../manifest.json
✓ wrote src/lib/hub.ts
✓ wrote src/lib/hub-manifest.json (v${manifest.version})`}</Code>
          <p>Use it in your IQ:</p>
          <Code>{`import manifest from "@/lib/hub-manifest.json";

// Brand tokens straight from the Hub
document.documentElement.style.setProperty("--gem-mint", manifest.brand.colors.mint);
document.documentElement.style.setProperty("--gem-navy", manifest.brand.colors.navy);

// Pricing — never hard-code
const monthly = manifest.pricing.plans.find(p => p.interval === "month");`}</Code>

          <h3 className="mt-6 font-display text-lg font-semibold text-white">
            Runtime polling — live updates without a redeploy
          </h3>
          <p>
            Subscribe to changes so brand, pricing, and deep-link updates propagate to
            already-loaded IQ sessions:
          </p>
          <Code>{`import { createHubClient } from "@/lib/hub";
import initial from "@/lib/hub-manifest.json";

const hub = createHubClient({ hubOrigin: initial.hub.origin });

const stop = hub.manifest.watch(
  { intervalMs: 5 * 60_000 },  // 5 min; server sends 304 when unchanged
  (next, previous) => {
    console.log("Hub manifest changed", previous?.version, "→", next.version);
    applyBrandTokens(next.brand);
    refreshPricingUI(next.pricing);
  },
);

// stop() on unmount if needed`}</Code>
          <p className="text-sm text-slate-400">
            The endpoint sets a strong <code>ETag</code> and{" "}
            <code>Cache-Control: max-age=60, stale-while-revalidate=600</code>, and
            responds with <code>304</code> when the client's{" "}
            <code>If-None-Match</code> matches — polling is effectively free.
          </p>

          <h3 className="mt-6 font-display text-lg font-semibold text-white">Manifest shape</h3>
          <Code>{`{
  version: "${manifest.version}",
  etag: "\\"${manifest.version}-<hash>\\"",
  served_at: "<ISO timestamp>",
  hub:   { origin, docs_url, sdk_source, manifest_source, repo },
  brand: { name, fonts, colors, logos, usage_rules },
  pricing: {
    currency,
    trial:     { days${TRIAL_DAYS ? `: ${TRIAL_DAYS}` : ""}, assessments_included, card_required },
    guarantee: { days${GUARANTEE_DAYS ? `: ${GUARANTEE_DAYS}` : ""}, type: "money_back" },
    one_time:  { id, name, amount${ONE_TIME ? `: ${ONE_TIME.amount}` : ""}, lookup_key },
    plans: [{ id, name, tier, amount, interval, assessments_included, lookup_key }]   // tier: "growth" | "complete"
  },
  tracks: {
    capability: { label, blurb },
    specialist: { label, blurb }
  },
  assessments: [{ key, name, url, track }],   // track: "capability" | "specialist"
  deep_links: {
    signup_trial_monthly, signup_trial_quarterly, signup_trial_annual,
    buy_single_assessment, login,
    portal, dashboard,   // both open the Hub dashboard
    manage_billing       // dashboard?billing=1 opens the Stripe billing portal
  }
}`}</Code>


          <h3 className="mt-6 font-display text-lg font-semibold text-white">
            GitHub sources of truth
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Playbook (v1.5 — source of truth) —{" "}
              <a
                href="https://github.com/GlobalEdgeMarkets/gemiq-unified-hub/blob/main/PLAYBOOK.md"
                target="_blank"
                rel="noreferrer"
                className="text-gem-mint underline underline-offset-4"
              >
                <code>PLAYBOOK.md</code>
              </a>{" "}
              — {TRACK_SUMMARY}, 8–9 dimensions, canonical 5-tier model, pricing
            </li>
            <li>SDK — <code>packages/hub-sdk/sdk.ts</code></li>
            <li>Manifest — <code>src/lib/hub/manifest.json</code> (semver — bump on every change)</li>
            <li>Puller — <code>packages/hub-sdk/pull-hub-sdk.mjs</code> (copy into each IQ)</li>
            <li>Repo — <code>GlobalEdgeMarkets/gemiq-unified-hub</code></li>
          </ul>

        </Section>

        <Section id="reference" title="Reference">
          <h3 className="font-display text-lg font-semibold text-white">SDK surface</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li><code>hub.subscription.check()</code> → <code>CheckStatus</code></li>
            <li>
              <code>hub.subscription.startCheckout(lookup_key, {`{ successUrl, cancelUrl, trial? }`})</code>
            </li>
            <li><code>hub.subscription.waitUntilActive({`{ timeoutMs?, intervalMs? }`})</code></li>
            <li><code>hub.subscription.openPortal(returnUrl)</code></li>
            <li><code>hub.results.submit(payload)</code></li>
            <li><code>hub.results.history()</code></li>
            <li><code>hub.profile.get()</code> / <code>hub.profile.update(patch)</code></li>
            <li><code>hub.manifest.get({`{ etag? }`})</code> — one-shot fetch with 304 support</li>
            <li><code>hub.manifest.watch({`{ intervalMs? }`}, onChange)</code> — live polling</li>
            <li><code>hub.redirectToLogin(returnTo, mode?)</code></li>
          </ul>

          <h3 className="mt-6 font-display text-lg font-semibold text-white">Stripe lookup keys</h3>
          <ul className="list-disc space-y-1 pl-5">
            {GROWTH_PRICE && (
              <li><code>gemiq_growth_monthly</code> — Growth, {GROWTH_PRICE}/mo, {GROWTH_PICKS} assessments (the first {GROWTH_PICKS} different ones taken); a 4th returns 402 <code>plan_limit_reached</code></li>
            )}
            {COMPLETE_MONTHLY_PRICE && (
              <li><code>gemiq_complete_monthly</code> — Complete, {COMPLETE_MONTHLY_PRICE}/mo (default)</li>
            )}
            {COMPLETE_ANNUAL_PRICE && (
              <li><code>gemiq_complete_annual</code> — Complete, {COMPLETE_ANNUAL_PRICE}/yr</li>
            )}
            {ONE_TIME_PRICE && (
              <li>
                <code>gemiq_single_assessment</code> — {ONE_TIME_PRICE} one-time
                {GUARANTEE_LABEL ? `, ${GUARANTEE_LABEL}` : ""}
              </li>
            )}
          </ul>


          <h3 className="mt-6 font-display text-lg font-semibold text-white">CheckStatus shape</h3>
          <Code>{`{
  authenticated: boolean;
  active: boolean;          // true for "active" OR "trialing"
  trialing?: boolean;
  trial_exhausted?: boolean;
  user?: { id, email };
  subscription: {
    status, lookup_key, current_period_end, cancel_at_period_end,
    stripe_subscription_id,
    trial_ends_at, trial_assessments_used, trial_assessment_limit
  } | null;
}`}</Code>

          <h3 className="mt-6 font-display text-lg font-semibold text-white">
            Canonical tier vocabulary
          </h3>
          <p>
            The only accepted values for <code>tier</code>, lowest to highest. Submit these
            exact lowercase strings — anything else has to be guessed at on the Hub side.
          </p>
          <Code>{TIER_SCALE.join("  →  ")}</Code>

          <p className="mt-6 text-sm text-slate-400">
            Full integration guide including HubSpot property registration and legacy user
            import lives in <code>INTEGRATING.md</code> in the Hub repo. The suite-level
            source of truth — {TRACK_SUMMARY}, the 8–9 dimension standard, the canonical
            five-tier model and pricing — is{" "}
            <a
              href="https://github.com/GlobalEdgeMarkets/gemiq-unified-hub/blob/main/PLAYBOOK.md"
              target="_blank"
              rel="noreferrer"
              className="text-gem-mint underline underline-offset-4"
            >
              PLAYBOOK.md (v1.5)
            </a>
            .
          </p>

        </Section>
      </main>
    </div>
  );
}
