import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getSessionStatus } from "@/lib/session-status.functions";
import { z } from "zod";
import { iqContextFromReturnUrl, priceLineFor } from "@/lib/hub/iq-context";
import { modeOf, signupNotice } from "@/lib/access-wording";
import { HubHeader } from "@/components/HubHeader";
import { ACCENT, IQ_PRODUCTS } from "@/lib/iq-catalog";
import { buildHead } from "@/lib/seo";
import { identifyUser, track } from "@/lib/analytics";
import { intentOf, nextStep, planStateOf } from "@/lib/auth-checkout";
import { getFlowContext } from "@/lib/checkout-flow.functions";
import { resolvePlan, DEFAULT_TRIAL_PLAN } from "@/lib/plan-aliases";
import { startCheckout } from "@/lib/checkout-client";
import { PRICING } from "@/lib/pricing";
import { beginFreeStart, getAccessView } from "@/lib/free-access.functions";

const searchSchema = z.object({
  // External links (IQ sites, WordPress) send plain `?trial=1`, which the router
  // parses as a number — coerce every field and never throw, so a bad link can't 500 the page.
  redirect: z.preprocess((v) => (v == null ? v : String(v)), z.string().optional()).catch(undefined),
  mode: z.enum(["signin", "signup"]).optional().catch(undefined),
  /** "1" when arriving from the "Start 7-day trial" CTA. Kicks off trial checkout after signup. */
  trial: z.preprocess((v) => (v == null ? v : String(v)), z.string().optional()).catch(undefined),
  /** Plan name or lookup key; old names are mapped in src/lib/plan-aliases.ts only. */
  plan: z.preprocess((v) => (v == null ? v : String(v)), z.string().max(80).optional()).catch(undefined),
  /** "single" when arriving from the one-time $179 CTA. Starts payment checkout. */
  buy: z.enum(["single"]).optional().catch(undefined),
  /** "1" when arriving from a free-score link: no card, Hub email check, then back to the assessment. */
  free: z.preprocess((v) => (v == null ? v : String(v)), z.string().optional()).catch(undefined),
});

/** Canonical DISPLAY_ORDER, derived — never hand-listed. */
const IQ_NAMES = IQ_PRODUCTS.map((p) => p.name).reduce((acc, name, i, arr) =>
  i === 0 ? name : i === arr.length - 1 ? `${acc}, and ${name}` : `${acc}, ${name}`,
"");


export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ redirect: search.redirect }),
  // Return address is checked on the server against the app registry; unknown hosts → dashboard.
  loader: async ({ deps }) => {
    const [flow, access] = await Promise.all([getFlowContext({ data: { url: deps.redirect } }), getAccessView()]);
    return { ...flow, access };
  },
  head: () =>
    buildHead({
      title: "Sign in — GEM.IQ Hub",
      description: `One account across every GEM.IQ assessment — ${IQ_NAMES}.`,
      ogTitle: "GEM.IQ Hub — Sign in",
      ogDescription: "One identity across all GEM.IQ assessments.",
    }),
  component: AuthPage,
});

