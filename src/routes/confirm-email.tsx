import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { z } from "zod";
import { HubHeader } from "@/components/HubHeader";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { beginFreeStart, confirmFreeEmail } from "@/lib/free-access.functions";
import { FREE_RESULT_SHOWS } from "@/lib/access-wording";
import { buildHead } from "@/lib/seo";

const text = z.preprocess((v) => (v == null ? v : String(v)), z.string().optional()).catch(undefined);

export const Route = createFileRoute("/confirm-email")({
  validateSearch: z.object({ token: text, redirect: text }),
  loaderDeps: ({ search }) => ({ token: search.token, redirect: search.redirect }),
  loader: async ({ deps }) => {
    if (!deps.token) return { ok: false, url: null as string | null };
    return confirmFreeEmail({ data: { token: deps.token, redirect: deps.redirect } });
  },
  head: () => {
    const h = buildHead({
      title: "Confirm your email — GEM.IQ Hub",
      description: "Confirm your email address to start your free GEM.IQ assessment.",
      ogTitle: "Confirm your email — GEM.IQ Hub",
      ogDescription: "Confirm your email address to start your free GEM.IQ assessment.",
    });
    return { ...h, meta: [...h.meta, { name: "robots", content: "noindex" }] };
  },
  errorComponent: ({ error }: ErrorComponentProps) => <Shell title="We couldn't confirm your email" body={error instanceof Error ? "Please open the link again, or ask for a new one from the sign-in page." : "Please try again."} href="/auth?mode=signin&free=1" cta="Go to sign in" />,
  notFoundComponent: () => <Shell title="Page not found" body="This link doesn't lead anywhere." href="/" cta="Go to GEM.IQ" />,
  component: ConfirmEmailPage,
});

function Shell({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="min-h-screen bg-white font-sans text-gem-ink antialiased">
      <HubHeader variant="auth" />
      <main className="mx-auto w-full max-w-xl px-6 py-16">
        <h1 className="font-display text-3xl font-bold text-gem-navy">{title}</h1>
        <p className="mt-3 text-gem-navy/70">{body}</p>
        <a href={href} data-gem-test="confirm-continue" className="mt-8 inline-block rounded-md bg-gem-mint px-4 py-3 text-sm font-semibold text-gem-navy">{cta}</a>
      </main>
    </div>
  );
}

/** Expired or invalid link: send a fresh one to the signed-in account, or sign in first. */
function NewLink({ redirect }: { redirect: string | undefined }) {
  const send = useServerFn(beginFreeStart);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "verified" | "signin" | "error">("idle");
  const signIn = `/auth?${new URLSearchParams({ mode: "signin", free: "1", ...(redirect ? { redirect } : {}) })}`;
  const body = {
    idle: "Confirmation links work for 7 days. We can send you a new one.",
    busy: "Sending a new link…",
    sent: "A new link is on its way. Check your inbox and your spam folder.",
    verified: "Your email is already confirmed. You can start your free assessment.",
    signin: "Sign in first, then choose “Send a new link”.",
    error: "We couldn't send a new link. Please try again in a moment.",
  }[state];
  const click = async () => {
    setState("busy");
    try {
      const r = await send({ data: { resend: true, ...(redirect ? { redirect } : {}) } });
      setState(r.status === "signed_out" ? "signin" : r.status === "verified" ? "verified" : r.status === "error" ? "error" : "sent");
    } catch { setState("error"); }
  };
  return (
    <div className="min-h-screen bg-white font-sans text-gem-ink antialiased">
      <HubHeader variant="auth" />
      <main className="mx-auto w-full max-w-xl px-6 py-16">
        <h1 className="font-display text-3xl font-bold text-gem-navy">This link has expired or isn't valid</h1>
        <p className="mt-3 text-gem-navy/70" data-gem-test="new-link-status">{body}</p>
        {state === "signin" || state === "verified" ? (
          <a href={signIn} data-gem-test="confirm-continue" className="mt-8 inline-block rounded-md bg-gem-mint px-4 py-3 text-sm font-semibold text-gem-navy">{state === "verified" ? "Continue" : "Go to sign in"}</a>
        ) : (
          <button type="button" onClick={click} disabled={state === "busy" || state === "sent"} data-gem-test="confirm-new-link"
            className="mt-8 inline-block rounded-md bg-gem-mint px-4 py-3 text-sm font-semibold text-gem-navy disabled:opacity-60">
            Send a new link
          </button>
        )}
      </main>
    </div>
  );
}

function ConfirmEmailPage() {
  const { ok, url } = Route.useLoaderData();
  const { redirect } = Route.useSearch();
  if (!ok) return <NewLink redirect={redirect} />;
  const next = `/auth?${new URLSearchParams({ mode: "signin", free: "1", ...(url ? { redirect: url } : {}) })}`;
  return <Shell title="Email confirmed" body={`Thanks. No card is needed. Take your free assessment to see ${FREE_RESULT_SHOWS}.`} href={next} cta={url ? `Continue to ${new URL(url).host}` : "Continue"} />;
}
