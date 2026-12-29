import { hubspotEntitlement } from "@/lib/access-mode";
import { normalizeTier, tierFromScore } from "./tiers";
import type { AssessmentSpec, SubmissionForMapping, HubSpotPropertyValues, PropertyDef } from "./types";
import { tariffiq } from "./tariffiq";
import { readinessiq } from "./readinessiq";
import { uxiq } from "./uxiq";
import { techservicesiq } from "./techservicesiq";
import { gtmiq } from "./gtmiq";
import { salesiq } from "./salesiq";
import { productiq } from "./productiq";
import { aitransformiq } from "./aitransformiq";

/**
 * Central registry of every GEM.IQ assessment.
 * To add a new IQ: create a spec file in this folder and add it to this array.
 * That single change also wires up:
 *   - HubSpot property bootstrap for the new IQ's fields
 *   - Contact-property mapping on every submit
 *   - Rollup counts (gem_assessments_taken / _count / high / low)
 */
export const REGISTRY: AssessmentSpec[] = [
  tariffiq,
  readinessiq,
  uxiq,
  techservicesiq,
  gtmiq,
  salesiq,
  productiq,
  aitransformiq,
];

/**
 * Retired IQs. Their specs stay in REGISTRY so historical submissions keep
 * mapping to HubSpot, but they are never marketed or onboarded.
 * Retiring another IQ = add its key here.
 */
export const RETIRED_KEYS: ReadonlySet<string> = new Set(["readinessiq", "techservicesiq"]);

/** Specs for IQs that are live and onboardable today. */
export const LIVE_REGISTRY: AssessmentSpec[] = REGISTRY.filter((s) => !RETIRED_KEYS.has(s.key));

export const REGISTRY_BY_KEY: Record<string, AssessmentSpec> =
  Object.fromEntries(REGISTRY.map(s => [s.key, s]));

export const ASSESSMENT_KEYS = REGISTRY.map(s => s.key);

/** Property definitions from every registered IQ (for the bootstrap route). */
export function collectAllPropertyDefs(): PropertyDef[] {
  const seen = new Set<string>();
  const out: PropertyDef[] = [];
  for (const spec of REGISTRY) {
    for (const p of spec.contactProperties) {
      if (seen.has(p.name)) continue;
      seen.add(p.name);
      out.push(p);
    }
  }
  return out;
}

/**
 * Build the FULL HubSpot property map for a contact based on ALL their
 * submissions to date. This is what the Hub PATCHes to HubSpot on every
 * submit — single API call combining:
 *   1. Latest-per-IQ fields (from each registered spec's mapper)
 *   2. Rollup fields (customer flag, counts, high/low, assessments-taken)
 *   3. Workflow-trigger fields (gem_assessment_tool + gem_assessment_date
 *      refreshed to the NEW submission)
 */
