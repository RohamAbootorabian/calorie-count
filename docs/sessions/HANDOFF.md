<!-- HANDOFF.md is rewritten from this shape at every /session-end. Keep it SHORT:
     it's "where to pick up", not a history (the journal is the history). -->

# Handoff → Next Session

_Last updated: 2026-12-05 (plan 0045, visual redesign)_

## Where we are
**Plans 0001–0045 are all executed** (0017 abandoned). **Plan 0045, the visual redesign, is
code-complete in four commits but its DEVICE PASS HAS NOT BEEN DONE** — that is the single
biggest open item. The app no longer looks like the Expo starter: new colour/type/space
tokens, the meal photo promoted to the primary surface, a filmstrip of the day's meals on
Home, restructured History rows, and the old token names deleted behind an eslint guard.
Two real WCAG AA failures were found by measuring and fixed (the allergen red was shipping
at 4.02:1; dark-mode Save measured 3.79:1).

**`expo-image-manipulator` was added** (upload-time photo resize), so iOS needs
`pod install` + a rebuild before the current `main` runs on device.

**iOS build note:** `ios/` is gitignored and carries a hand-written `SceneDelegate` +
`UIApplicationSceneManifest` patch (Xcode 27 / iOS 27 SDK refuses to launch apps without
the UIScene life cycle, and Expo SDK 56 has no support for it — SDK 58 does). It survives
`pod install` but NOT `expo prebuild --clean`. The Podfile also carries a post_install that
raises every pod's deployment target, because Xcode 27 errors on anything below iOS 15.

**Previously:** Latest app feature = **plan
0040, smart meal reminders**. The last three: **0043** killed the allergen false positives (the
prompt's own `"May contain peanuts"` example was priming the model), **0042** closed RLS hole B1 —
`scripts/check-rls.ts` is now **68/68 PASS**, `--self-test` 49/49 — and **0044** added the
"this is an AI estimate, not medical advice" copy. Tree clean; tsc and lint pass.

## What changed recently
- **Plans 0018–0028** — weekly/monthly trends, goal line, plan-progress rings, device-timezone
  fixes + midnight rollover, Home Daily/Weekly/Monthly switcher, meal text note, manual meal date.
- **Plans 0029–0036** — single-tap "Analyze meal", SF Symbol tab icons, profile allergies +
  conditions (fed to the AI) with a red allergen warning, History search + date filter, health
  step in Onboarding, manual calorie/macro targets, manually add a meal item.
- **Plans 0037–0039** — DRY refactors: `useMealForm`, `useOwnedMealRows`, shared `SelectGroup`.
- **Plan 0040** — opt-in breakfast/lunch/dinner reminders that fire only if that window is
  unlogged (local `expo-notifications`, reconcile on foreground/save/settings; prefs in
  AsyncStorage per user).
- **Plan 0041 (2026-09-19)** — added `scripts/check-rls.ts`, a re-runnable prod isolation harness
  (67 attacks, `--self-test`, `--sweep`, guarded teardown). Plan 0001's deferred proof is now
  closed. The run command is in the script header.
- **Local move fix (2026-09-19)** — the project moved to `Desktop/Projects/calorie-count`. The
  stale absolute paths in `ios/Pods`, `node_modules/expo-modules-jsi/apple/.DerivedData` and a
  long-running Metro were all rebuilt or restarted. If a native build complains about
  `Desktop/calorie-count`, that's the cause.
- **Docs reconciliation (2026-09-19)** — the Status line had never been flipped to Done for 0001 and
  0029–0038; all fixed. Also fixed 0031's migration filename and the project path in CLAUDE.md.

## Next steps (pick up here)
1. **Plan 0045's device pass — the whole thing.** All 11 screens in both themes; the
   filmstrip's states (empty day, tap a photo, tap "+", a meal with no photo, 7+ meals);
   History rows with Edit/Delete on their own line; **the allergen warning and the 0044
   caption visible without scrolling on the smallest viewport**; Dynamic Type at AX5;
   iPhone SE-class width; VoiceOver ordering on Dashboard/History/review; and a real camera
   capture through the new resize path. Body text is now weight 400 (was 500) across ~94
   call sites — worth a judgement call on whether it reads too light.
   Plan 0045's open question 1 (the accent green `#3D5A40`) is also still unanswered; it is
   one token, so it is cheap to change now and expensive later.
2. **Plan 0042's phone smoke test is still outstanding** — save a photo meal, edit it from
   History, save Profile and Goals, and sign up a brand-new account. The constraint is live on prod,
   so a regression here would show as a save failing, not as bad data.
2. **Real-iPhone verification pass.** Many plans are "user device-verify pending" (0018–0036, see
   the JOURNAL "Pending" lines) plus 0040 reminders, native `Intl` tz on Hermes (0014/0022),
   `cacheKey` (0013), 0007 camera, 0012 delete confirm.
3. Candidates (user's call): History pagination past `limit(100)` (0033 search already reaches
   older meals); `DailyGoalsCard` extraction (0035 tech debt); per-macro trend.

## Open questions / risks
- **Process gap:** step 5 ("mark the plan Done") was being skipped, and so was `/session-end`
  (this handoff went a month stale). Flip the Status line in the same commit as the JOURNAL entry.
- **Native `Intl` timeZone**: Hermes without full-ICU can *silently* ignore `timeZone`. Only
  the iPhone pass can confirm it.
- **0011 cron** still not observed firing on schedule; spot-check
  `select * from cron.job_run_details order by start_time desc limit 5;`.
- **Tracked obligations:** self-serve account/bulk deletion (still email-routed); CORS prod
  origin + public-URL privacy mirror; custom SMTP; real tab art; OpenAI cap N=50/user/day.
  Legal: COMPANY_NAME "Heart Harmona", CONTACT_EMAIL saba@heartharmona.com.
- **Legal / store gaps (named in plan 0044, none started):**
  - **No Terms of Service.** A non-goal since plan 0010 and never actually tracked until now; the
    privacy policy is the interim home for the "not medical advice" caveat.
  - **App Store:** allergy flagging touches App Review 1.4.1 (physical harm), so the store
    description should carry the same caveat; `profiles.allergies` / `conditions` must appear in the
    App Privacy "Health & Fitness" label.
  - **Localization of safety copy:** the app is English-only, yet users may write their allergies in
    Persian (0043).

## How to resume
Run `/session-start`. Node is via nvm; if `node`/`npm` are missing, `source ~/.zshrc`.
Work from `/Users/roham_abt/Desktop/Projects/calorie-count`. Build **sequentially on `main`**
(commit straight, no PRs). **Converse in Persian.** Expo web dev server:
`npx expo start --web --port 8081` (8081 is the only origin `_shared/cors.ts` allows).
Supabase CLI is authed via the macOS keychain; migrations/verification SQL go through the
Management API; project ref `vldpfoczswakghkrkyrm`. Edge functions use **Deno**.
