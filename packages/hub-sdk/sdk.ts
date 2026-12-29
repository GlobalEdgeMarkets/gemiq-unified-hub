// AUTO-GENERATED — DO NOT EDIT.
// Source of truth: src/lib/hub/sdk.ts
// Regenerate with: node scripts/mirror-sdk.mjs

/**
 * @gemiq/hub-sdk — client for GEM.IQ Hub, used from every IQ subdomain.
 *
 * Standard flow inside an IQ assessment:
 *
 *   import { createHubClient } from "@gemiq/hub-sdk";
 *   const hub = createHubClient({ hubOrigin: "https://gemiq.globaledgemarkets.com" });
 *
 *   const status = await hub.subscription.check();
 *   if (!status.authenticated) {
 *     window.location.href = hub.loginUrl(window.location.href);
 *     return;
 *   }
 *   if (!status.active) {
 *     await hub.subscription.startCheckout("gemiq_complete_monthly", {
 *       successUrl: window.location.origin + "/resume?sid={CHECKOUT_SESSION_ID}",
 *       cancelUrl:  window.location.href,
 *     });
 *     return; // redirects to Stripe
 *   }
 *
 *   // ...run assessment...
 *   await hub.results.submit({
 *     email, assessment_key: "tariffiq", score, tier, dimensions,
 *     detail: { /* IQ-specific rich payload — mapped to HubSpot by the Hub *\/ },
 *   });
 */

export type AssessmentKey = string;

export interface HubUser { id: string; email: string | null; }
export interface HubSubscription {
  status: string; lookup_key: string | null;
  current_period_end: string | null; cancel_at_period_end: boolean | null;
  stripe_subscription_id: string | null;
  trial_ends_at?: string | null;
  trial_assessments_used?: number | null;
  trial_assessment_limit?: number | null;
}
export interface SubmissionPayload {
  email: string;
  assessment_key: AssessmentKey;
  score?: number | null;
  tier?: string | null;
  dimensions?: Record<string, number | string | null>;
  /** IQ-specific rich payload. Stored verbatim and mapped to HubSpot by the Hub. */
  detail?: Record<string, unknown>;
  answers?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  /** Public URL to a rendered PDF/HTML report. Shown in the internal notification email. */
  report_url?: string;
  /** Optional report text written by the IQ (1.8.0); used by Hub-built reports. */
  recommendations?: string[] | { summary?: string; strengths?: string[]; gaps?: string[]; recommendations?: string[]; next_steps?: string[] };
  submitted_at?: string;
  /** Unique id per finished attempt (1.11.0). A repeat submit with the same id returns the original result and is not counted again. */
  attempt_id?: string;
}
/** How a person gets into an assessment (manifest `access`, added in 1.15.0). */
export type HubAccessMode = "free_score" | "card_trial" | "paid_only";

export interface CheckStatus {
  authenticated: boolean;
  active: boolean;
  /** True when Stripe reports `trialing` — still counts as `active`. */
  trialing?: boolean;
  /** True when the trial's free-assessment quota has been consumed. */
  trial_exhausted?: boolean;
  /** Unconsumed one-time assessment credits ($179 purchases). */
  credits_available?: number;
  /** True when the user can run one more assessment right now (sub, trial, or credit). */
  entitled?: boolean;
  /** 1.15.0: the account's one free assessment is still unused. */
  free_available?: boolean;
  /** 1.15.0: the account confirmed its email with the Hub (needed for a free start). */
  email_confirmed?: boolean;
  /** 1.15.0, only when `check({ assessment })` is used: this assessment's access mode. */
  access_mode?: HubAccessMode;
  /** 1.15.0: start the assessment only when true; otherwise send the person to `next_url`. */
  can_start?: boolean;
  start_blocked_reason?: "sign_in" | "confirm_email" | "free_used" | "trial_used" | "plan_limit" | "payment_required" | null;
  /** 1.15.0: Hub page for a person who cannot start (already carries your `redirect`). */
  next_url?: string | null;
  user?: HubUser;
  subscription: HubSubscription | null;

}

