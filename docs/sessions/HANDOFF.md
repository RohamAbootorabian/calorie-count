<!-- HANDOFF.md is rewritten from this shape at every /session-end. Keep it SHORT:
     it's "where to pick up", not a history (the journal is the history). -->

# Handoff → Next Session

_Last updated: 2026-11-05 (off-project session — no app changes)_

## Where we are
**Plans 0001–0044 are all executed and pushed** (0017 abandoned). Latest app feature = **plan
0040, smart meal reminders**. The last three: **0043** killed the allergen false positives,
**0042** closed RLS hole B1 (`scripts/check-rls.ts` is **68/68 PASS**, `--self-test` 49/49), and
**0044** added the "AI estimate, not medical advice" copy. Tree clean; `npx tsc --noEmit` **0**
and `npm run lint` **0** as of this session.

## What changed this session
- **Nothing in this repo.** The session went entirely to the user's university coursework in
  sibling folders (`~/Desktop/Projects/research-method-hw{1..5}`), which are not tracked here.
- Only `docs/JOURNAL.md` (one dated entry) and this handoff were touched.
- Every item under "Next steps" and "Open questions / risks" below is carried over **unchanged
  and still open** — nothing was picked up or closed.

## Next steps (pick up here)
1. **Plan 0042's phone smoke test is the one outstanding item** — save a photo meal, edit it from
   History, save Profile and Goals, and sign up a brand-new account. The constraint is live on
   prod, so a regression here would show as a save failing, not as bad data.
2. **Real-iPhone verification pass.** Many plans are "user device-verify pending" (0018–0036, see
   the JOURNAL "Pending" lines) plus 0040 reminders, native `Intl` tz on Hermes (0014/0022),
   `cacheKey` (0013), 0007 camera, 0012 delete confirm.
3. Candidates (user's call): History pagination past `limit(100)` (0033 search already reaches
   older meals); `DailyGoalsCard` extraction (0035 tech debt); per-macro trend.

## Open questions / risks
- **Process gap:** step 5 ("mark the plan Done") has been skipped before. Flip the Status line in
  the same commit as the JOURNAL entry.
- **Native `Intl` timeZone**: Hermes without full-ICU can *silently* ignore `timeZone`. Only the
  iPhone pass can confirm it.
- **0011 cron** still not observed firing on schedule; spot-check
  `select * from cron.job_run_details order by start_time desc limit 5;`.
- **Stale native paths:** the project moved to `Desktop/Projects/calorie-count`. If a native build
  complains about the old `Desktop/calorie-count`, rebuild `ios/Pods` /
  `node_modules/expo-modules-jsi/apple/.DerivedData` and restart Metro.
- **Tracked obligations:** self-serve account/bulk deletion (still email-routed); CORS prod origin
  + public-URL privacy mirror; custom SMTP; real tab art; OpenAI cap N=50/user/day.
  Legal: COMPANY_NAME "Heart Harmona", CONTACT_EMAIL saba@heartharmona.com.
- **Legal / store gaps (named in plan 0044, none started):**
  - **No Terms of Service.** A non-goal since plan 0010; the privacy policy is the interim home
    for the "not medical advice" caveat.
  - **App Store:** allergy flagging touches App Review 1.4.1 (physical harm), so the store
    description should carry the same caveat; `profiles.allergies` / `conditions` must appear in
    the App Privacy "Health & Fitness" label.
  - **Localization of safety copy:** the app is English-only, yet users may write their allergies
    in Persian (0043).
- **Local env gotcha (new):** system Python 3.13 on this machine has no CA certificates, so HTTPS
  from Python fails with `CERTIFICATE_VERIFY_FAILED`; `curl` works. Irrelevant to the app build,
  but it will bite any local Python tooling.

## How to resume
Run `/session-start`. Node is via nvm; if `node`/`npm` are missing, `source ~/.zshrc`.
Work from `/Users/roham_abt/Desktop/Projects/calorie-count`. Build **sequentially on `main`**
(commit straight, no PRs). **Converse in Persian.** Expo web dev server:
`npx expo start --web --port 8081` (8081 is the only origin `_shared/cors.ts` allows).
Supabase CLI is authed via the macOS keychain; migrations/verification SQL go through the
Management API; project ref `vldpfoczswakghkrkyrm`. Edge functions use **Deno**.