export function buildContactProperties(args: {
  email: string;
  /** All submissions for this email, newest first. */
  history: SubmissionForMapping[];
  /** The submission that just landed (drives workflow-trigger refresh). */
  current: SubmissionForMapping;
  /** Optional identity fields lifted from submission.metadata. */
  contact?: { first_name?: string; last_name?: string; company?: string; phone?: string };
  /** Extra fields HubSpot workflows use for follow-up emails (set on live submits). */
  workflow?: { submission_id: string; report_url: string; report_locked: boolean; entitlement: string };
  /** Combined GEM.IQ score (computed by the caller with the admin weights). */
  composite?: { score: number | null; tier: string | null; next: string | null };
}): HubSpotPropertyValues {
  const props: HubSpotPropertyValues = {
    email: args.email,
    // Workflow trigger — always refreshed on every submit
    gem_assessment_tool: args.current.assessment_key,
    gem_assessment_date: args.current.submitted_at.slice(0, 10),
    gem_assessment_score: args.current.score,
    gem_score_tier: normalizeTier(args.current.tier) ?? tierFromScore(args.current.score),
  };
  if (args.workflow) {
    // Follow-up emails are sent by HubSpot workflows; these fields drive them.
    props.gem_assessment_submitted_at = args.current.submitted_at;
    props.gem_assessment_label = REGISTRY_BY_KEY[args.current.assessment_key]?.displayName ?? args.current.assessment_key;
    props.gem_submission_id = args.workflow.submission_id;
    // Locked or trial results always get the Hub's own report page (it enforces the lock);
    // only unlocked, non-trial results get the customer report link.
    props.gem_report_url = args.workflow.report_locked || args.workflow.entitlement === "trial"
      ? `https://gemiq.globaledgemarkets.com/report/${args.workflow.submission_id}`
      : args.workflow.report_url;
    props.gem_report_locked = args.workflow.report_locked;
    // HubSpot's dropdown has no "free" option yet, so free is sent as "none" — see access-mode.ts.
    props.gem_entitlement = hubspotEntitlement(args.workflow.entitlement);
  }

  if (args.contact?.first_name) props.firstname = args.contact.first_name;
  if (args.contact?.last_name)  props.lastname  = args.contact.last_name;
  if (args.contact?.company)    props.company   = args.contact.company;
  if (args.contact?.phone)      props.phone     = args.contact.phone;

  // Latest submission per assessment_key
  const latestByKey = new Map<string, SubmissionForMapping>();
  for (const s of args.history) {
    if (!latestByKey.has(s.assessment_key)) latestByKey.set(s.assessment_key, s);
  }

  for (const [key, sub] of latestByKey) {
    const spec = REGISTRY_BY_KEY[key];
    if (!spec) continue; // unknown assessment key; skip mapping
    const locked = sub === args.current || (sub.assessment_key === args.current.assessment_key && sub.submitted_at === args.current.submitted_at)
      ? !!args.workflow?.report_locked
      : false;
    Object.assign(props, gateLinks(dropEmpty(spec.toContactProperties(sub)), sub, locked));
  }

  // Rollup
  const distinctKeys = [...latestByKey.keys()];
  const scores = args.history.map(s => s.score).filter((n): n is number => typeof n === "number");
  const newest = args.history[0] ?? args.current;
  let highScore = -Infinity, highTool = "";
  let lowScore = Infinity;
  for (const s of args.history) {
    if (typeof s.score !== "number") continue;
    if (s.score > highScore) { highScore = s.score; highTool = s.assessment_key; }
    if (s.score < lowScore) lowScore = s.score;
  }

  props.gem_customer = true;
  props.gem_last_assessment = newest.assessment_key;
  props.gem_last_score = newest.score;
  props.gem_last_tier = newest.tier?.toLowerCase();
  props.gem_last_completed_at = newest.submitted_at.slice(0, 10);
  props.gem_assessments_count = distinctKeys.length;
  // HubSpot multi-checkbox wants semicolon-delimited option values
  props.gem_assessments_taken = distinctKeys.sort().join(";");
  if (args.composite) {
    if (args.composite.score != null) props.gem_composite_score = args.composite.score;
    props.gem_composite_tier = args.composite.tier ?? "";
    props.gem_next_assessment = args.composite.next ? (REGISTRY_BY_KEY[args.composite.next]?.displayName ?? args.composite.next) : "";
  }
  if (scores.length) {
    props.gem_high_score = highScore;
    props.gem_low_score = lowScore;
    props.gem_high_score_tool = highTool;
  }

  return props;
}

/**
 * Never send an empty value to HubSpot: null/""/empty arrays/NaN would blank
 * whatever the contact already has. Missing data is simply left out.
 */
export function dropEmpty(p: HubSpotPropertyValues): HubSpotPropertyValues {
  const out: HubSpotPropertyValues = {};
  for (const [k, v] of Object.entries(p)) {
    if (v == null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    if (typeof v === "number" && !Number.isFinite(v)) continue;
    out[k] = v;
  }
  return out;
}

/** Report/PDF link fields (per-IQ `*_pdf_*`). */
const LINK_FIELD = /_pdf_/;

/** Trial or locked results never send report links; scores and detail still go. */
export function gateLinks(p: HubSpotPropertyValues, sub: SubmissionForMapping, locked: boolean): HubSpotPropertyValues {
  const trial = (sub.metadata as { entitlement?: unknown } | null | undefined)?.entitlement === "trial";
  if (!trial && !locked) return p;
  const out: HubSpotPropertyValues = {};
  for (const [k, v] of Object.entries(p)) if (!LINK_FIELD.test(k)) out[k] = v;
  return out;
}