export interface HubProfile {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  company: string | null;
  title: string | null;
  role: string | null;
  industry: string | null;
}
export type HubProfilePatch = Partial<Omit<HubProfile, "id" | "email" | "full_name">>;

/**
 * Canonical manifest published by the Hub at `/api/public/manifest`.
 * Every IQ should treat this as the source of truth for brand, pricing,
 * assessment routing, and deep links — no hard-coded copies.
 */
/**
 * Which track an assessment belongs to. Capability diagnostics score a function
 * every company runs; specialist diagnostics answer a narrow, domain-specific
 * question for companies with that exposure.
 */
export type HubTrack = "capability" | "specialist";

export interface HubManifest {
  version: string;
  etag?: string;
  served_at?: string;
  hub: {
    origin: string;
    docs_url: string;
    sdk_source: string;
    manifest_source: string;
    repo: string;
  };
  brand: {
    name: string;
    fonts: { heading: string; body: string };
    colors: Record<string, string>;
    logos: Record<string, string>;
    usage_rules: string[];
    /** Added in 1.7.0. */
    footer_links?: Array<{ label: string; url: string }>;
  };
  pricing: {
    currency: string;
    trial: {
      days: number;
      assessments_included: number;
      card_required: boolean;
      /** "score_and_tier": trial runs show score + tier; the full report unlocks when the plan starts. */
      report_access?: "full" | "score_and_tier";
    };
    /** 14-day money-back guarantee. Optional so older manifests still type-check. */
    guarantee?: { days: number; type: string };
    /** Editable wording, added in 1.7.0. Hide the sentence when a value is missing. */
    copy?: { checkout_cta?: string; guarantee_line?: string; trial_line?: string; plans_line?: string; growth_rule?: string };
    /** Single-assessment purchase (gemiq_single_assessment, $179). */
    one_time?: {
      id: string;
      name: string;
      amount: number;
      lookup_key: string;
    };
    plans: Array<{
      id: string;
      name: string;
      amount: number;
      interval: "month" | "quarter" | "year";
      lookup_key: string;
      /** Plan tier, added in 1.10.0: "growth" (limited picks) or "complete" (everything). */
      tier?: "growth" | "complete";
      /** How many different assessments the plan covers; null = all. Added in 1.10.0. */
      assessments_included?: number | null;
      /** Short "what's included" bullet lines shown on plan cards; omit to show none. Added in 1.14.1. */
      includes?: string[];
      /** Data-driven "Recommended" label; zero, one or several plans may set it. Added in 1.14.1. */
      recommended?: boolean;
    }>;
  };
  /** Track metadata, added in manifest 1.5.0. Optional for older manifests. */
  tracks?: Record<HubTrack, { label: string; blurb: string }>;
  assessments: Array<{ key: AssessmentKey; name: string; url: string; track?: HubTrack }>;
  deep_links: Record<string, string>;
  /**
   * Access modes, added in 1.15.0. Missing, or `enabled: false` → treat every assessment as "card_trial".
   * Rule: contracts.access_rule.
   */
  access?: {
    enabled: boolean;
    default_mode: HubAccessMode;
    /** `copy` (optional): the Hub's wording for this mode — start button, the small line beside it, and the label on a locked result. */
    apps: Record<AssessmentKey, { mode: HubAccessMode; copy?: { start_cta: string; start_note: string; locked_label: string } }>;
    /** Optional: false once free score is on — offer the 7-day trial only where the app's own mode is card_trial. */
    plans_offer_trial?: boolean;
    /** `locked_view` applies only to results whose entitlement is listed in `locked_view_applies_to` ("free"). */
    free: { assessments_per_account: number; locked_view: string; locked_view_applies_to?: string[] };
  };
  /** Live control set in GEM Hub Central Admin, added in 1.7.0. */
  control?: {
    global: { notice: string | null; notice_level: HubNoticeLevel };
    apps: Record<AssessmentKey, { paused: boolean; notice: string | null; notice_level: HubNoticeLevel; lifecycle: string }>;
  };
  /** Contracts each IQ app implements (status + purge links, PostHog events), added in 1.7.0. */
  contracts?: {
    status_endpoint: { method: string; path: string; auth_header: string; response: unknown };
    purge_endpoint: { method: string; path: string; auth_header: string; body: unknown };
    posthog_events: string[];
    control_fields: string;
    /** Added in 1.8.0. */
    report_fields?: string;
    submit_extras?: Record<string, string>;
    /** Added in 1.9.0. */
    content_endpoint?: { method: string; path: string; response: string };
    content_export?: { method: string; path: string; auth_header: string; response: string };
    scoring_rule?: string;
    /** Combined GEM.IQ score rule (additive, 2026-10-05). */
    composite_rule?: string;
    /** Optional methodology / "why we ask this" content fields (additive, 2026-10-05). */
    methodology?: string;
    /** Only the Hub writes to the CRM (documentation, added in 1.12.0). */
    crm_rule?: string;
  };
  /** Dimension ID registry, added in 1.12.0. Keys are permanent machine IDs; never join on titles. */
  dimensions?: {
    spine: string[];
    by_assessment: Partial<Record<AssessmentKey, string[]>>;
    rules: string;
  };
  /** Published Hub content version per IQ (null = none), added in 1.9.0. */
  content?: Record<AssessmentKey, number | null> | null;
  /** Live report settings set in GEM Hub Central Admin, added in 1.8.0. Null if unavailable. */
  report?: {
    global: HubReportSettings;
    apps: Record<AssessmentKey, HubReportSettings>;
  } | null;
}

