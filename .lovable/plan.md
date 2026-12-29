# Free score: per-assessment access modes

Nothing is changed by this plan. It touches the protected Hub contract (submit, billing check, manifest, toolkit), so approval counts as permission for those files only.

## A. How it works today (checked in code and data)

| Step | Today | File |
|---|---|---|
| Sign-up | Email + password, signed in at once. Email confirmation is off: all 13 confirmed accounts were confirmed in the second they were created | `routes/auth.tsx`, `api/public/auth/session.ts` |
| Trial checkout | A `trial=1` link opens card checkout with 7 days | `lib/auth-checkout.ts` (`nextStep`), `billing/create-checkout.ts` |
| Plan check for apps | `authenticated, active, trialing, trial_exhausted, credits_available, entitled, plan_tier, selected_assessments, plan_assessment_limit, subscription, user` | `billing/check-subscription.ts` |
| Accept / refuse | Refused only for trial used (402 `trial_limit_reached`) and Growth limit (402 `plan_limit_reached`). A signed-in person with no plan is accepted and marked `unpaid`. Signed-out is accepted as `none` | `submissions/submit.ts` |
| Entitlement | Stored on the result as `subscription`, `trial`, `single_credit`, `unpaid` or `none` | same |
| Lock rule | Admin override wins; otherwise locked only when no paid plan and entitlement is `trial` or `unpaid`. `none` or missing counts as unlocked | `lib/report-settings.ts` |
| Status | Returns `report_locked` and `entitlement` for a result id | `submissions/status.ts` |
| Unlock page | Plans only; no-plan visitors already see "Continue to checkout" with no trial | `routes/unlock.tsx`, `components/checkout/PlanPicker.tsx` |
| Dashboard card | Locked results still show strongest, biggest gap and every dimension bar with scores | `lib/dashboard.server.ts`, `routes/dashboard.tsx` |
| Hub report page | Locked view follows Admin → Reports "trial access" and shows a benchmark teaser | `lib/hub/report-control.server.ts` |
| Published contract | `deep_links`, `pricing` (incl. `pricing.trial`, `pricing.copy`) at version 1.14.1 | `lib/hub/manifest.json`, `api/public/manifest.ts` |

## B. Proposed design

**Mode storage and Admin.** A new `access_mode` value on each assessment's registry row, edited in Admin → Assessments → Health & settings beside Pause, with a warning when an app has not yet reported contract 1.15.0. Published live (no rebuild, read by apps every 5 minutes) as:

```text
access.enabled                       true | false   (master switch)
access.default_mode                  "card_trial"
access.apps.<key>.mode               "free_score" | "card_trial" | "paid_only"
access.free.assessments_per_account  1
access.free.locked_view              "score_tier_top3_gaps"
deep_links.start_free                …/auth?mode=signup&free=1&redirect={return_url}
```
Manifest version 1.15.0. If the Hub cannot read the setting, every mode falls back to `card_trial`.

**Free allowance.** One server-only record per account: when the email was checked and when the free assessment was used (which result, which assessment). The claim is made before the result is saved, so two simultaneous submits cannot both win. Restored when: Admin "Delete user" (record goes with the account) and "Reset all reports" (cleared, as trial counters are today).

**Entitlement and lock rule.** New value `free`. New rule: override wins; otherwise a result is unlocked only if a paid plan is active or its entitlement is `subscription` or `single_credit`. That locks `free`, `trial`, `unpaid`, `none` and missing. Rows affected by closing the gap: 6 results marked `none`, all from Admin quick tests with no account; no customer result changes.

**Sign-up with no card.** `start_free` opens the same sign-up form with the card notice replaced by "No card needed. Confirm your email to see your score." After sign-up the Hub emails a confirm link; clicking it returns the person to the assessment. Turning on confirmation for all sign-ups would change TariffIQ and break sign-up in apps not yet updated, so the check is Hub-run and required for free starts only (owner decision 1).

**Plan check.** Same endpoint, existing fields untouched. New fields always: `free_available`, `email_confirmed`. With `?assessment=<key>` also: `access_mode`, `can_start`, `start_blocked_reason` (`sign_in`, `confirm_email`, `free_used`, `trial_used`, `plan_limit`, `payment_required` or null) and `next_url` (the Hub page to send them to).

**Submit.** Order: paid plan → unused trial slot → single credit → free → refuse. In `free_score` mode a signed-in, email-checked person with nothing else is accepted as `free`. Refusals, all HTTP 402 with `unlock_url`: `free_limit_reached`, `email_not_confirmed` (403), `payment_required` (`paid_only`). In `card_trial` mode submit behaves exactly as today, including `unpaid`.

**Top three gaps.** The Hub computes them from stored dimension scores: the three lowest, shown as name + tier, no numbers. For every locked result (free and trial) the dashboard card and the Hub report page show score, tier and those three lines only: no bars, no strongest/biggest-gap line, no benchmark teaser, and locked results leave the combined strengths/gaps bars. The data is removed on the server, not just hidden. UXIQ sends no dimensions, so it shows score and tier.

**Hub wording, driven by mode through one helper (`lib/access-mode.ts`).**

