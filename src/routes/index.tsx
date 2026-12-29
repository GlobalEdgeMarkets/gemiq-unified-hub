import { createFileRoute, Link } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { getGemiqMessaging } from "@/lib/messaging.functions";
import { applyIqCopy, fillPlaceholders } from "@/lib/messaging";
import { makeCopy } from "@/lib/hub-page-copy";
import { getAccessView } from "@/lib/free-access.functions";
import { ACCESS_OFF, majorityMode, planWording, plansOfferTrial, startWording, type AccessView } from "@/lib/access-wording";
import { StartLink } from "@/components/StartLink";
import gemLogo from "@/assets/gem-logo-light-white-mint.png.asset.json";
import heroVideo from "@/assets/hero-ai-network.mp4.asset.json";
import themeTariff from "@/assets/theme-tariff.jpg";
import themeReadiness from "@/assets/theme-readiness.jpg";
import themeUx from "@/assets/theme-ux.jpg";
import themeServices from "@/assets/theme-services.jpg";
import themeInvestments from "@/assets/theme-investments.jpg";
import themeStartups from "@/assets/theme-startups.jpg";
import themeAi from "@/assets/theme-ai.jpg";
import themeManagement from "@/assets/theme-management.jpg";
import {
  ACCENT,
  IQ_PRODUCTS,
  CAPABILITY_IQS,
  SPECIALIST_IQS,
  TRACK_META,
  type Track,
  TOTAL_DIMENSIONS,
  type Accent,
  type IQProduct,
} from "@/lib/iq-catalog";
import {
  ONE_TIME_PRICE,
  GROWTH_PRICE,
  GROWTH_PICKS,
  COMPLETE_MONTHLY_PRICE,
  COMPLETE_ANNUAL_PRICE,
  GUARANTEE_LABEL,

  effectiveMonthly,
  savingsLabel,
} from "@/lib/pricing";
import { buildHead } from "@/lib/seo";
import { SampleReportShowcase } from "@/components/home/SampleReportShowcase";
import { MaturityLadder } from "@/components/home/MaturityLadder";
import { DiagnosticApproach } from "@/components/home/DiagnosticApproach";

/** Names in canonical DISPLAY_ORDER: "GTMIQ, SalesIQ, … or TariffIQ". */
const IQ_NAME_LIST = IQ_PRODUCTS.map((p) => p.name).reduce((acc, name, i, arr) =>
  i === 0 ? name : i === arr.length - 1 ? `${acc} or ${name}` : `${acc}, ${name}`,
"");





const HERO_ROTATION: { src: string; label: string }[] = [
  { src: themeTariff, label: "Trade & tariff engineering" },
  { src: themeInvestments, label: "Markets & investments" },
  { src: themeStartups, label: "Startups & scale-ups" },
  { src: themeManagement, label: "Executive management" },
  { src: themeAi, label: "AI & innovation" },
  { src: themeServices, label: "Enterprise sales" },
  { src: themeReadiness, label: "Product & platform scale" },
  { src: themeUx, label: "Digital experience" },
];




export const Route = createFileRoute("/")({
  head: () => ({
    ...buildHead({
      title: "GEM.IQ by GlobalEdgeMarkets — Executive Readiness Diagnostics",
      description:
        "GEM.IQ by GlobalEdgeMarkets scores market entry, tariff, go-to-market, product, AI and experience risk across weighted dimensions — a gap map, not a vanity number.",
      ogTitle: "GEM.IQ by GlobalEdgeMarkets — a diagnostic, not a single score",
      ogDescription:
        "Weighted, multidimensional assessments that tell you what to fix — with one identity, one subscription and a unified benchmarked dashboard.",
      path: "/",
    }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "GEM.IQ",
          url: "https://gemiq.globaledgemarkets.com",
          logo: "https://gemiq.globaledgemarkets.com/brand/gem-logo-standard.png",
          parentOrganization: { "@type": "Organization", name: "GlobalEdgeMarkets" },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "GEM.IQ Hub",
          url: "https://gemiq.globaledgemarkets.com",
        }),
      },
    ],
  }),
  loader: async () => {
    const [copy, access] = await Promise.all([getGemiqMessaging(), getAccessView()]);
    return { copy, access };
  },
  component: Index,
});

type Assessment = IQProduct;

