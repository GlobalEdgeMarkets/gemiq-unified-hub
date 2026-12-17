# CMMI® trademark cleanup — Hub public wording

Wording only. No change to scoring, tiers, stored data, APIs, manifest version or styling.

## What the search found

"CMMI" appears in exactly three files, all listed below. It does not appear in:

- `public/llms.txt`, the sitemap, `src/lib/hub/manifest.json`, `PLAYBOOK.md`, `src/lib/hub/iq-site-copy.json`
- email templates, report pages (`/report/<id>`, combined report) or the default methodology text
- stored wording: Messaging draft, assessment content, combined-score methodology, report settings, global settings, follow-up rules, app registry (all checked with a read-only query: 0 matches)

AI report-generation prompts: the Hub has none. The only AI call is the admin tracking audit (`src/lib/posthog-audit.server.ts`), which never describes results. Reports are written by each assessment app, so the "never call it a CMMI level" rule can only reach them through the prompts the Hub hands to those apps (see item 4).

## 1. `src/components/home/MaturityLadder.tsx`

| Where | Now | After |
|---|---|---|
| Doc comment | `CMMI × TRL/MRL maturity ladder — the scale every GEM.IQ score maps to.` | `GEM.IQ five-tier maturity ladder (inspired by established maturity models; TRL/MRL bands for reference).` |
| Heading | `CMMI × TRL/MRL maturity ladder` | `The GEM.IQ maturity ladder` |
| Body | `…scored on the same five tiers, aligned to CMMI process maturity and to bands of technology and manufacturing readiness. That is what…` | `…scored on the same five tiers, inspired by established process-maturity models such as CMMI® and referenced to bands of technology and manufacturing readiness (TRL/MRL). That is what…` |
| Row labels | `Initial`, `Managed`, `Defined`, `Quantitatively managed`, `Optimizing` shown beside each tier | Removed (the `cmmi` field and its span). Rows keep number, tier name (Reactive, Developing, Defined, Advanced, Optimized) and the TRL/MRL band. |

## 2. `src/lib/hub-page-copy.ts`

| Key | Now | After |
|---|---|---|
| `home.methodology.title` | `CMMI · TRL/MRL · WCAG · Tariff engineering doctrine` | `GEM maturity scale · TRL/MRL · WCAG-referenced UX · Tariff engineering doctrine` |

The Messaging draft does not hold this key yet, so the next "Pull assessment page wording" picks up the new text; no data change needed.

## 3. `src/routes/docs_.market-entry-maturity-frameworks.tsx`

| Where | Now | After |
|---|---|---|
| `TITLE` (page title, share title, JSON-LD headline) | `Market Entry Maturity Assessment: CMMI, TRL & MRL Guide` | `Market Entry Maturity Assessment: Applying Maturity Models and TRL/MRL` |
| `DESCRIPTION` (meta, share, JSON-LD) | `How CMMI and TRL/MRL maturity frameworks apply to market entry strategy — a practical executive readiness benchmarking guide from GEM.IQ.` | `How established maturity models such as CMMI® and TRL/MRL readiness levels apply to market entry — a practical executive benchmarking guide from GEM.IQ.` |
| H1 | `Market entry maturity assessment: applying CMMI and TRL/MRL to global expansion` | `Market entry maturity assessment: applying maturity models like CMMI® and TRL/MRL to global expansion` (same highlight colour on "CMMI®" and "TRL/MRL") |
| Intro | `This guide maps CMMI and TRL/MRL onto market entry…` | `This guide applies the logic of process-maturity models such as CMMI and of TRL/MRL to market entry…` |
| Frameworks paragraph (first body mention) | `CMMI (Capability Maturity Model Integration) grades an organization…` | `CMMI® (Capability Maturity Model Integration) grades an organization…` |
| Scale intro | `…optimized — which align to CMMI levels and to bands of TRL/MRL readiness.` | `…optimized — which loosely parallel the progression in process-maturity models such as CMMI® and are referenced to bands of TRL/MRL readiness.` |
| LEVELS labels (field renamed `cmmi` → `tier`) | `Initial / Reactive`, `Managed / Developing`, `Defined`, `Quantitatively Managed / Advanced`, `Optimizing` | `Reactive`, `Developing`, `Defined`, `Advanced`, `Optimized` |
| LEVELS descriptions and TRL/MRL bands | — | Unchanged |
| "How to run the benchmark", step 2 (found in search, not in your list) | `A CMMI Level 4 organization can still be TRL 5 in a new market.` | `An organization with mature, measured processes can still be TRL 5 in a new market.` |
| New footnote, above the footer | — | `CMMI® is a registered trademark of ISACA. GEM.IQ is not affiliated with or endorsed by ISACA, and GEM.IQ results are self-assessments, not CMMI appraisals or ratings. TRL and MRL are public readiness scales developed by NASA and the US Department of Defense.` (small muted text, existing styles) |

## 4. Other usage and report prompts

No other user-visible "CMMI" exists. Two additions proposed:

- `src/lib/iq-prompts.ts` (the sync and onboarding prompts handed to assessment apps): add one rule line — `Never describe a GEM.IQ result as a CMMI level, rating, certification or appraisal, and never imply ISACA endorsement. Tiers are GlobalEdgeMarkets' own scale.` This file is outside the protected Hub paths. It reaches each app only when you next send it the prompt.
- No Hub AI report prompt exists to edit; nothing to change there.

## 5. Disclaimer line

Text: `GEM.IQ maturity tiers are GlobalEdgeMarkets' own scale. CMMI® is a registered trademark of ISACA; GEM.IQ is not affiliated with or endorsed by ISACA.`

- `src/routes/index.tsx` — home page `Footer`: one small muted line under the existing links.
- `src/routes/methodology.tsx` — same line under "The maturity stages" section.

Assessment landing pages (`src/components/IQLanding.tsx` footer) don't mention CMMI, so they are left alone unless you want the line there too.

## Flagged, not changed

- `home.methodology.body`: "Every IQ is built on a peer-reviewed framework…" sits right under the renamed tile heading. With "GEM maturity scale" leading the heading, "peer-reviewed" may overclaim. Suggested: "Every IQ draws on recognised frameworks in its discipline — so scores map to language your board already speaks." Only if you approve.
- The six standalone assessment sites and the WordPress site are separate projects and were not searched.

## Technical details

- Files edited: `MaturityLadder.tsx`, `hub-page-copy.ts`, `docs_.market-entry-maturity-frameworks.tsx`, `index.tsx` (Footer only), `methodology.tsx`, `iq-prompts.ts`.
- No manifest bump, SDK mirror, migration or data write. No existing test references the changed strings.
- Check after editing: build entry, existing test run, and a repo-wide search confirming every remaining "CMMI" carries ® where required and no CMMI level name is paired with a GEM tier.
- Not published automatically.