/** Derived from the catalog — never hand-maintained. PLAYBOOK §1: one display order everywhere. */
const IQ_LIST = IQ_PRODUCTS.map((p) => ({
  key: p.key,
  name: p.name,
  blurb: p.tagline,
  accent: ACCENT[p.accent].hex,
}));

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const { url: safeReturn, flowOn, access } = Route.useLoaderData();
  const iq = iqContextFromReturnUrl(safeReturn);
  const iqMode = iq ? modeOf(access, iq.key) : "card_trial";
  const defaultMode = search.mode ?? (iq ? "signup" : "signin");
  const [mode, setMode] = useState<"signin" | "signup">(defaultMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [company, setCompany] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const checkSession = useServerFn(getSessionStatus);

  const [resuming, setResuming] = useState(false);
  const beginFree = useServerFn(beginFreeStart);
  /** Free start: the confirm email has been sent to this address. */
  const [confirmSent, setConfirmSent] = useState<string | null>(null);
  const isFree = search.free === "1";

  /** Where to go once a session exists — decided by nextStep (src/lib/auth-checkout.ts). */
  async function continueSignedIn(_opts: { skipCheckoutIfActive: boolean; resend?: boolean }) {
    const intent = intentOf(search);
    let sub: { active?: boolean; trialing?: boolean } | null = null;
    if (intent !== "signin") {
      try { sub = await (await fetch("/api/public/billing/check-subscription", { credentials: "include" })).json(); } catch { /* treat as no plan */ }
    }
    const step = nextStep(intent, planStateOf(sub), !!safeReturn, flowOn);
    if (step.kind === "confirm") {
      const res = await beginFree({ data: { redirect: safeReturn ?? undefined, resend: _opts.resend } });
      if (res.status === "sent" || res.status === "pending") {
        setResuming(false);
        if (confirmSent && res.status === "pending") setErr("Not confirmed yet. Open the link in the email we sent, then try again.");
        setConfirmSent(res.email ?? email);
        return;
      }
      if (res.status === "error") {
        setResuming(false);
        setErr("We couldn't send your confirmation email. Please try again in a moment.");
        return;
      }
      if (res.status === "signed_out") { setResuming(false); return; }
      window.location.href = safeReturn ?? "/dashboard";
      return;
    }
    if (step.kind === "picker") {
      window.location.href = `/unlock?${new URLSearchParams(safeReturn ? { redirect: safeReturn } : {})}`;
      return;
    }
    if (step.kind === "checkout") {
      const lookupKey = step.single ? PRICING.one_time.lookup_key : resolvePlan(search.plan) ?? DEFAULT_TRIAL_PLAN;
      const url = await startCheckout({ lookupKey, trial: step.trial, single: step.single, returnTo: flowOn ? safeReturn : null }).catch(() => null);
      if (url) { window.location.href = url; return; }
    }
    window.location.href = step.kind === "dashboard" ? "/dashboard" : safeReturn ?? "/dashboard";
  }

  // Already signed in? Never show the account form again — carry on with
  // whatever the link asked for (back to the IQ, trial/purchase checkout, or dashboard).
  useEffect(() => {
    let alive = true;
    checkSession()
      .then((s) => {
        if (!alive || !s?.signedIn) return;
        setResuming(true);
        continueSignedIn({ skipCheckoutIfActive: true }).catch(() => setResuming(false));
      })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkSession]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      const res = await fetch("/api/public/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: mode,
          email, password,
          redirect: safeReturn ?? undefined,
          metadata: mode === "signup" ? {
            first_name: firstName,
            last_name: lastName,
            full_name: `${firstName} ${lastName}`.trim(),
            company,
          } : undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        const msg: string = body.error ?? "Authentication failed";
        // If they tried to sign up with an existing email, flip to sign-in automatically.
        if (mode === "signup" && /already|registered|exists/i.test(msg)) {
          setMode("signin");
          setErr("You already have a GEM.IQ account with this email — enter your password to sign in.");
          return;
        }
        // If they tried to sign in with wrong credentials, hint at reset.
        if (mode === "signin" && /invalid|credentials|password/i.test(msg)) {
          setErr("Email or password doesn't match. Try again, or create an account if you're new.");
          return;
        }
        setErr(msg);
        return;
      }
      const intent = search.buy === "single" ? "single" : search.trial === "1" ? "trial" : isFree ? "free" : "none";
      const source = iq?.key ?? "hub";
      if (!body.user) {
        if (mode === "signup") track("signup_completed", { intent, source_iq: source, email_confirmation_pending: true });
        setErr("Account created but no session — please check your email to confirm, then sign in.");
        setMode("signin");
        return;
      }
      if (body.user.id) identifyUser(body.user.id, { email: body.user.email ?? email, company: company || undefined });
      track(mode === "signup" ? "signup_completed" : "signin_completed", {
        intent, source_iq: source, plan: search.trial === "1" ? (search.plan ?? "complete") : undefined,
      });
      await continueSignedIn({ skipCheckoutIfActive: true });
    } catch (e: any) {
      setErr(e.message);
    } finally { setBusy(false); }
  }

  const inputCls =
    "w-full rounded-md border border-gem-navy/15 bg-white px-3.5 py-2.5 text-sm text-gem-navy placeholder:text-gem-navy/40 outline-none transition focus:border-gem-mint focus:ring-2 focus:ring-gem-mint/25";

  return (
    <div className="min-h-screen bg-white font-sans text-gem-ink antialiased">
      <HubHeader variant="auth" />


      <div className="mx-auto grid w-full max-w-6xl items-start gap-12 px-6 py-12 md:grid-cols-[1.05fr_1fr] md:py-16">
        {/* Brand / product panel */}
        <aside className="space-y-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gem-mint">
              GEM.IQ Hub
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight text-gem-navy sm:text-5xl">
              One account.
              <br />
              <span className="text-gem-mint">{IQ_LIST.length} assessments.</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-gem-navy/70">
              <strong className="text-gem-navy">GEM.IQ</strong> — GlobalEdgeMarkets
              Intelligence Quotients — is a suite of diagnostic assessments. Create one
              identity here and it works across every IQ.
            </p>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {IQ_LIST.map(item => {
              const active = iq?.key === item.key;
              return (
                <li
                  key={item.key}
                  className={`relative overflow-hidden rounded-lg border bg-white p-4 transition ${
                    active
                      ? "border-gem-mint shadow-sm"
                      : "border-gem-navy/10 hover:border-gem-navy/25"
                  }`}
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-[3px]"
                    style={{ backgroundColor: item.accent }}
                  />
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-display text-sm font-bold leading-tight text-gem-navy">
                        {item.name}
                        {active && (
                          <span className="rounded-full bg-gem-mint/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gem-mint">
                            You're here
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-gem-navy/60">{item.blurb}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="text-xs text-gem-navy/50">
            Sign in once, then move between assessments without another login.
          </p>
        </aside>

        {/* Auth form — replaced by a short notice while a signed-in visitor is sent on */}
        {confirmSent ? (
          <div data-gem-test="confirm-sent" className="w-full rounded-xl border border-gem-navy/10 bg-white p-7 shadow-sm">
            <p className="font-display text-lg font-bold text-gem-navy">Check your email</p>
            <p className="mt-2 text-sm text-gem-navy/70">
              We sent a confirmation link to <strong className="text-gem-navy">{confirmSent}</strong>. Open it to
              {iq ? ` start ${iq.name}` : " start your free assessment"}. No card is needed.
            </p>
            {err && <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" disabled={busy} data-gem-test="confirm-continue"
                onClick={async () => { setBusy(true); setErr(null); try { await continueSignedIn({ skipCheckoutIfActive: true }); } finally { setBusy(false); } }}
                className="rounded-md bg-gem-mint px-4 py-2.5 text-sm font-semibold text-gem-navy disabled:opacity-60">
                I've confirmed — continue
              </button>
              <button type="button" disabled={busy} data-gem-test="confirm-resend"
                onClick={async () => { setBusy(true); setErr(null); try { await continueSignedIn({ skipCheckoutIfActive: true, resend: true }); } finally { setBusy(false); } }}
                className="rounded-md border border-gem-navy/20 px-4 py-2.5 text-sm font-semibold text-gem-navy disabled:opacity-60">
                Send a new link
              </button>
            </div>
            <p className="mt-4 text-xs text-gem-navy/55">Nothing arrived? Check your spam folder first.</p>
          </div>
        ) : resuming ? (
          <div className="w-full rounded-xl border border-gem-navy/10 bg-white p-7 text-center shadow-sm">
            <p className="font-display text-lg font-bold text-gem-navy">You're already signed in</p>
            <p className="mt-2 text-sm text-gem-navy/70">
              {safeReturn && iq ? `Taking you to ${iq.name}…` : isFree ? "Checking your email confirmation…" : search.buy || search.trial || search.plan ? "Taking you to checkout…" : "Taking you to your dashboard…"}
            </p>
          </div>
        ) : (
        <form
          onSubmit={submit}
          className="w-full space-y-4 rounded-xl border border-gem-navy/10 bg-white p-7 shadow-sm"
        >
          {/* Prominent tab toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-gem-navy/5 p-1">
            <button
              type="button"
              onClick={() => { setMode("signin"); setErr(null); }}
              className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                mode === "signin" ? "bg-white text-gem-navy shadow-sm" : "text-gem-navy/60 hover:text-gem-navy"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode("signup"); setErr(null); }}
              className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                mode === "signup" ? "bg-white text-gem-navy shadow-sm" : "text-gem-navy/60 hover:text-gem-navy"
              }`}
            >
              Create account
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gem-mint">
              GEM.IQ Hub
            </p>
            {iq ? (
              <>
                <h1 className="font-display text-2xl font-bold tracking-tight text-gem-navy">
                  {mode === "signup" ? `Create your account to start ${iq.name}` : `Sign in to continue to ${iq.name}`}
                </h1>
                <p className="text-sm text-gem-navy/65">
                  One GEM.IQ account works across every assessment — sign in once, use them all.
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display text-2xl font-bold tracking-tight text-gem-navy">
                  {mode === "signin" ? "Welcome back" : "Create your account"}
                </h1>
                <p className="text-sm text-gem-navy/65">
                  One identity across every GEM.IQ assessment.
                </p>
              </>
            )}
          </div>

          {isFree && mode === "signup" && (
            <div data-gem-test="free-notice" className="rounded-md border border-gem-mint/40 bg-gem-mint/5 p-3.5 text-xs text-gem-navy/80">
              <p className="font-semibold text-gem-navy">No card needed.</p>
              <p className="mt-1 text-gem-navy/65">Confirm your email to see your score.</p>
            </div>
          )}
          {iq && mode === "signup" && !isFree && (
            <div className="rounded-md border border-gem-mint/40 bg-gem-mint/5 p-3.5 text-xs text-gem-navy/80">
              <p className="font-semibold text-gem-navy">{priceLineFor(iqMode)}</p>
              <p className="mt-1 text-gem-navy/65">
                {signupNotice(iqMode, iq.name, !!(search.buy || search.trial || search.plan))}
              </p>
            </div>
          )}

          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="First name" autoComplete="given-name" className={inputCls}
                  value={firstName} onChange={e => setFirstName(e.target.value)} />
                <input required placeholder="Last name" autoComplete="family-name" className={inputCls}
                  value={lastName} onChange={e => setLastName(e.target.value)} />
              </div>
              <input placeholder="Company" autoComplete="organization" className={inputCls}
                value={company} onChange={e => setCompany(e.target.value)} />
            </>
          )}
          <input required type="email" placeholder="Email" autoComplete="email" className={inputCls}
            data-gem-test="auth-email"
            value={email} onChange={e => setEmail(e.target.value)} />
          <input required type="password" placeholder="Password"
            data-gem-test="auth-password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"} className={inputCls}
            value={password} onChange={e => setPassword(e.target.value)} />
          {err && (
            <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>
          )}
          <button
            disabled={busy}
            data-gem-test="auth-submit"
            className="w-full rounded-md bg-gem-mint px-4 py-3 text-sm font-semibold text-gem-navy shadow-sm shadow-gem-mint/20 transition hover:brightness-105 disabled:opacity-60"
          >
            {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-center text-xs text-gem-navy/60 transition hover:text-gem-navy"
          >
            {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
          </button>
          {safeReturn && (
            <p className="text-center text-[11px] text-gem-navy/45">
              You'll return to {new URL(safeReturn).host}
            </p>
          )}
        </form>
        )}
      </div>
    </div>
  );
}