const CopyCtx = createContext<{ t: (k: string) => string; byKey: Record<string, string> | null }>({ t: makeCopy(null), byKey: null });
const useT = () => useContext(CopyCtx).t;
/** Live access modes (off = card trial everywhere); wording comes from src/lib/access-wording.ts. */
const AccessCtx = createContext<AccessView>(ACCESS_OFF);
const useHeroMode = () => majorityMode(useContext(AccessCtx), IQ_PRODUCTS.map((p) => p.key));
/** Assessment wording with Approved iq.<key>.* messaging applied. */
function useIq<T extends IQProduct>(p: T): T { return applyIqCopy(p, useContext(CopyCtx).byKey); }
function useIqs<T extends IQProduct>(list: T[]): T[] { const b = useContext(CopyCtx).byKey; return list.map((p) => applyIqCopy(p, b)); }
const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);


function Index() {
  const data = Route.useLoaderData();
  const byKey = data?.copy ?? null;
  return (
    <AccessCtx.Provider value={data?.access ?? ACCESS_OFF}>
    <CopyCtx.Provider value={{ t: makeCopy(byKey, (v) => fillPlaceholders(v)), byKey }}>
    <div className="min-h-screen w-full bg-[#0a0a16] font-sans text-white antialiased relative overflow-hidden">
      {/* Global aurora background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-[-15%] left-[-10%] h-[55%] w-[55%] rounded-full bg-[#4ade80]/10 blur-[140px] animate-aurora-slow" />
        <div className="absolute bottom-[-15%] right-[-10%] h-[55%] w-[55%] rounded-full bg-[#a78bfa]/12 blur-[140px] animate-aurora-slow-alt" />
        <div className="absolute top-[35%] left-[40%] h-[35%] w-[35%] rounded-full bg-[#67e8f9]/8 blur-[120px] animate-aurora-drift" />
      </div>

      <div className="relative z-10">
        <TrialBanner />
        <TopNav />
        <HeroTile />
        <main className="mx-auto max-w-7xl px-6 pb-24 pt-4 md:px-10 md:pb-32">
          <HeroBento />
          <IntelligenceStrip />
          <DiagnosticApproach />
          <SampleReportShowcase />
          <MaturityLadder />

          <TrustMarquee />

          <Pricing />
          <FinalCTA />

        </main>

        <Footer />
      </div>


      <style>{`
        @keyframes aurora-slow { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(4%, 6%) scale(1.1); } }
        @keyframes aurora-slow-alt { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-4%, -3%) scale(1.08); } }
        @keyframes aurora-drift { 0%,100% { transform: translate(-10%, 0) scale(1); } 50% { transform: translate(10%, -8%) scale(1.15); } }
        .animate-aurora-slow { animation: aurora-slow 22s ease-in-out infinite; }
        .animate-aurora-slow-alt { animation: aurora-slow-alt 26s ease-in-out infinite; }
        .animate-aurora-drift { animation: aurora-drift 30s ease-in-out infinite; }
        @keyframes hero-kenburns { 0% { transform: scale(1.05) translate(0,0); } 100% { transform: scale(1.18) translate(-2%, -1.5%); } }
        .animate-hero-kenburns { animation: hero-kenburns 7s ease-out forwards; }
      `}</style>
    </div>
    </CopyCtx.Provider>
    </AccessCtx.Provider>
  );
}

function TrialBanner() {
  const mode = useHeroMode();
  return (
    <div className="relative z-40 border-b border-[#4ade80]/25 bg-gradient-to-r from-[#4ade80]/15 via-[#a78bfa]/15 to-[#4ade80]/15 backdrop-blur-xl">
      <StartLink
        mode={mode}
        className="group mx-auto flex max-w-7xl items-center justify-center gap-3 px-6 py-2.5 md:gap-4 md:py-3 text-center"
        style={{ fontFamily: "'League Spartan', sans-serif" }}
      >
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#4ade80] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.15em] text-[#0a0a16]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0a0a16] animate-pulse" />
          New
        </span>
        <span className="text-xs md:text-sm font-semibold text-white/95">
          {ONE_TIME_PRICE && (
            <>
              <span className="text-[#4ade80] font-bold">{ONE_TIME_PRICE} single assessment</span>
              <span className="mx-2 text-white/40">·</span>
            </>
          )}
          <span>
            {COMPLETE_MONTHLY_PRICE
              ? `or all ${IQ_PRODUCTS.length} IQs plus the combined GEM.IQ score for ${COMPLETE_MONTHLY_PRICE}/mo`
              : `all ${IQ_PRODUCTS.length} IQs — both tracks — in one subscription`}
          </span>
          {GUARANTEE_LABEL && (
            <>
              <span className="mx-2 text-white/40">·</span>
              <span className="text-white/70">{GUARANTEE_LABEL}</span>
            </>
          )}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-bold text-white group-hover:bg-white group-hover:text-[#0a0a16] transition-colors">
          See pricing
          <ArrowIcon className="h-3 w-3" />
        </span>

      </StartLink>
    </div>
  );
}

function TopNav() {
  return (
    <nav className="sticky top-0 z-30 backdrop-blur-xl bg-[#0a0a16]/70 border-b border-white/5">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10">
        <div className="flex items-center gap-3">
          <a
            href="https://globaledgemarkets.com"
            aria-label="GlobalEdgeMarkets — corporate site"
            className="transition-opacity hover:opacity-80"
          >
            <img src={gemLogo.url} alt="GlobalEdgeMarkets" className="h-6 w-auto" />
          </a>
          <span className="hidden h-6 w-px bg-white/15 sm:block" />
          <Link to="/" aria-label="GEM.IQ Hub — home">
            <span className="font-display text-4xl font-bold tracking-tight md:text-5xl">
              GEM.IQ <span className="text-[#05CFAB]">Hub</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <a href="#assessments" className="hidden md:inline px-3 py-2 text-sm text-white/60 hover:text-white transition-colors">
            Assessments
          </a>
          <a href="#pricing" className="hidden md:inline px-3 py-2 text-sm text-white/60 hover:text-white transition-colors">
            Pricing
          </a>
          <Link
            to="/auth"
            search={{ mode: "signin" }}
            className="px-4 py-2 text-sm font-semibold tracking-wide text-white/80 hover:text-white transition-colors"
            style={{ fontFamily: "'League Spartan', sans-serif" }}
          >
            Sign in
          </Link>
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="px-5 py-2 text-sm font-bold tracking-wide bg-white/10 hover:bg-white/20 border border-white/20 rounded-full transition-all backdrop-blur-md"
            style={{ fontFamily: "'League Spartan', sans-serif" }}
          >
            Create account
          </Link>
        </div>
      </div>
    </nav>
  );
}

function TrackHeading({ track }: { track: Track }) {
  const meta = TRACK_META[track];
  return (
    <div className="mb-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
      <h2
        className="text-xl md:text-2xl font-bold tracking-tight"
        style={{ fontFamily: "'League Spartan', sans-serif" }}
      >
        {meta.label}
      </h2>
      <p className="max-w-xl text-sm text-white/50 md:text-right">{meta.blurb}</p>
    </div>
  );
}

function HeroBento() {
  return (
    <section id="assessments" className="pt-10 md:pt-14 space-y-10">
      <div>
        <TrackHeading track="capability" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:auto-rows-[minmax(180px,auto)]">
          {CAPABILITY_IQS.map((a) => (
            <AssessmentTile key={a.key} a={a} />
          ))}
          {/* Methodology strip */}
          <MethodologyTile />
          <BenchmarkTile />
        </div>
      </div>

      <div>
        <TrackHeading track="specialist" />
        {/* Specialist track: usually a single tile today. Pair the tiles with a
            companion panel so one item reads as a deliberate section rather
            than a broken row. The tile column grows as more are added. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:auto-rows-[minmax(180px,auto)]">
          <div
            className={`grid gap-4 ${SPECIALIST_IQS.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"} lg:col-span-2`}
          >
            {SPECIALIST_IQS.map((a) => (
              <AssessmentTile key={a.key} a={a} />
            ))}
          </div>
          <SpecialistPanel />
        </div>
      </div>
    </section>
  );
}


function HeroTile() {
  const heroMode = useHeroMode();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % IQ_PRODUCTS.length), 3200);
    return () => clearInterval(t);
  }, []);
  const ASSESSMENTS = useIqs(IQ_PRODUCTS);
  const tx = useT();
  const current = ASSESSMENTS[i];
  const accent = ACCENT[current.accent];

  // Rotating thematic imagery layer (smooth cross-fade)
  const [heroImgIdx, setHeroImgIdx] = useState(0);
  useEffect(() => {
    // Preload + decode all rotation images so the first cycle isn't jerky
    HERO_ROTATION.forEach(({ src }) => {
      const im = new Image();
      im.src = src;
      const anyIm = im as HTMLImageElement & { decode?: () => Promise<void> };
      if (anyIm.decode) anyIm.decode().catch(() => {});

    });
    const t = setInterval(() => setHeroImgIdx((p) => (p + 1) % HERO_ROTATION.length), 7000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative w-full overflow-hidden min-h-[560px] md:min-h-[640px] flex items-stretch">
      {/* Background futuristic AI video */}
      <video
        aria-hidden
        autoPlay
        loop
        muted
        playsInline
        poster={themeTariff}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
      >
        <source src={heroVideo.url} type="video/mp4" />
      </video>

      {/* Rotating thematic imagery */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {HERO_ROTATION.map((img, idx) => (
          <img
            key={img.src}
            src={img.src}
            alt=""
            decoding="async"
            style={{ willChange: "opacity" }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[2400ms] ease-linear ${
              idx === heroImgIdx ? "opacity-40" : "opacity-0"
            }`}
          />
        ))}
      </div>



      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#0a0a16]/85 via-[#0a0a16]/60 to-[#16213e]/70" />
      {/* Ambient glow */}
      <div aria-hidden className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-gradient-to-br from-[#4ade80]/20 to-[#a78bfa]/20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-10 h-64 w-64 rounded-full bg-[#a78bfa]/10 blur-3xl" />


      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-12 md:px-10 md:py-16 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <span
            className="text-[#4ade80] text-xs font-bold uppercase tracking-[0.25em]"
            style={{ fontFamily: "'League Spartan', sans-serif" }}
          >
            GEM.IQ by GlobalEdgeMarkets · {IQ_PRODUCTS.length} Executive Readiness Diagnostics
          </span>
          <div className="hidden md:flex items-center gap-2">
            {ASSESSMENTS.map((a, idx) => (
              <button
                key={a.key}
                onClick={() => setI(idx)}
                aria-label={`Show ${a.name}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === i ? "w-8 bg-white" : "w-4 bg-white/25 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-10 max-w-2xl">
          <h1
            className="font-display text-4xl md:text-6xl lg:text-7xl font-bold leading-[0.95] tracking-tight"
            style={{ fontFamily: "'League Spartan', sans-serif" }}
          >
            {tx("home.hero.title")}{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4ade80] to-[#a78bfa]">
              {tx("home.hero.title_accent")}
            </span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-white/60 max-w-xl leading-relaxed">
            {tx("home.hero.body")}
          </p>



          {/* Rotating showcase */}
          <div key={current.key} className="mt-8 flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className={`h-10 w-10 shrink-0 rounded-xl border border-white/10 flex items-center justify-center ${accent.chip}`}>
              <span className={`h-2 w-2 rounded-full ${accent.dot} shadow-[0_0_12px_currentColor]`} />
            </div>
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-[0.2em] text-white/40" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                {tx("home.hero.featuring")}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                <span className={`font-display text-xl font-bold ${accent.text}`} style={{ fontFamily: "'League Spartan', sans-serif" }}>
                  {current.name}
                </span>
                <span className="text-sm text-white/60">— {current.domain}</span>
              </div>
            </div>
          </div>

          {/* Trial offer card — primary CTA */}
          <div className="mt-8 rounded-2xl border border-[#4ade80]/40 bg-gradient-to-br from-[#4ade80]/12 via-[#0a0a16]/40 to-[#a78bfa]/10 backdrop-blur-xl p-5 md:p-6 shadow-[0_0_50px_-12px_rgba(74,222,128,0.35)]">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4ade80] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.15em] text-[#0a0a16]" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#0a0a16] animate-pulse" />
                {tx("home.offer.badge")}
              </span>
            </div>
            <div className="mt-3 font-display text-2xl md:text-3xl font-bold leading-tight tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
              {ONE_TIME_PRICE && (
                <>One assessment for <span className="text-[#4ade80]">{ONE_TIME_PRICE}</span>, or all </>
              )}
              {!ONE_TIME_PRICE && <>All </>}
              {IQ_PRODUCTS.length}
              {COMPLETE_MONTHLY_PRICE ? (
                <> for <span className="text-[#4ade80]">{COMPLETE_MONTHLY_PRICE}/mo.</span></>
              ) : (
                <> IQs in one subscription.</>
              )}
            </div>

            <p className="mt-1.5 text-sm text-white/70">
              {tx("home.offer.body")}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <StartLink
                mode={heroMode}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4ade80] to-[#a78bfa] px-6 py-3 text-sm font-bold text-[#0a0a16] shadow-[0_0_30px_-6px_rgba(167,139,250,0.6)] hover:shadow-[0_0_40px_-4px_rgba(74,222,128,0.7)] transition-shadow"
                style={{ fontFamily: "'League Spartan', sans-serif" }}
              >
                {startWording(heroMode).heroCta}
                <ArrowIcon className="h-4 w-4" />
              </StartLink>
              <Link
                to="/auth"
                search={{ mode: "signup", buy: "single" }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 backdrop-blur px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                style={{ fontFamily: "'League Spartan', sans-serif" }}
              >
                {tx("home.offer.buy_button")}
              </Link>
              <span className="text-[11px] text-white/50">
                {GUARANTEE_LABEL ? `${GUARANTEE_LABEL} · Cancel anytime` : "Cancel anytime"}
              </span>

            </div>


          </div>
        </div>
      </div>
    </section>

  );
}

function useCountUp(target: number, durationMs = 1600, start = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, start]);
  return value;
}

function IntelligenceStrip() {
  const ASSESSMENTS = useIqs(IQ_PRODUCTS);
  const tx = useT();
  const [visible, setVisible] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setVisible(true),
      { threshold: 0.25 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setImgIdx((p) => (p + 1) % IQ_PRODUCTS.length), 3800);
    return () => clearInterval(t);
  }, []);

  const stats = [
    { label: "Assessment dimensions", target: TOTAL_DIMENSIONS, suffix: "", accent: "text-[#4ade80]" },
    { label: "Global markets analyzed", target: 180, suffix: "", accent: "text-[#a78bfa]" },
    { label: "Executive benchmarks", target: 2600, suffix: "+", accent: "text-[#67e8f9]" },
    { label: "Median time to insight", target: 9, suffix: " min", accent: "text-[#4ade80]" },
  ];

  return (
    <section ref={ref} className="mt-20 md:mt-28">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Rotating photo banner */}
        <div className="lg:col-span-3 relative overflow-hidden rounded-3xl bg-[#16213e]/30 ring-1 ring-inset ring-white/[0.06] min-h-[360px] md:min-h-[440px]">
          {ASSESSMENTS.map((a, idx) => (
            <img
              key={a.key}
              src={a.image}
              alt={`${a.name} — ${a.domain}`}
              loading="lazy"
              width={1280}
              height={800}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                idx === imgIdx ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0a0a16] via-[#0a0a16]/50 to-transparent" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0a0a16]/70 to-transparent" />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-10">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/80" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80] animate-pulse" />
                {tx("home.intel.badge")}
              </span>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/50" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                {ASSESSMENTS[imgIdx].domain}
              </div>
              <h3 className="mt-2 font-display text-3xl md:text-5xl font-bold tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                {ASSESSMENTS[imgIdx].name}
              </h3>
              <p className="mt-2 text-sm md:text-base text-white/70 max-w-md">
                {ASSESSMENTS[imgIdx].tagline}
              </p>
              <div className="mt-5 flex items-center gap-2">
                {ASSESSMENTS.map((a, idx) => (
                  <button
                    key={a.key}
                    onClick={() => setImgIdx(idx)}
                    aria-label={`Show ${a.name}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === imgIdx ? "w-10 bg-white" : "w-4 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Stats + rotating globe */}
        <div className="lg:col-span-2 grid gap-6">
          <div className="relative overflow-hidden rounded-3xl bg-white/[0.03] backdrop-blur-xl ring-1 ring-inset ring-white/[0.06] p-6 md:p-8">
            <div aria-hidden className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#4ade80]/15 blur-3xl" />
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/50" style={{ fontFamily: "'League Spartan', sans-serif" }}>
              {tx("home.numbers.label")}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {stats.map((s) => (
                <StatCounter key={s.label} target={s.target} suffix={s.suffix} label={s.label} accent={s.accent} start={visible} />
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a0a16] to-[#16213e]/60 ring-1 ring-inset ring-white/[0.06] p-6 md:p-8 min-h-[180px]">
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#4ade80]" style={{ fontFamily: "'League Spartan', sans-serif" }}>
              {tx("home.globe.label")}
            </div>
            <h4 className="mt-1 font-display text-xl md:text-2xl font-bold tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
              {tx("home.globe.title")}
            </h4>
            <p className="mt-2 text-sm text-white/60">
              {tx("home.globe.body")}
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}

function StatCounter({
  target,
  suffix,
  label,
  accent,
  start,
}: {
  target: number;
  suffix: string;
  label: string;
  accent: string;
  start: boolean;
}) {
  const v = useCountUp(target, 1800, start);
  const display = target >= 100 ? Math.round(v).toLocaleString() : v.toFixed(target < 20 ? 0 : 0);
  return (
    <div>
      <div className={`font-display text-3xl md:text-4xl font-bold tracking-tight ${accent}`} style={{ fontFamily: "'League Spartan', sans-serif" }}>
        {display}
        <span className="text-white/70">{suffix}</span>
      </div>
      <div className="mt-1 text-xs text-white/55 leading-snug">{label}</div>
    </div>
  );
}


function SpecialistPanel() {
  const tx = useT();
  return (
    <div className="relative overflow-hidden rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-6 flex flex-col justify-between">
      <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-[#67e8f9] opacity-10 blur-3xl" />
      <div className="relative z-10">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white/60" style={{ fontFamily: "'League Spartan', sans-serif" }}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#67e8f9]" />
          {tx("home.specialist.label")}
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-white/65">
          {tx("home.specialist.body")}
        </p>
      </div>
      <p className="relative z-10 mt-5 text-xs text-white/40">
        {tx("home.specialist.note")}
      </p>
    </div>
  );
}

function AssessmentTile({ a: a0 }: { a: Assessment }) {
  const a = useIq(a0);
  const c = ACCENT[a.accent];
  const Wrapper: any = a.live ? Link : "div";
  const wrapperProps = a.live ? { to: a.path } : {};
  return (
    <Wrapper
      {...wrapperProps}
      className={`md:col-span-1 group relative rounded-3xl bg-white/[0.04] backdrop-blur-xl ring-1 ring-inset ring-white/[0.06] p-6 flex flex-col justify-between overflow-hidden transition-all ${c.ring} ${
        a.live ? "cursor-pointer hover:-translate-y-0.5" : "opacity-90"
      }`}
    >
      {/* Corner glow on hover */}
      <div aria-hidden className={`pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full ${c.dot} opacity-0 blur-3xl group-hover:opacity-20 transition-opacity`} />

      <div className="relative z-10 flex items-start justify-between">
        <div className={`h-11 w-11 rounded-2xl border border-white/10 flex items-center justify-center ${c.chip}`}>
          <AssessmentGlyph accent={a.accent} />
        </div>
        {!a.live ? (
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
            Soon
          </span>
        ) : (
          <ArrowIcon className={`h-5 w-5 text-white/30 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all`} />
        )}
      </div>

      <div className="relative z-10 mt-6">
        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40" style={{ fontFamily: "'League Spartan', sans-serif" }}>
          {a.domain}
        </div>
        <h3
          className={`mt-1 font-display text-2xl font-bold tracking-tight group-hover:${c.text.replace("text-", "text-")} transition-colors`}
          style={{ fontFamily: "'League Spartan', sans-serif" }}
        >
          {a.name}
        </h3>
        <p className={`mt-1 text-sm font-medium ${c.text}`}>{a.tagline}</p>
        <p className="mt-3 text-sm text-white/55 leading-relaxed line-clamp-3">{a.body}</p>
      </div>
    </Wrapper>
  );
}

function AssessmentGlyph({ accent }: { accent: Accent }) {
  const c = ACCENT[accent];
  const stroke = c.hex;
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" />
    </svg>
  );
}

function MethodologyTile() {
  const tx = useT();
  return (
    <div className="md:col-span-2 md:row-span-1 rounded-3xl bg-gradient-to-br from-[#16213e]/60 to-[#0a0a16]/40 backdrop-blur-xl ring-1 ring-inset ring-white/[0.06] p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
      <div className="shrink-0 h-14 w-14 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#4ade80]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4" />
        </svg>
      </div>
      <div>
        <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40" style={{ fontFamily: "'League Spartan', sans-serif" }}>
          {tx("home.methodology.label")}
        </div>
        <h3 className="mt-1 font-display text-2xl font-bold tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
          {tx("home.methodology.title")}
        </h3>
        <p className="mt-2 text-sm text-white/55 leading-relaxed max-w-2xl">
          {tx("home.methodology.body")}
        </p>
      </div>
    </div>
  );
}

function BenchmarkTile() {
  const tx = useT();
  return (
    <div className="md:col-span-1 md:row-span-1 rounded-3xl bg-white/[0.04] backdrop-blur-xl ring-1 ring-inset ring-white/[0.06] p-8 relative overflow-hidden">
      <div aria-hidden className="absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-[#a78bfa]/15 blur-3xl" />
      <div className="relative z-10 flex items-start justify-between gap-6">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#a78bfa]" style={{ fontFamily: "'League Spartan', sans-serif" }}>
            {tx("home.benchmark.label")}
          </div>
          <h3 className="mt-1 font-display text-2xl font-bold tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
            {tx("home.benchmark.title")}
          </h3>
          <p className="mt-2 text-sm text-white/55 leading-relaxed max-w-md">
            {tx("home.benchmark.body")}
          </p>
        </div>
        {/* Mini spark bars */}
        <div className="hidden sm:flex items-end gap-1.5 h-16">
          {[38, 62, 51, 78, 44, 82, 66, 90].map((h, idx) => (
            <div
              key={idx}
              className="w-2 rounded-t bg-gradient-to-t from-[#4ade80]/40 to-[#a78bfa]"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function TrustMarquee() {
  const items = [
    "Market Entry & GTM",
    "Enterprise Sales",
    "Product Maturity",
    "AI Transformation",
    "Digital Experience",
    "Tariff Engineering",
  ];
  return (
    <section className="mt-16 border-y border-white/5 py-6 overflow-hidden">
      <div className="flex animate-marquee whitespace-nowrap gap-12">
        {[...items, ...items].map((it, i) => (
          <span key={i} className="text-sm uppercase tracking-[0.25em] text-white/40" style={{ fontFamily: "'League Spartan', sans-serif" }}>
            <span className="mr-3 inline-block h-1.5 w-1.5 rounded-full bg-[#4ade80] align-middle" />
            {it}
          </span>
        ))}
      </div>
      <style>{`
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .animate-marquee { animation: marquee 40s linear infinite; }
      `}</style>
    </section>
  );
}
type CompleteTerm = "complete" | "complete_annual";

const CHECK = (
  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 10l4 4 8-8" />
  </svg>
);

function Features({ lines }: { lines: string[] }) {
  return (
    <ul className="mt-6 space-y-3 text-sm text-white/70">
      {lines.map((line) => (
        <li key={line} className="flex items-start gap-3">{CHECK}<span>{line}</span></li>
      ))}
    </ul>
  );
}

function PriceLine({ price, unit, extra }: { price?: string; unit: string; extra?: string }) {
  if (!price) return null;
  return (
    <div className="mt-6 flex items-baseline gap-2 flex-wrap">
      <div className="font-display text-5xl font-bold" style={{ fontFamily: "'League Spartan', sans-serif" }}>{price}</div>
      <div className="text-white/50">{unit}</div>
      {extra && <div className="text-xs text-white/40">{extra}</div>}
    </div>
  );
}


function Pricing() {
  const hasAnnual = !!COMPLETE_ANNUAL_PRICE;
  const [term, setTerm] = useState<CompleteTerm>("complete");
  const annual = term === "complete_annual" && hasAnnual;
  const saving = savingsLabel("complete", "year");
  const cardTitle = "font-display text-xl font-bold";
  const font = { fontFamily: "'League Spartan', sans-serif" };
  const tx = useT();
  // Trial on plans only while free score is off (owner decision); otherwise charged at checkout.
  const plan = planWording(plansOfferTrial(useContext(AccessCtx)));
  const planSearch = (p: "growth" | "complete" | "complete_annual") =>
    plan.trial ? { mode: "signup" as const, trial: "1", plan: p } : { mode: "signup" as const, plan: p };
  return (
    <section id="pricing" className="mt-20 md:mt-28">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 backdrop-blur px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-white/60" style={font}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
          Pricing
        </div>
        <h2 className="mt-6 font-display text-4xl md:text-5xl font-bold tracking-tight" style={font}>
          {tx("home.pricing.title")} <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4ade80] to-[#a78bfa]">{tx("home.pricing.title_accent")}</span>
        </h2>
        <p className="mt-4 text-white/55">
          {tx("home.pricing.body")}
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3 max-w-6xl mx-auto items-stretch">
        {/* Starter */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl flex flex-col">
          <div className={cardTitle} style={font}>Starter</div>
          <p className="mt-1 text-sm text-white/50">{tx("home.pricing.starter.sub")}</p>
          <PriceLine price={ONE_TIME_PRICE} unit="one-time" />
          <Features lines={lines(tx("home.pricing.starter.features"))} />
          <div className="mt-auto pt-8">
            <Link to="/auth" search={{ mode: "signup", buy: "single" }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-white/20" style={font}>
              {tx("home.offer.buy_button")} <ArrowIcon className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-xs text-white/40">{tx("home.pricing.starter.note")}</p>
          </div>
        </div>

        {/* Growth */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl flex flex-col">
          <div className={cardTitle} style={font}>Growth</div>
          <p className="mt-1 text-sm text-white/50">{tx("home.pricing.growth.sub")}</p>
          <PriceLine price={GROWTH_PRICE} unit="/ month" />
          <Features lines={lines(tx("home.pricing.growth.features"))} />
          <div className="mt-auto pt-8">
            <Link to="/auth" search={planSearch("growth")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#4ade80]/50 bg-[#4ade80]/10 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-[#4ade80]/20" style={font}>
              {plan.cta} <ArrowIcon className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-xs text-white/40">{plan.note}</p>
          </div>
        </div>

        {/* Complete */}
        <div className="relative overflow-hidden rounded-3xl border border-[#4ade80]/40 bg-gradient-to-br from-[#16213e]/80 to-[#0a0a16]/60 p-8 backdrop-blur-xl shadow-[0_0_50px_-12px_rgba(74,222,128,0.35)] flex flex-col">
          <div aria-hidden className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#4ade80]/20 blur-3xl" />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div>
              <div className={cardTitle} style={font}>Complete</div>
              <p className="mt-1 text-sm text-white/50">{tx("home.pricing.complete.sub")}</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#4ade80] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0a0a16]" style={font}>{tx("home.pricing.complete.badge")}</span>
          </div>
          {hasAnnual && (
            <div className="relative z-10 mt-5 inline-flex flex-wrap self-start rounded-full border border-white/10 bg-white/5 p-1 text-xs font-bold" style={font}>
              {([["complete", "Monthly"], ["complete_annual", saving ? `Annual · ${saving}` : "Annual"]] as [CompleteTerm, string][]).map(([k, label]) => (
                <button key={k} type="button" onClick={() => setTerm(k)}
                  className={`rounded-full px-4 py-1.5 transition-colors ${term === k ? "bg-[#4ade80] text-[#0a0a16]" : "text-white/60 hover:text-white"}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="relative z-10">
            <PriceLine
              price={annual ? COMPLETE_ANNUAL_PRICE : COMPLETE_MONTHLY_PRICE}
              unit={annual ? "/ year" : "/ month"}
              extra={annual ? effectiveMonthly("complete", "year") : undefined}
            />
            <Features lines={lines(tx("home.pricing.complete.features"))} />
          </div>
          <div className="relative z-10 mt-auto pt-8">
            <Link to="/auth" search={planSearch(annual ? "complete_annual" : "complete")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4ade80] to-[#a78bfa] px-5 py-3 text-sm font-bold text-[#0a0a16] transition-all hover:shadow-[0_0_30px_-6px_rgba(167,139,250,0.7)]" style={font}>
              {plan.cta} <ArrowIcon className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-xs text-white/40">{plan.note}</p>
          </div>
        </div>
      </div>

      {/* Guarantee trust line under both */}
      {GUARANTEE_LABEL && (
        <div className="mx-auto mt-6 flex max-w-4xl items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-center">
          <svg className="h-5 w-5 shrink-0 text-[#4ade80]" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 1.5l6.5 2.6v5.2c0 4-2.8 7.6-6.5 8.7-3.7-1.1-6.5-4.7-6.5-8.7V4.1L10 1.5zm3.7 6.8a1 1 0 00-1.4-1.4L9 10.2 7.7 8.9a1 1 0 10-1.4 1.4l2 2a1 1 0 001.4 0l4-4z" />
          </svg>
          <p className="text-sm text-white/70">
            <span className="font-bold text-white">{GUARANTEE_LABEL}</span> {tx("home.pricing.guarantee")}
          </p>
        </div>
      )}

    </section>
  );
}


function FinalCTA() {
  const tx = useT();
  return (
    <section className="mt-20 md:mt-28">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16213e]/80 via-[#0a0a16] to-[#16213e]/80 ring-1 ring-inset ring-white/[0.06] p-10 md:p-16 text-center">
        <div aria-hidden className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-[#4ade80]/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-[#a78bfa]/20 blur-3xl" />
        <div className="relative z-10 max-w-2xl mx-auto">
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight" style={{ fontFamily: "'League Spartan', sans-serif" }}>
            {tx("home.cta.title")} <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4ade80] to-[#a78bfa]">{tx("home.cta.title_accent")}</span>
          </h2>
          <p className="mt-4 text-white/60">
            {tx("home.cta.body")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4ade80] to-[#a78bfa] px-7 py-3.5 text-sm font-bold text-[#0a0a16] shadow-[0_0_30px_-6px_rgba(167,139,250,0.6)]"
              style={{ fontFamily: "'League Spartan', sans-serif" }}
            >
              {tx("home.cta.primary")}
              <ArrowIcon className="h-4 w-4" />
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signin" }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 backdrop-blur px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              style={{ fontFamily: "'League Spartan', sans-serif" }}
            >
              {tx("home.cta.secondary")}
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/5 mt-8 py-10 text-white/60">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <div className="flex items-center gap-3">
              <img src={gemLogo.url} alt="GlobalEdgeMarkets" className="h-8 w-auto opacity-90" />
              <span className="font-display text-lg font-bold" style={{ fontFamily: "'League Spartan', sans-serif" }}>
                GEM.IQ Hub
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs text-white/40">
            <Link to="/methodology" className="hover:text-white">Methodology &amp; sources</Link>
            <a href="mailto:info@globaledgemarkets.com" className="hover:text-white">info@globaledgemarkets.com</a>
            <a href="https://globaledgemarkets.com" target="_blank" rel="noreferrer" className="hover:text-white">globaledgemarkets.com</a>
            <span>© {new Date().getFullYear()} GlobalEdgeMarkets</span>
          </div>
        </div>
        <p className="mt-6 text-xs text-white/40">
          GEM.IQ maturity tiers are GlobalEdgeMarkets' own scale. CMMI® is a registered trademark of ISACA; GEM.IQ is not affiliated with or endorsed by ISACA.
        </p>
      </div>
    </footer>
  );
}

function ArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 10h12m0 0l-5-5m5 5l-5 5" />
    </svg>
  );
}