export type HubReportSectionKey =
  | "summary" | "score_tier" | "dimensions" | "strengths" | "gaps" | "recommendations" | "next_steps" | "talk_to_gem";

export interface HubReportSettings {
  sections: Array<{ key: HubReportSectionKey; enabled: boolean }>;
  /** What a locked (trial) viewer sees. */
  trial_access: "score" | "score_tier" | "score_tier_dimensions";
  copy: {
    title_pattern: string;
    intro: string;
    disclaimer: string;
    closing_message: string;
    closing_cta: string;
    closing_url: string;
  };
  tiers: Array<{ key: string; label: string; min: number; color: string }>;
  /** "hub": link to the submit response's report_url instead of rendering a report. */
  mode: "app" | "hub";
}

export type HubNoticeLevel = "info" | "warning" | "critical";


export interface HubClientOptions {
  /** Origin of the GEM.IQ Hub, e.g. "https://gemiq.globaledgemarkets.com". */
  hubOrigin: string;
  /**
   * Automatically poll the Hub manifest in the browser and apply brand tokens
   * (colors, fonts, logo URLs) to the document — no per-IQ wiring required.
   * Defaults to `true`. Set `false` to opt out, or pass options to tune it.
   */
  autoSync?: boolean | { intervalMs?: number; applyBrand?: boolean; onChange?: (m: HubManifest) => void };
}

/**
 * Apply Hub brand tokens to the document, idempotently:
 *  - CSS variables `--gem-mint`, `--gem-navy`, ... on :root
 *  - `--gem-font-heading` / `--gem-font-body`
 *  - every `<img data-gem-logo>` / `<img data-gem-logo="light">` src
 * Safe to call repeatedly; no-op outside the browser.
 */
export function applyHubBrand(manifest: HubManifest): void {
  if (typeof document === "undefined" || !manifest?.brand) return;
  const { colors, fonts, logos } = manifest.brand;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(colors ?? {})) {
    root.style.setProperty(`--gem-${k.replace(/_/g, "-")}`, v);
  }
  if (fonts?.heading) root.style.setProperty("--gem-font-heading", `"${fonts.heading}"`);
  if (fonts?.body) root.style.setProperty("--gem-font-body", `"${fonts.body}"`);
  document.querySelectorAll<HTMLImageElement>("img[data-gem-logo]").forEach((img) => {
    const variant = (img.dataset.gemLogo || "standard").replace(/-/g, "_");
    const url = logos?.[variant] ?? logos?.standard;
    if (url && img.src !== url) img.src = url;
  });
}