| Place | Today | free_score | card_trial | paid_only |
|---|---|---|---|---|
| Home hero button (`index.tsx:460`) | Start 7-day trial | Get your free score | unchanged | See plans |
| Home pricing note and plan buttons (`index.tsx:834, 884, 921`) | Card required… / Start 7-day trial | depends on decision 3 | | |
| Assessment pages (`IQLanding.tsx:56, 102, 256, 268`) | Start free trial; 7-day trial · 1 assessment scored | Get your free score; No card · score, tier and top three gaps | unchanged | Buy this assessment / See plans |
| Guide button (`docs_.market-entry…:239`) | Start free trial | Get your free score | | |
| Sign-up notice (`auth.tsx:300`, `hub/iq-context.ts` price line) | prices — 7-day trial; "taken to secure checkout" | No card needed… | unchanged | prices, checkout next |
| Dashboard card (`dashboard.tsx:126`) | Trial result — … | Free result — choose a plan to unlock | unchanged | n/a |
| Refusal text (`submit.ts:187`), sign-up email (`email-templates/signup.tsx:50`) | 7-day trial | mode wording | unchanged | |
| `llms.txt` 9, 10, 40; `PLAYBOOK.md` 152; `docs.tsx`; `iq-prompts.ts`; `pricing.copy.checkout_cta` / `trial_line` | trial | per mode | | |

No trial wording was found in stored Messaging or Admin global wording.

**Unlock page.** A free-result customer sees plans only with "Continue to checkout — $X", charged today. "Trial ends today" stays for real trial users only.

## C. Contract for the assessment apps

1. Read `access.apps.<your key>.mode` and `access.enabled` from the manifest every 5 minutes. If missing or disabled, behave as `card_trial`.
2. Before starting, call check-subscription with `?assessment=<key>`. Start only when `can_start` is true; otherwise send the person to `next_url`.
3. Links: signed-out in `free_score` → `deep_links.start_free`; `card_trial` → `signup_trial_*`; `paid_only` → `buy_single_assessment` or `unlock`. Always add your page as `redirect`.
4. Submit as today, signed in, with `attempt_id`.
5. On 402 `free_limit_reached` or `payment_required`, go to the `unlock_url` in the reply. On 403 `email_not_confirmed`, show "confirm your email".
6. A locked view may show score, tier and the three lowest dimensions by name and tier. Nothing else.
7. Locked or not always comes from the status endpoint, never from your own logic.
8. Never write to HubSpot.

No flag day: every app starts in `card_trial`; the owner switches each one to `free_score` in Admin only after that app is updated. TariffIQ stays `card_trial` and needs no change.

## D. Database (additive only)

- `hub_iq_apps.access_mode`, default `card_trial`.
- `hub_global_settings.access_modes_enabled`, default off.
- New server-only table for the free allowance and email check; no customer access.

Nothing is dropped, renamed or retyped, and existing rows get safe defaults, so this fits "backward incompatible migrations: never allow".

## E. Existing accounts and results

| Group | What changes |
|---|---|
| 2 active plans, 1 `subscription` result | Nothing |
| 2 accounts shown as trialing past their end date, 2 `trial` results | Stay locked; Hub view narrows to score, tier, top three gaps. Stale status is a separate small fix |
| 19 accounts with no plan (10 imported and never signed in, 5 test, 4 real), none with a result | Get the one free assessment after the email check |
| 6 test results marked `none` | Become locked |

## F. HubSpot and Stripe (list only)

- `gem_entitlement` is a dropdown with only Plan, Trial, Single assessment, None. `free` needs a new option; `unpaid` is already missing.
- `gem_report_locked` and `gem_report_url` need no change (free is locked, so it gets the Hub page and no PDF).
- "Day 5 trial unlock" keys on trial + locked and will not fire for free. Recommend a copy of it for free + locked.
- "Day 2 tier advice", "Day 90 retake", "Set marketing contact" run for everyone; review Day 2 wording so it does not promise a full report.
- Stripe: no new products or prices; the free path never reaches Stripe; test key stays.

## G. Tests and off switch

Tests: lock rule for every entitlement; mode resolution and fallback; one free per account including simultaneous submits; trial slot and credit used before free; each refusal; `card_trial` unchanged; allowance restored by delete and reset; top three gaps (ties, fewer than three, none); dashboard sends no dimension data for locked results; wording per mode; `start_free` routing and return address.

Off switch: Admin "Free score: on/off". Off (the default after build) makes every assessment `card_trial` everywhere at once. Existing results are never changed.

## H. Risks, abuse and build order

- Repeat sign-ups with new emails: email check required; `name+tag@` variants count as one; disposable domains are not blocked at launch; Admin shows free starts per day.
- Signed-out submits used to dodge the limit: closed by the new lock rule.
- Edited app code: the Hub decides at submit and at status, so the app cannot unlock itself.
- Shared links: a locked link shows only score, tier and three gap names.
- Mixed modes on the home page: one button cannot describe six assessments; the hero follows the majority mode.

**Approval 1 (engine, invisible while off):** database, Admin mode setting and switch, manifest 1.15.0, plan check, submit, lock rule, `start_free` and email check, restore on delete/reset, toolkit and app prompts, tests.
**Approval 2 (what people see):** locked dashboard card and report page, mode-driven wording, sign-up email, llms.txt, Playbook, quick-test variant.
Then: switch on, update the five apps one by one, HubSpot under separate approval.

## Owner decisions

1. Email check: Hub-run for free starts only (recommended) or confirmation for every sign-up.
2. Does a used trial assessment count as the one free assessment? Recommended: yes.
3. Trial on paid plans: recommend keeping it only where an assessment is `card_trial`. Dropping it elsewhere makes "free score, then pay" one clear path; keeping it gives a second no-charge route that delays first payment and can hand out a second locked result.
4. `paid_only`: does an unused trial slot count? Recommended: no.