export function createHubClient(opts: HubClientOptions) {

  const base = opts.hubOrigin.replace(/\/$/, "");
  const req = async (path: string, init: RequestInit = {}) => {
    const res = await fetch(base + path, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    const text = await res.text();
    const body = text ? JSON.parse(text) : null;
    if (!res.ok) throw Object.assign(new Error(body?.error ?? `HTTP ${res.status}`), { status: res.status, body });
    return body;
  };

  const client = {

    /** URL to send unauthenticated users to; returns to `returnTo` after auth. */
    loginUrl(returnTo: string, mode: "signin" | "signup" = "signin") {
      const u = new URL("/auth", base);
      u.searchParams.set("redirect", returnTo);
      u.searchParams.set("mode", mode);
      return u.toString();
    },
    /** Convenience: bounce the browser to the Hub sign-in page. */
    redirectToLogin(returnTo: string = typeof window !== "undefined" ? window.location.href : "/", mode: "signin" | "signup" = "signin") {
      if (typeof window === "undefined") throw new Error("redirectToLogin requires a browser");
      window.location.href = this.loginUrl(returnTo, mode);
    },
    auth: {
      signIn: (email: string, password: string) =>
        req("/api/public/auth/session", { method: "POST", body: JSON.stringify({ action: "signin", email, password }) }),
      signUp: (email: string, password: string, metadata?: Record<string, unknown>) =>
        req("/api/public/auth/session", { method: "POST", body: JSON.stringify({ action: "signup", email, password, metadata }) }),
      signOut: () => req("/api/public/auth/session", { method: "POST", body: JSON.stringify({ action: "signout" }) }),
    },
    subscription: {
      /**
       * Session + active subscription status. Pass `assessment` (and your page as
       * `redirect`) to also get `access_mode`, `can_start`, `start_blocked_reason` and `next_url`.
       */
      check: (opts?: { assessment?: string; redirect?: string }): Promise<CheckStatus> => {
        const q = new URLSearchParams();
        if (opts?.assessment) q.set("assessment", opts.assessment);
        if (opts?.redirect) q.set("redirect", opts.redirect);
        const qs = q.toString();
        return req(`/api/public/billing/check-subscription${qs ? `?${qs}` : ""}`, { method: "GET" });
      },

      /**
       * Poll `check()` until the subscription flips to active. Use on the
       * IQ's /resume page after Stripe checkout returns — the webhook usually
       * lands within ~1s but can lag a few seconds.
       */
      waitUntilActive: async function (opts: { timeoutMs?: number; intervalMs?: number } = {}) {
        const timeout = opts.timeoutMs ?? 15_000;
        const interval = opts.intervalMs ?? 800;
        const started = Date.now();
        // eslint-disable-next-line no-constant-condition
        while (true) {
          const s = await this.check();
          if (s.active) return s;
          if (Date.now() - started > timeout) return s;
          await new Promise(r => setTimeout(r, interval));
        }
      },

      /**
       * Create a Stripe checkout session and REDIRECT the browser to it.
       * `successUrl` / `cancelUrl` may include Stripe's `{CHECKOUT_SESSION_ID}`
       * placeholder for the IQ's /resume page.
       *
       * Pass `trial: true` to start a 7-day trial (card required, 1 free
       * assessment across any IQ, auto-converts to paid on day 7).
       */
      startCheckout: async function (
        lookup_key: string,
        opts: { successUrl: string; cancelUrl: string; trial?: boolean },
      ) {
        const { url } = await req("/api/public/billing/create-checkout", {
          method: "POST",
          body: JSON.stringify({
            lookup_key,
            success_url: opts.successUrl,
            cancel_url: opts.cancelUrl,
            ...(opts.trial ? { trial: true } : {}),
          }),
        });
        if (typeof window === "undefined") return { url };
        window.location.href = url;
        return { url };
      },

      /**
       * One-time $179 purchase covering a single assessment (any IQ).
       * Redirects to Stripe Checkout in `payment` mode — no subscription.
       */
      buySingleAssessment: async function (
        opts: { successUrl: string; cancelUrl: string; assessmentKey?: string },
      ) {
        const { url } = await req("/api/public/billing/create-checkout", {
          method: "POST",
          body: JSON.stringify({
            lookup_key: "gemiq_single_assessment",
            success_url: opts.successUrl,
            cancel_url: opts.cancelUrl,
            ...(opts.assessmentKey ? { assessment_key: opts.assessmentKey } : {}),
          }),
        });
        if (typeof window === "undefined") return { url };
        window.location.href = url;
        return { url };
      },

      /** Legacy alias: returns the session { url, id } without redirecting. */
      createCheckout: (lookup_key: string, success_url: string, cancel_url: string) =>
        req("/api/public/billing/create-checkout", { method: "POST", body: JSON.stringify({ lookup_key, success_url, cancel_url }) }),

      /** Open Stripe customer portal (redirects). */
      openPortal: async function (return_url: string) {
        const { url } = await req("/api/public/billing/create-portal-session", {
          method: "POST",
          body: JSON.stringify({ return_url }),
        });
        if (typeof window !== "undefined") window.location.href = url;
        return { url };
      },
    },
    profile: {
      /** Fetch the signed-in user's Hub profile (prefill IQ forms with this). */
      get: (): Promise<{ profile: HubProfile | null; error?: string }> =>
        req("/api/public/profile", { method: "GET" }).catch(() => ({ profile: null })),
      /** Persist edits to the Hub profile (call this after an IQ collects new fields). */
      update: (patch: HubProfilePatch): Promise<{ profile: HubProfile }> =>
        req("/api/public/profile", { method: "PATCH", body: JSON.stringify(patch) }),
    },
    results: {
      submit: (payload: SubmissionPayload) =>
        req("/api/public/submissions/submit", { method: "POST", body: JSON.stringify(payload) }),
      /** Lock status of one submission (1.11.0) — the only reliable unlock signal after checkout. */
      status: (id: string): Promise<{ id: string; report_locked: boolean; entitlement: string | null }> =>
        req(`/api/public/submissions/status?id=${encodeURIComponent(id)}`, { method: "GET" }),
      /** Signed-in user's submission history. */
      history: async () => {
        const r = await req("/api/public/submissions/history", { method: "GET" }).catch(() => ({ submissions: [] }));
        return r;
      },
      /**
       * Submit results and, if the trial's free-assessment quota is exhausted,
       * automatically redirect the user into Stripe checkout to upgrade —
       * no custom try/catch required in the IQ app.
       *
       * Returns the Hub's submission response on success, or `{ upgraded: true }`
       * if the browser was redirected to Stripe. Any other error rethrows.
       *
       * Example:
       *   const r = await hub.results.submitOrUpgrade(payload, {
       *     upgradeLookupKey: "gemiq_complete_monthly",
       *     successUrl: window.location.origin + "/resume?sid={CHECKOUT_SESSION_ID}",
       *     cancelUrl:  window.location.href,
       *   });
       *   if ("upgraded" in r) return; // browser is navigating away
       */
      submitOrUpgrade: async function (
        payload: SubmissionPayload,
        opts: {
          upgradeLookupKey?: string;
          successUrl: string;
          cancelUrl: string;
          /** Called just before redirecting so the IQ can show a toast/modal. */
          onTrialExhausted?: () => void | Promise<void>;
        },
      ): Promise<{ upgraded: true } | Awaited<ReturnType<typeof req>>> {
        try {
          return await req("/api/public/submissions/submit", {
            method: "POST",
            body: JSON.stringify(payload),
          });
        } catch (e) {
          if (!isTrialLimitError(e)) throw e;
          if (opts.onTrialExhausted) await opts.onTrialExhausted();
          const { url } = await req("/api/public/billing/create-checkout", {
            method: "POST",
            body: JSON.stringify({
              lookup_key: opts.upgradeLookupKey ?? "gemiq_complete_monthly",
              success_url: opts.successUrl,
              cancel_url: opts.cancelUrl,
            }),
          });
          if (typeof window !== "undefined") window.location.href = url;
          return { upgraded: true };
        }
      },
    },

    /**
     * Centralized manifest: brand tokens, pricing, deep links, assessment
     * registry, and SDK version. IQs should poll this on boot and on a
     * schedule (default 5 min) to stay in sync — never hard-code brand or
     * pricing values locally.
     */
    manifest: {
      /** Fetch the current manifest. Uses `If-None-Match` when `etag` is supplied. */
      get: async (opts: { etag?: string } = {}): Promise<{ manifest: HubManifest | null; etag: string | null; notModified: boolean }> => {
        const res = await fetch(base + "/api/public/manifest", {
          method: "GET",
          headers: opts.etag ? { "if-none-match": opts.etag } : {},
        });
        if (res.status === 304) return { manifest: null, etag: opts.etag ?? null, notModified: true };
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
        const manifest = (await res.json()) as HubManifest;
        return { manifest, etag: res.headers.get("etag"), notModified: false };
      },

      /**
       * Poll the manifest on an interval. Calls `onChange` only when the
       * `etag` (or `version`) changes. Returns a stop() function.
       *
       *   const stop = hub.manifest.watch(
       *     { intervalMs: 5 * 60_000 },
       *     (next, prev) => applyBrandTokens(next),
       *   );
       */
      watch: function (
        opts: { intervalMs?: number; immediate?: boolean } = {},
        onChange: (next: HubManifest, previous: HubManifest | null) => void | Promise<void>,
      ): () => void {
        const interval = Math.max(30_000, opts.intervalMs ?? 5 * 60_000);
        let etag: string | undefined;
        let previous: HubManifest | null = null;
        let stopped = false;

        const tick = async () => {
          if (stopped) return;
          try {
            const { manifest, etag: nextEtag, notModified } = await this.get({ etag });
            if (!notModified && manifest) {
              const changed = !previous || previous.version !== manifest.version || etag !== (nextEtag ?? undefined);
              etag = nextEtag ?? undefined;
              if (changed) {
                await onChange(manifest, previous);
                previous = manifest;
              }
            }
          } catch {
            /* swallow poll errors — try again next interval */
          }
        };

        if (opts.immediate !== false) void tick();
        const handle = typeof window !== "undefined" ? window.setInterval(tick, interval) : setInterval(tick, interval);
        return () => { stopped = true; clearInterval(handle as ReturnType<typeof setInterval>); };
      },
    },

  };

  // --- Automatic central sync -------------------------------------------
  // Previously each IQ had to call `hub.manifest.watch(...)` itself, so in
  // practice nobody did and central changes never propagated. It is now on
  // by default: one poller per client, browser-only, self-healing.
  const sync = opts.autoSync ?? true;
  if (sync !== false && typeof window !== "undefined") {
    const cfg = typeof sync === "object" ? sync : {};
    client.manifest.watch({ intervalMs: cfg.intervalMs ?? 5 * 60_000 }, (next) => {
      if (cfg.applyBrand !== false) applyHubBrand(next);
      cfg.onChange?.(next);
      window.dispatchEvent(new CustomEvent("gemiq:manifest", { detail: next }));
    });
    // Re-check as soon as the tab regains focus so a user never sits on a
    // stale price/brand for up to a full interval.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        void client.manifest.get().then(({ manifest }) => {
          if (manifest && cfg.applyBrand !== false) applyHubBrand(manifest);
        }).catch(() => {});
      }
    });
  }

  return client;
}


/**
 * Type guard for the 402 `trial_limit_reached` error thrown by `results.submit`.
 * Use directly, or call `results.submitOrUpgrade` to handle the upgrade automatically.
 */
export function isTrialLimitError(e: unknown): e is Error & {
  status: 402;
  body: { error: "trial_limit_reached"; [k: string]: unknown };
} {
  const err = e as { status?: number; body?: { error?: string } } | null | undefined;
  return !!err && err.status === 402 && err.body?.error === "trial_limit_reached";
}

/**
 * Type guard for the 1.15.0 refusals thrown by `results.submit`:
 * 402 `free_limit_reached` / `payment_required` (send the person to `body.unlock_url`)
 * and 403 `email_not_confirmed` (send them to `body.confirm_url`).
 */
export function isAccessRefusal(e: unknown): e is Error & {
  status: 402 | 403;
  body: { error: "free_limit_reached" | "payment_required" | "email_not_confirmed"; unlock_url?: string; confirm_url?: string; [k: string]: unknown };
} {
  const err = e as { status?: number; body?: { error?: string } } | null | undefined;
  return !!err && ["free_limit_reached", "payment_required", "email_not_confirmed"].includes(err.body?.error ?? "");
}
