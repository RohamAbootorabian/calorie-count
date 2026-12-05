# Plan: Visual redesign — from Expo starter to a designed app

- **Status**: ~~Draft~~ → ~~In Review~~ → ~~Approved~~ (10 blockers resolved in body) → ~~In Progress~~ → **Done** (2026-12-05, code-complete; device pass still pending — see Execution log)
- **Created**: 2026-12-05
- **Plan #**: 0045

## Problem / Goal

The app works but it has never been designed. What ships today is the
`create-expo-app` starter system with features bolted on:

- **The palette was inherited, not chosen.** `src/constants/theme.ts` still carries the
  template's own header comment. `primary` is `#2E7D32` / `#4CAF50` — Material Design
  Green 800 and Green 500, unmodified. Text is `#000000` on `#ffffff` and the exact
  inverse in dark. Green is defensible for a nutrition app; *this* green means "the
  first green within reach".
- **Everything is the same card.** `Card` applies one radius (16) and one grey fill to
  every block of content — today's calories, the macro bars, the allergen warning, a
  history row. When every surface is identical, nothing reads as more important than
  anything else, and hierarchy has to be carried by font size alone.
- **The photograph — the only thing that makes this app different — is 56px.**
  `history-screen.tsx` sets `THUMB_SIZE = 56`. The user's own meal photo, which is the
  app's input, its memory aid, and its sole piece of real visual content, is rendered
  at icon scale next to text.
- **The type scale has a hole and no treatment for numbers.** 48 / 32 / 16 / 14: nothing
  between body and 32, so a mid-level heading has to pick between "huge" and "body".
  Numbers — the app's primary content — get no tabular figures, so digits jitter as
  totals update.
- **The spacing names lie.** `one: 4, two: 8, three: 16, four: 24, five: 32, six: 64`.
  The names imply a linear scale that the values don't follow, so consistent rhythm
  across screens happens by accident rather than by construction.

**Done looks like:** a deliberate token system (color, type, space, radius, surface
roles) that the whole app is rebuilt on; all 11 screens laid out to that system; the
meal photograph promoted from decoration to the primary surface; and every safety
constraint from plans 0043/0044 preserved and re-measured, not quietly weakened.

## Non-goals

- **No schema change, no Edge Function change**, no change to what the AI is asked or
  returns. *(This used to read "no new data fetched, no new network call". Review proved
  that false — the Dashboard filmstrip needs columns the Dashboard does not fetch and a
  second signed-URL mint. See "Data model / schema impact", which now states the real cost.)*
- **No custom typeface.** Decided with the user: no *new* face is added. Native keeps the
  system font so Dynamic Type works without manual scaling; **web keeps its existing
  `--font-display` stack** (`global.css:2-4` — `Spline Sans, Inter, …`), which has never
  been the system font. Personality comes from weight, size, spacing and surface.
- **No styling library migration.** No NativeWind/Tamagui/unistyles. We stay on
  `StyleSheet` + the existing `useTheme()` hook.
- **No navigation restructure.** The tab set and routes stay exactly as they are. *(The
  filmstrip does add two tap targets; they are specified under "Behaviour added" rather
  than smuggled in under "pure presentation".)*
- **Not re-opening settled copy.** The safety wording from plan 0044 is unchanged; this
  plan changes how it is *presented*, never what it says.

## Proposed approach

### Design direction

**Grounding.** The product: photograph a meal, get an estimate of what is in it. The
audience: someone logging food who will not weigh portions or search a database. The
primary job: log in seconds, then answer "is today on track?".

Two facts about this subject drive every choice below:

1. **The content is loud.** Food photographs are saturated, warm and wildly varied, and
   they are the user's own. Any strong brand color competes with them and loses. So the
   chrome goes *quiet* — low-chroma neutrals, one accent spent sparingly. This is the
   opposite of the usual fitness-app instinct to brand everything, and it's the single
   most defensible choice available for an app whose screens are mostly photographs.
2. **The numbers are estimates and the app already knows it.** Plans 0043 and 0044 exist
   entirely because a confident-looking number was reassuring people wrongly. The design
   should carry that honesty: an estimated figure and a user-entered figure must not look
   identical, and the allergen alert must remain, by a wide margin, the loudest element
   on any screen it appears on.

**Principles.**

1. *The photograph is the surface, not an attachment.* Where a meal has a photo, the
   photo is the thing you see first and the numbers sit with it, not the other way round.
   **But never under safety copy** — see principle 5.
2. *Hierarchy comes from surface, not decoration.* Three surface colors (`ground`,
   `raised`, `sunken`) replace one card used for everything. Shadows and gradients are
   not used to signal importance. **Hairlines are, where surface separation alone cannot
   carry it:** review measured the proposed surfaces at 1.10–1.12:1 against each other,
   which is imperceptible on an OLED phone in daylight. So adjacent surfaces must clear
   **≥1.3:1**, and where they cannot, a `line` hairline is the sanctioned fallback rather
   than a violation. `media` is a *layout* role (zero padding, `Radius.photo`,
   `overflow:'hidden'`), not a color.
3. *Quiet chrome, loud content.* The accent carries two meanings and no more: **logged /
   on track**, and **links**. Alert, success and destructive states keep their own
   dedicated tokens — an app with a 5-variant `Button` and a safety-critical warning
   cannot run on one accent.
4. *Estimates look like estimates.* Distinct treatment for AI-derived numbers vs. ones
   the user typed or confirmed.
5. *No text over a photograph — ever.* Not the dish name, not the figures, and above all
   not safety copy. A photo has no measurable contrast ratio (it is per-pixel and
   per-meal), so text over it is unverifiable by construction, and a scrim only hides the
   problem on bright plates. All text sits on `ground`, `raised` or `sunken`.

### Tokens

**Color.** Every one of today's 11 keys gets a successor — review found the first draft had
silently dropped six that `Button`, `Input` and `SegmentedControl` read by name. The
migration is a rename plus three additions (`sunken`, `onAccent`, `mediaEdge`), not a
replacement.

| today | new | light | dark | consumers |
|---|---|---|---|---|
| `background` | `ground` | `#FBFAF8` | `#141311` | page background |
| `backgroundElement` | `raised` | `#FFFFFF` | `#1F1D1A` | `Card`, 6 `ThemedView` sites |
| — *(new)* | `sunken` | `#F0EDE8` | `#2A2722` | tracks, placeholders, wells |
| `backgroundSelected` | `selected` | `#E4E0D8` | `#38342E` | `segmented-control` |
| `text` | `ink` | `#1A1917` | `#F2EFE9` | default text |
| `textSecondary` | `inkSoft` | `#5E5A54` | `#B5AFA6` | 73 call sites |
| `border` | `line` | `#DAD5CC` | `#3A352F` | inputs, hairlines |
| `primary` | `accent` | `#3D5A40` | `#7FA37C` | CTA, links, on-track |
| `primaryText` | `onAccent` | `#FFFFFF` | `#141311` | text on `accent` fills |
| `danger` | `danger` | `#B3261E` | `#F2897B` | allergen warning, errors |
| `dangerStrong` | `dangerStrong` | `#B3261E` | `#C62828` | destructive button fill |
| `success` | `success` | `#2F5D33` | `#5C8F5E` | save confirmation |
| — *(new)* | `mediaEdge` | `#D6D0C6` | `#433E37` | photo + placeholder boundary |

Two values moved for measured reasons, not taste:

- **`danger` darkens `#D14343` → `#B3261E`.** The first draft claimed the red "keeps its
  present strength… more dominant, not less". That is arithmetically backwards: a warmer,
  darker ground *lowers* the ratio. Worse, review found the red **already fails AA today**
  at 4.02:1 in the Capture flow, because `MealEditorForm` renders inside the preview `Card`
  (`capture-screen.tsx:300`) on `#F0F0F3`, not on the white `Screen` the 0044 figures
  assumed. `#B3261E` clears 4.5:1 on all three surfaces in both themes. **This plan fixes a
  shipped accessibility failure; it does not preserve one.**
- **`inkSoft` darkens `#6B6760` → `#5E5A54`** (and lightens in dark) so the 0044 disclaimer
  holds its corrected baseline on `ground`, `raised` *and* `sunken`.

`accent` carries CTA, links and on-track. It is not an alert color, and `danger`/`success`
are not "decoration that principle 3 forbids" — they are state, and state keeps its tokens.

**Type.** Role names are **disjoint from today's** on purpose. The first draft reused
`title` for a different size (48 → 20), which typechecks clean and would have silently
shrunk the Dashboard's calorie figure to 42% — the one number the redesign exists to
promote. Every stale call site must be a compile error.

| old role | new role | size / line | weight | notes |
|---|---|---|---|---|
| `title` (48) | `display` | 44 / 50 | 700 | the one big number per screen; tracking −1.5 |
| `subtitle` (32) | `headline` | 28 / 34 | 600 | section heads |
| — *(new)* | `heading` | 20 / 26 | 600 | card heads, meal names — fills the 16→32 hole |
| `default` (16) | `body` | 16 / 24 | 400 | |
| `smallBold` (14/700) | `label` | 14 / 20 | 600 | field labels, **safety copy** — sentence case, never all-caps |
| `small` (14/500) | `caption` | 14 / 20 | 400 | helper text |
| `link` / `linkPrimary` | `link` | 16 / 24 | 600 | `accent`-colored; 11 call sites |
| `code` | `code` | 12 / 16 | 500 | unchanged (1 site) |

Weights are all legal `TextStyle.fontWeight` members — the first draft's `650`/`450` are
not in RN's closed union and would have failed the plan's own `tsc` gate on the first file.

**Safety copy is pinned to `label`, never `caption`.** The 0044 disclaimer is 14px/700
today; `caption` at 14/400 would be lighter, and the first draft's 13/450 was lighter *and*
smaller. `label` at 14/600 is the floor.

`display` and `headline` get a central `maxFontSizeMultiplier` in `themed-text.tsx` — a cap,
never `allowFontScaling={false}`, which would freeze a number the user needs to read. At AX5
an uncapped 44pt figure is ~136pt. The 44/50 ratio also replaces the draft's 44/46, which was
tight enough to clip descenders.

Numeric readouts get `fontVariant: ['tabular-nums']` so digits stop shifting as totals
change. Legal on iOS and web; **ignored on Android** (out of scope, no Android target).

**Space.** Additive rename on a 4pt grid, not a hard swap — a hard rename touches all 36
importing files in Wave 1 and destroys the three-revertible-commits rationale:
`xs 4, sm 8, md 12, lg 16, xl 24, xxl 32, xxxl 48`. Wave 1 adds these alongside the old keys
marked `@deprecated`; each wave migrates only the files it is already editing; the final wave
deletes the old keys and adds an eslint `no-restricted-properties` guard.

Mapping: `one→xs`, `two→sm`, `three→lg`, `four→xl`, `five→xxl`, `six(64)→xxxl + lg` (4 sites).
`half(2)→xs(4)` at its 3 live sites — `history-screen.tsx:601-602` `rowInfo`/`macros` and the
`daily-summary` metric gap. That is a real 2pt row-height change in exactly the rows being
redesigned, so it is a decision, not the "noise" the first draft called it.

**Radius.** Deliberately differentiated rather than one value everywhere:
`photo 12, control 12, card 16, pill 999`. `sheet 24` is dropped — the app has no sheet,
and the draft's `control 10` broke the 4pt grid declared one line above it. `Radius.sm`'s
two sites (`calorie-bar-chart.tsx:125,129`) map to `pill`, matching the `daily-summary`
tracks they sit beside.

### The hero moment

Spend the boldness in one place: **the Dashboard's daily view**.

```
┌──────────────────────────────────┐
│  Today                           │   headline, left
│                                  │
│  1,840                           │   display figure, tabular
│  of 2,100 kcal — 260 left        │   body, inkSoft
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░              │   single track, accent fill
│                                  │
│  ┌────┐┌────┐┌────┐┌────┐        │   the day, seen as food:
│  │ 🍳 ││ 🥗 ││ 🍝 ││  + │        │   meal photos, horizontal,
│  └────┘└────┘└────┘└────┘        │   last cell = add a meal
│                                  │
│  Protein  118 / 140 g  ▓▓▓▓▓░    │   macros demoted to a
│  Carbs    190 / 230 g  ▓▓▓▓▓░    │   quiet three-row block
│  Fat        61 / 70 g  ▓▓▓▓▓▓    │
└──────────────────────────────────┘
```

The filmstrip of the day's own photos is the memorable element and it exists nowhere
else in the app. Everything around it stays disciplined: no shadows, no decorative
gradient, macros deliberately quieter than the calorie figure.

**Filmstrip constraints** (all of these came out of review; none are optional):

- **Capped at 6 cells + an "N more" cell.** A 20-meal day would otherwise mean 20 signed
  URLs and 20 full-resolution decodes on the app's most-visited screen.
- **Lazy `FlatList horizontal`**, not a `ScrollView` that mounts every cell.
- **Fixed aspect ratio (1:1) with `contentFit: 'cover'`.** Never the intrinsic ratio — a
  9:16 portrait or a panorama would resize the container after first paint and corrupt the
  parent list's scroll offset. This is the same guarantee `THUMB_SIZE` gives today.
- **A `mediaEdge` hairline on every cell**, loaded or placeholder. A `sunken` placeholder
  against `ground` measures 1.12:1 — an invisible rectangle, i.e. exactly the "empty hole"
  the edge-case list forbids. A mostly-dark photo (dim restaurant shots are common) loses
  its bounds for the same reason. Today's 56px thumbnail only works because it already has
  a hairline; principle 2 now sanctions it explicitly for media.
- **Accessibility:** each cell is labelled with the meal, not "View photo" — `"{dish},
  {time}, {kcal} kcal"`. The container is `accessibilityRole="list"` with a count label
  ("4 meals today"). expo-image's `accessible` defaults to `false`, so the wrapper carries
  the label, not the `<Image>`.
- **The signed-URL hook is hosted in `DashboardScreen`, not `DailySection`.** `DailySection`
  unmounts on every Daily↔Weekly↔Monthly switch (`dashboard-screen.tsx:68-74`) and
  focus-refetches (`daily-section.tsx:25-28`), so a hook living under it re-mints on every
  toggle.
- **On web the strip cannot bleed past `MaxContentWidth`**, so it needs an explicit
  scrollability affordance rather than relying on a partial-next-cell peek.

### Behaviour added

The filmstrip is not purely presentational, so it is stated here rather than hidden under
"pure presentation":

- **Tapping a photo cell** opens the existing `PhotoLightbox` modal. It passes **only
  `meal.id`** — a signed URL or `image_path` never enters route params, deep links or
  persisted navigation state (`photo-lightbox.tsx:1-7` establishes this boundary, and the
  lightbox is deliberately a modal, not a route).
- **Tapping the "+" cell** switches to the Capture **tab** via tab navigation, not
  `router.push`, which would stack a route on top of the current tab instead.
- `daily-section.tsx:37-41`'s "No meals logged today — snap one from Capture" empty state is
  **retired**; the "+" cell replaces it.

### Per-screen work

**Wave 1 — tokens + primitives.** Lifts most screens at once, with **two stated
exceptions**: `history-screen.tsx` never renders `<Screen>` (it hand-rolls the same job at
`:37,78,401,414,557`) and `meal-review.tsx` renders a bare `View`, so neither inherits
anything from this wave. Files: `theme.ts`, `global.css`, `themed-text.tsx`,
`themed-view.tsx`, `card.tsx`, `button.tsx`, `input.tsx`, `screen.tsx`,
`date-field.tsx`(+`.web`), `time-field.tsx`(+`.web`), `app-tabs.tsx`(+`.web`),
`_layout.tsx`. Also **deletes** `hint-row.tsx` and `components/ui/collapsible.tsx` (zero
importers — restyling unreachable starter files is pure cost).

Wave 1 also decides the **full-bleed escape hatch**, because Wave 2 cannot be written
without it: `Screen` applies horizontal padding and a `contentClamp` (`:49-59`), so a
photo cannot reach the edge through it. Either `Screen` gains a `bleed` affordance or the
capture screen opts out with `padded={false}` and per-section padding. Negative margins are
**not** an option — they break in landscape where `insets.left/right` are non-zero.

**Wave 2 — the photo-led screens.** Two prerequisites land first:

1. **Image transforms.** `pick-photo.ts:39-41` sets `quality: 0.7` with **no resize**, and
   the only ceiling is the bucket's 10MB, so today the full original is fetched to fill a
   56px box. Before any photo surface grows, the minted thumbnail/filmstrip URLs request a
   Supabase image transform (~320px for cells, ~800px for the review hero); the original
   stays reserved for `photo-lightbox`.
2. **Signed-URL re-mint.** `use-signed-thumbnails.tsx:151-153` permanently negative-caches
   any path whose image errors, and `onError` cannot tell *expired* from *gone*. With a 1h
   TTL and a Home screen that stays mounted, this turns into a screen of empty wells. Fix:
   re-mint once on error, negative-cache only on a second failure against a fresh URL. On
   web this is not optional — `cacheKey` buys nothing there (expo-image v56 uses the
   browser HTTP cache).

Then: *Dashboard* (the layout above; `daily-summary`, `daily-section`, `metric-ring`,
`calorie-bar-chart`, `segmented-control`, `section-status`, `weekly-section`,
`monthly-section`); *History* (photo-led rows — but see below, this is a **structural**
change); *Capture / meal review / edit meal*.

**History rows need restructuring, not resizing.** At 375pt with a 112px photo, ~60pt is
left for the dish name — about four characters — and at AX5 the Edit/Delete band alone
exceeds the row width. The row already truncates today (`:464`). So Edit/Delete move out of
the horizontal band (overflow menu or swipe actions), or name and figures stack beneath the
photo below a width breakpoint.

**The review photo is capped, not full-bleed-at-any-height.** A 375pt-wide 1:1 photo plus
`Screen` padding and the "Review & save" heading pushes the allergen warning and the 0044
caption below the first viewport on an iPhone SE — a safety warning reachable only by
scrolling past an appetising photo of the food. The photo's height is capped so the
allergen block is always above the fold at the smallest supported viewport.

**The Edit flow cannot be photo-led** and this asymmetry is designed, not ignored:
`use-meal-detail.tsx:19-20` documents "Never selects `image_path`", and
`edit-meal-screen.tsx:126` passes `null`. The Edit screen gets a typographic header
occupying the photo's slot, so the disclaimer lands in the same relative position in both
hosts. Widening that allowlist is explicitly **out of scope**.

**Wave 3 — the form screens:** onboarding wizard + `health-question`, settings, sign-in,
sign-up, forgot-password, privacy policy, `reminders-section`, `select-group`, `web-badge`.
Mostly inherit from Wave 1; each gets a layout pass for rhythm, and the privacy screen gets
real reading measure (<80 characters). Wave 3 also deletes the old `Spacing` keys and adds
the eslint guard.

## Files to change

- `src/constants/theme.ts` — the token set above. **Delete the verbatim starter header at
  `:1-4`** (the thing the Problem section cites). `:44`'s `_themeColorCheck` is keyed to the
  literal `'primary'` and must be re-pointed to `'accent'`.
- `src/global.css` — `--font-display` stays; listed so the web type stack is a decision.
- `src/components/themed-text.tsx` — new disjoint role names, tabular figures,
  central `maxFontSizeMultiplier` for `display`/`headline`.
- `src/components/themed-view.tsx` — unchanged API; `type` stays `ThemeColor`, only the
  default moves. Surface roles **are** color tokens, not a parallel concept.
- `src/shared/ui/card.tsx` — gains `surface?: ThemeColor` and `radius?: keyof typeof Radius`
  (today it hardcodes `Radius.lg` + `Spacing.three`).
- `src/shared/ui/button.tsx` — restyle; **keep** the `textAlign: 'center'` fix (73f3c96);
  all 5 variants keep their tokens (`accent`/`success`/`dangerStrong`/`onAccent`).
- `src/shared/ui/input.tsx`, `date-field*.tsx`, `time-field*.tsx` — control radius,
  border, focus state.
- `src/shared/ui/screen.tsx` — ground surface; the full-bleed escape hatch.
- `src/app/_layout.tsx` — **the React Navigation theme is derived from `Colors` at `:23-25`.**
  Miss it and the nav chrome keeps the old palette.
- `src/components/app-tabs.tsx`(+`.web`) — tokens. The web variant renders the brand string
  **"Expo Starter"** and a `docs.expo.dev` link (`:70-79`); both go. It also uses `Spacing`
  as a *radius* — fix the category error rather than renaming it in place.
- `src/components/hint-row.tsx`, `src/components/ui/collapsible.tsx` — **deleted** (zero importers).
- `src/components/web-badge.tsx`, `src/features/auth/components/select-group.tsx`,
  `src/features/notifications/components/reminders-section.tsx` — token/type updates.
- `src/features/capture/lib/use-signed-photo-urls.tsx` — **moved** here from
  `features/history/lib/use-signed-thumbnails.tsx`, next to the `MEAL_PHOTOS_BUCKET` it
  already imports, and generalised from `MealCard[]` to
  `readonly { image_path: string | null }[]`. Gains the re-mint fix.
- `src/features/capture/lib/pick-photo.ts` *(or the URL minter)* — image transform so a
  320px cell stops fetching a multi-megabyte original.
- `src/features/dashboard/lib/use-owned-meal-rows.tsx` — a **new, narrow daily-window**
  `Pick<>` carrying `id, image_path`. The existing `SELECT_COLUMNS` allowlist is NOT widened
  — it is shared by the weekly and monthly fetches, which must not start pulling photo paths
  for 30 days of rows.
- `src/features/dashboard/screens/*.tsx` (9 files) — Wave 2 layout.
- `src/features/history/screens/history-screen.tsx` — restructured photo-led rows.
- `src/features/history/screens/photo-lightbox.tsx` — **radius/spacing only.** Its chrome is
  deliberately theme-independent (`:27-28`: fixed dark scrim + light ✕); tokenising it would
  make the ✕ dark-on-dark over a 0.9-alpha black scrim.
- `src/features/capture/screens/capture-screen.tsx`, `meal-review.tsx`,
  `meal-editor-form.tsx` — capped review photo; allergen block structure unchanged. Define
  the post-save state (`meal-review.tsx:132-144` collapses to three lines while the hero
  photo stays).
- `src/features/history/screens/edit-meal-screen.tsx` — typographic header in the photo's
  slot (see Wave 2).
- `src/features/auth/screens/*.tsx` (5 files), `components/health-question.tsx` — Wave 3.
- `src/features/legal/privacy-policy-screen.tsx` — reading measure.
- `src/constants/legal.ts` — **not changed**; copy is settled (0044).

## Data model / schema impact

**No migration, no RLS change, no storage policy change, no Edge Function change.** The
filmstrip reads the same `^<user_id>/[^/]+$` paths through the same private bucket, so
plan 0042's CHECK constraint and the `meal_photos_select` policy are untouched and
`scripts/check-rls.ts` does not need re-running.

**But this plan is not free, and the first draft said it was.** The honest cost:

- **A new query.** The Dashboard's `SELECT_COLUMNS` is `'eaten_at, total_calories,
  total_protein, total_carbs, total_fat'` — no `id`, no `image_path` — and it is a
  deliberate privacy allowlist ("over-fetch = compile error",
  `use-owned-meal-rows.tsx:13-15`). The filmstrip gets its **own narrow daily-window**
  `Pick<>` carrying `id, image_path`, keeping `.eq('user_id', userId)`. The shared
  weekly/monthly allowlist is left alone.
- **A second signed-URL mint.** `useSignedThumbnails` keeps its URL map in per-instance
  `useState` (`:64`), so Dashboard and History cannot share one. That is one extra batched
  `createSignedUrls` per Dashboard visit (capped at 6 paths by the filmstrip cap), minting
  fresh 1h bearer tokens.
- **Storage egress moves to app-open.** Photos are stored as uploaded originals (`quality:
  0.7`, no resize, 10MB ceiling) and there are no derived thumbnails, so a 3–5 meal day is
  roughly 5–15MB today — and after this plan it transfers on every cold open of the *home*
  tab rather than on a History visit. **This is why the image transform is a Wave 2
  prerequisite, not a nice-to-have:** a 320px transform cuts a ~2MB original to tens of KB.
- **Exposure window.** Bearer tokens now sit in memory for a whole foreground session on the
  default screen instead of for the length of a History visit. Memory-only, never persisted,
  never logged — modest, but stated rather than discovered.

**Logging discipline.** No signed URL, `image_path`, or meal row value is ever logged,
including during Wave 2 development. The existing comments
(`use-signed-thumbnails.tsx:30-34,120`, `photo-lightbox.tsx:18`) are the standard.

## Edge cases & failure modes

- **Meal with no photo.** Degrades to a typographic cell at the same footprint with a
  `mediaEdge` hairline — never a collapsed row, and never an invisible rectangle.
- **Photo still loading / signed URL failed / expired.** Reserved footprint and `sunken`
  placeholder stay, row height never jumps, **and the path is re-minted once** rather than
  being negative-cached forever on the first error (see Wave 2 prerequisite 2).
- **A successfully loaded photo of unusual proportions.** A 9:16 portrait or a panorama must
  render in the same box as a 4:3 — every photo surface declares a fixed aspect ratio with
  `contentFit: 'cover'`. The lightbox stays the only place the true ratio is shown. Recycled
  rows get `recyclingKey` so a reused cell can't flash the previous meal's photo (far more
  noticeable at 112px than at 56px).
- **A mostly-dark photo.** Dim restaurant shots on `ground #141311` lose their own bounds;
  the `mediaEdge` hairline applies to loaded photos, not just placeholders.
- **Empty day / empty history / no goals set.** Three distinct empty states. The empty day
  is now the "+" cell (the old `daily-section` line is retired); the no-goals copy stays.
- **A 20-meal day.** Capped at 6 cells + "N more", lazily rendered — not 20 signed URLs and
  20 decodes on the most-visited screen.
- **Dynamic Type at AX5.** Named casualties, not an abstract worry: `history-screen`
  `rowTop`/`rowActions` (Edit/Delete band exceeds the row width), `segmented-control`
  (3×`flex:1`), `meal-editor-form` `nutrientGrid` (`flexBasis:'45%'`), `calorie-bar-chart`
  (7 columns in a fixed `CHART_HEIGHT:200`), `metric-ring` (`RING_SIZE=76` with centred
  text), `daily-summary` `metricTop`. The `display` figure is capped by
  `maxFontSizeMultiplier`; note `adjustsFontSizeToFit` — the repo's only other shrink
  mechanism — is **ignored by react-native-web**, so the web AX5 check uses browser zoom.
- **iPhone SE width (375pt).** Same component list. Plus the hard constraint: the allergen
  block stays above the fold on the review screen.
- **Dark mode.** Every pair re-measured; photos must not look washed on `#141311`.
- **Web.** `MaxContentWidth` clamping still applies, so the filmstrip cannot bleed and needs
  an explicit scrollability affordance. `BottomTabInset` is **0 on web** while the web tab
  list is an absolutely-positioned overlay — taller photo-led last rows will sit under it.
  Both `.web.tsx` variants kept in step with their native twins.
- **Allergen alert.** Must remain the loudest element on the review screen — measured, not
  assumed, and on **every** surface it can land on. Note it fails AA today at 4.02:1 in the
  Capture flow; this plan fixes that.
- **Long meal names, 3-digit macros, over-goal states.** Must fit the restructured rows.
  Today's row truncates at `numberOfLines={1}`; if truncation stays, that is a stated
  decision rather than an unmet goal.
- **Meal photos on the home screen.** Compliance is unchanged (the App Privacy "Health &
  Fitness" label turns on collection, which already happens; App Review 1.4.1 is about
  physical-harm claims, not placement). The real consideration is product-level: a diet app
  that opens onto the user's own food photographs is more exposed to over-the-shoulder
  viewing and is a heavier default for users with a disordered-eating history. Tracked as a
  deferred follow-up — an optional "hide meal photos on Home" setting — not a blocker here.

## Test / verify plan

The repo has no test framework, so this is typecheck + lint + a disciplined device pass.

1. `npx tsc --noEmit` → 0, `npx expo lint` → clean, after **each wave** (not just at the end).
2. **Contrast measurement**, recorded in the execution log, against WCAG AA (4.5:1 body,
   3:1 for ≥24px). Three things the first draft's step 2 could not catch:
   - **Text-on-surface** for every pair, in both themes, on `ground`, `raised` **and**
     `sunken` — a token can pass on one surface and fail on another.
   - **Adjacent-surface** pairs, floor **1.3:1**. Text contrast alone cannot detect that the
     proposed surfaces sit at 1.10–1.12:1 and visually collapse into one.
   - **Size and weight** for safety copy, not just its ratio — a weight drop is invisible to
     a contrast check.

   Corrected 0044 baselines (the old 5.94/10.1 figures were the Edit-flow measurement only):
   **Capture flow** (inside `Card`) 5.22:1 light / 7.64:1 dark; **Edit flow** (on `Screen`)
   5.94:1 light / 10.08:1 dark. The disclaimer must hold ≥4.5:1 on every surface it can
   appear on, at ≥14px/≥600 weight.
3. **Device pass per wave** on the iPhone, both themes: Dashboard (daily/weekly/monthly),
   History (with and without photos, search + date filter), Capture → analyze → review →
   save, History edit, Onboarding, Settings, Auth screens, Privacy.
4. **Allergen check:** a meal that triggers the warning — the red dominates, the 0044
   caption reads as a sibling under VoiceOver, **and both are visible without scrolling on
   an iPhone SE at default and AX5 text sizes.**
5. **Dynamic Type AX5**, **iPhone SE-class width**, **VoiceOver order** on Dashboard,
   History and the meal review. Explicit pass/fail: with 20 meals logged, the macro rows are
   reachable from the calorie figure within a stated number of swipes.
6. **Web** sanity pass at 8081, including **leave the tab open past the 1h TTL, then scroll
   History and reload Home** — the single most likely way a fully-broken photo-led web
   experience would otherwise ship unnoticed. Also confirm digits are *actually* monospaced,
   not merely that `fontVariant` was accepted.

## Rollout

1. Wave 1 (tokens + primitives) → tsc/lint → device smoke → **commit**.
2. Wave 2 (photo-led screens) → tsc/lint → device pass → **commit**.
3. Wave 3 (form screens) → tsc/lint → device pass → **commit**.
4. Full pass: contrast table, AX5, SE width, VoiceOver, dark mode, web.
5. JOURNAL entry + HANDOFF update + plan Status → Done → push.

Committing per wave keeps each step revertible; a redesign that lands as one commit is
one that can only be rolled back wholesale.

## Open questions

Each question is annotated with the wave it must be answered before, so execution doesn't
stall on the wrong one.

1. **Accent green — blocks Wave 1.** `#3D5A40` is the proposal; `Button variant="primary"`
   needs it immediately. Worth seeing against two or three real meal photos before it is
   locked, since its whole job is to not fight them.
2. **History: list or grid? — blocks Wave 2 only.** Restructured photo-led rows are
   proposed. A two-column grid would push the photograph further and would actually *solve*
   the row-width arithmetic problem, but loses per-meal numbers at a glance and changes the
   search/filter result layout.
3. ~~**Do the metric rings survive?**~~ **Closed by review.** The proposal was already the
   status quo: `daily-summary.tsx:55-77` uses bars, not rings, and `metric-ring.tsx:40-55`
   carries the shared loading/error/goalsMissing/empty gates for both the weekly and monthly
   sections. Resolution: no change beyond tokens; the file survives because it carries the
   gates, not because it is decorative.
4. ~~**`Spacing` rename blast radius.**~~ **Closed by review.** A hard rename makes Wave 1
   touch all 36 importing files, which collapses the three-revertible-commits rationale that
   is the whole reason for having waves. Resolution: additive rename with `@deprecated` old
   keys, per-wave migration, deletion plus an eslint guard in Wave 3.
5. **Does the image transform belong to this plan or its own? — blocks Wave 2.** Resizing on
   the minted URL is a few lines; resizing on upload touches `pick-photo.ts` and only helps
   new photos. The plan assumes the former. If the latter is wanted, it is a separate plan
   and Wave 2 waits for it.

**One token rule for the whole plan:** no token is defined that Waves 1–3 do not consume.
Anything left unconsumed is deleted before the final commit.

---

## Review

Four parallel reviewers (correctness, architecture, edge cases, data/privacy), consolidated
and deduped. **Verdict: NEEDS CHANGES — 10 blockers.** The design direction survived review;
what did not survive is the plan's factual grounding. Three load-bearing claims were simply
false against the code, and the proposed palette fails the plan's own safety constraint.

Contrast figures below were recomputed during consolidation because two reviewers disagreed.
Both were half right, and the thing neither caught matters more: **`MealEditorForm` renders on
two different backgrounds depending on its host.** In Capture it is inside the preview `Card`
(`capture-screen.tsx:300` → `backgroundElement`); in Edit it is on a bare `Screen`
(`edit-meal-screen.tsx:163`). So every "the 0044 baseline is X" statement in the plan body was
only ever true for the Edit flow.

| pair | Capture (in `Card`) | Edit (on `Screen`) |
|---|---|---|
| `danger #D14343` (allergen warning, 14px) | **4.02:1 — fails AA today** | 4.57:1 |
| `textSecondary #60646C` (0044 disclaimer) | 5.22:1 | 5.94:1 |
| dark `#B0B4BA` (disclaimer) | 7.64:1 | 10.08:1 |

### BLOCKER

- **B1 — "No new network call / no new data fetched" is false.** *(all four reviewers)* The
  Dashboard's `SELECT_COLUMNS` is `'eaten_at, total_calories, total_protein, total_carbs,
  total_fat'` (`use-owned-meal-rows.tsx:35`) — no `image_path`, no `id`. It is a deliberate
  privacy allowlist ("over-fetch = compile error", `:13-15`). And `useSignedThumbnails` keeps its
  URL map in per-instance `useState` (`use-signed-thumbnails.tsx:64`) typed on history's
  `MealCard` (`:57`), so a Dashboard mount shares nothing with History and mints a **second**
  batch. `cacheKey` makes image *bytes* survive URL rotation; it does not share the URL map.
  Worse, `useOwnedMealRows` is shared by daily/weekly/monthly, so widening it widens a ~30-day
  fetch. → **Resolution:** replace "Data model / schema impact: None" with a truthful section —
  a new narrow daily-window query carrying `id, image_path`; one extra batched `createSignedUrls`
  per Dashboard visit; the hook moved to `features/capture/lib/` (next to `MEAL_PHOTOS_BUCKET`,
  which it already imports) and generalised to `readonly { image_path: string | null }[]`. Add
  `use-signed-thumbnails.tsx` to Files to change — it is absent entirely.
- **B2 — `fontWeight: 650` / `450` do not typecheck.** *(2 reviewers)* RN's `fontWeight` is a
  closed union (`StyleSheetTypes.d.ts:598-628`); 450/650 are not members, so the plan's own
  `tsc → 0` gate fails on the first file. → **Resolution:** `display 700, headline 600, title 600,
  body 400, label 600, caption 400`. Get the 600/700 distinction from size and color, not from an
  illegal numeral.
- **B3 — The color table drops six load-bearing tokens.** *(3 reviewers)* `danger`,
  `dangerStrong`, `success`, `primaryText`, `border`, `backgroundSelected` are consumed by
  `button.tsx:46-77` (5 variants), `input.tsx:51,63`, `segmented-control.tsx:48`, plus 19
  `themeColor="danger"` sites. `media` is listed as a surface role with no token value. →
  **Resolution:** a complete old→new mapping for all 11 keys plus `onAccent`, `danger`,
  `dangerStrong`, `success`, `selected`; and `media` is a *layout* role (zero padding,
  `Radius.photo`, `overflow:'hidden'`), not a color — say so or drop it.
- **B4 — The warm ground pushes the allergen red further below AA.** *(3 reviewers)* The plan
  claims the red "keeps its present strength… more dominant, not less". Measured, holding
  `#D14343`: on `ground #FBFAF8` = 4.38:1, on `sunken #F0EDE8` = 3.91:1 — both fail; and it
  already fails at 4.02:1 in today's Capture flow. A warmer, darker ground *lowers* the ratio.
  → **Resolution:** darken `danger` (e.g. `#B3261E` ≈ 6.3/6.5/5.6 on ground/raised/sunken), add
  `danger on every surface it can land on` to the mandatory contrast table with a 4.5:1 floor, and
  record that 4.02 is a **pre-existing failure this plan fixes**, not one it preserves.
- **B5 — The `title` role silently shrinks 48pt → 20pt.** *(2 reviewers)* Every other removed
  role fails closed at compile time, but `title` exists in both scales with different values, so
  its 6 call sites typecheck clean and render at 42% — including `daily-summary.tsx:62,71`, the
  exact figure the redesign is meant to promote. → **Resolution:** the new role names must be
  **disjoint** from the old ones. Add the explicit map: `title→display`, `subtitle→headline`,
  `default→body`, `small→caption`, `smallBold→label`.
- **B6 — `link`, `linkPrimary`, `code` are deleted with no successor.** *(2 reviewers)* 12 call
  sites; `linkPrimary` is the only role carrying a runtime theme color (`themed-text.tsx:19`), and
  principle 3 reserves the accent for "logged / on track", leaving links undefined. →
  **Resolution:** add a `link` role and carve out links as the second sanctioned use of `accent`;
  state what the one `code` site becomes.
- **B7 — One transient photo error kills the photo for the whole session.** *(2 reviewers)*
  `TTL_SECONDS = 3600` with no expiry bookkeeping by design (`use-signed-thumbnails.tsx:9-19,45`);
  any `onError` — including a 403 from an *expired* URL — adds the path to `deadRef` permanently
  (`:151-153`), and `onError` cannot distinguish gone from expired. At 56px that is a grey tile;
  on a photo-led Home that stays mounted past an hour it is a screen of empty wells. On web
  `cacheKey` buys nothing at all (expo-image v56: web uses the browser HTTP cache). →
  **Resolution:** re-mint once on error, negative-cache only after a second failure on a freshly
  minted URL. A Wave 2 prerequisite, and web is where it is not optional.
- **B8 — A full-bleed review photo pushes the allergen alert below the fold.** *(edge)* Sibling
  order is preserved but *visibility* is not, and visibility is the entire point of 0044. On an
  iPhone SE, `Screen` padding + "Review & save" + a 375pt-wide 1:1 photo puts the red warning and
  the unconditional caption below the first viewport — reachable only by scrolling past an
  appetising photo of the thing you are about to eat. → **Resolution:** cap the review photo's
  height so the allergen block is always above the fold at the smallest supported viewport, or
  place the photo *below* the alert. Add it to Verify as a pass/fail at default and AX5 sizes.
- **B9 — The plan's own tokens regress the 0044 disclaimer on three axes.** *(2 reviewers)* The
  recorded 5.94/10.1 baseline was the Edit-flow measurement (see table above). Against the
  proposed tokens, dark goes 7.64 → **6.03** (`inkSoft #A09A91` on `raised #1F1D1A`), and the plan
  reassigns the disclaimer from `smallBold` (14px/700) to `caption` (13px/400) — smaller *and*
  lighter. → **Resolution:** correct the baseline to 5.22/7.64 (Capture) and 5.94/10.08 (Edit);
  pin safety copy to a role at ≥14px/≥600 — never `caption`; if `inkSoft` cannot clear the
  corrected dark baseline, safety copy uses `ink`. Verify records **size and weight** alongside
  contrast, since contrast alone cannot catch a weight drop.
- **B10 — Photos are never resized, and this plan moves that cost to app-open.** *(2 reviewers)*
  `pick-photo.ts:39-41` sets `quality: 0.7` with **no** resize; the only ceiling is the bucket's
  10MB. The full original is rendered into today's 56px box. A 3–5 meal day is ~5–15MB of Storage
  egress, and after this plan it transfers on every cold open of the **home** tab instead of on a
  History visit. No derived thumbnails exist. → **Resolution:** add a Supabase image transform on
  the minted filmstrip/thumbnail URLs (or resize on upload) as a **Wave 2 prerequisite**, keep the
  original only for `photo-lightbox`, cap the filmstrip at N cells, render it with a lazy
  `FlatList horizontal` rather than a `ScrollView` that mounts all N, and write the per-open
  egress estimate into the plan so the cost is a decision rather than a surprise.

### SHOULD-FIX

- **"Surface roles" is a fourth concept redundant with what exists.** `ThemedView.type` is already
  `ThemeColor` and `Card` already passes `type="backgroundElement"`. → Surface roles **are** color
  tokens; `Card` gains `surface?: ThemeColor` and `radius?: keyof typeof Radius` (it currently
  hardcodes `Radius.lg` + `Spacing.three`). Fits the 0037-0039 "no new primitive" habit.
- **The `Spacing` rename cannot be confined to Wave 1.** 36 files import it, so a hard rename makes
  Wave 1 *be* the whole redesign and destroys the three-revertible-commits rationale. → Additive
  rename: add the new keys in Wave 1 with the old ones `@deprecated`; each wave migrates the files
  it already touches; the final wave deletes the old keys and adds an eslint guard.
- **Dashboard → `@/features/history/lib` inverts the codebase's own stated convention.** The
  existing cross-feature edge is history → capture. → Move the hook to
  `features/capture/lib/use-signed-photo-urls.tsx`, the feature that owns meal photos.
- **"Wave 1 lifts all 11 screens" is false for the two biggest ones.** `history-screen.tsx` never
  renders `<Screen>` — it hand-rolls the same job at `:37,78,401,414,557`; `meal-review.tsx`
  renders a bare `View`. → State the exceptions, or add the reuse step (History's FlatList needs
  `Screen` to support a scroll-component override).
- **"Full-bleed" is not expressible through `Screen` as built** (`:49-59` applies horizontal
  padding and a `contentClamp`). → Decide the escape hatch in Wave 1; negative margins break in
  landscape where `insets.left/right` are non-zero.
- **Hierarchy-by-surface rests on a 1.10–1.12:1 luminance difference while borders are forbidden.**
  On an OLED phone in daylight the dark-mode card edge is imperceptible and the four roles collapse
  to one. → Set a ≥1.3:1 adjacent-surface floor, or exempt a hairline from principle 2. Add
  *adjacent-surface* pairs to the contrast table; step 2 currently measures only text-on-surface.
- **The `sunken` placeholder is an invisible rectangle at 96–112px.** What makes today's 56px work
  is `borderWidth: StyleSheet.hairlineWidth` (`history-screen.tsx:527,597-599`) — the very thing
  principle 2 forbids. Dark photos lose their bounds for the same reason. → Media surfaces are
  exempt; define a `mediaEdge` token measured ≥1.3:1 against `ground`, applied to the placeholder
  **and** the loaded photo.
- **The photo-led History row has no room for its text.** At 375pt with a 112px photo, ~60pt is
  left for the dish name (≈4 characters); at AX5 the Edit/Delete band alone exceeds the row. The
  row already truncates today (`:464`), contradicting the plan's no-truncation goal. → The row
  needs a *structural* change (overflow menu / swipe actions / stacked layout), not resizing. Name
  the concrete AX5+SE casualties the plan leaves abstract: `history-screen` `rowTop`/`rowActions`,
  `segmented-control` (3×`flex:1`), `meal-editor-form` `nutrientGrid` (`flexBasis:'45%'`),
  `calorie-bar-chart` (7 columns in `CHART_HEIGHT:200`), `metric-ring` (`RING_SIZE=76`),
  `daily-summary` `metricTop`.
- **The Edit Meal screen cannot be photo-led.** `use-meal-detail.tsx:19-20` documents "Never
  selects `image_path`"; `edit-meal-screen.tsx:126` passes `null`. → Either design the asymmetry
  (a typographic header occupying the photo's slot, so the disclaimer's position is stable across
  both hosts) or scope a deliberate allowlist widening with the privacy rationale written down.
  "Matches the capture form" is not an instruction that can be followed.
- **Filmstrip VoiceOver cost is unaddressed.** On a 20-meal day the swipe path puts 20 stops
  between the calorie figure and the macros, and today's thumbnails are all labelled "View photo".
  expo-image's `accessible` defaults to `false`, so the wrapper must carry the label. → Cells get
  meal-identifying labels; the container gets `accessibilityRole="list"` + a count label; Verify
  gains "with 20 meals logged, the macro rows are reachable within N swipes".
- **The filmstrip adds navigation behaviour, which Non-goals forbids.** A cell must go somewhere
  and the "+" cell must reach Capture — which is a *tab*, so `router.push` stacks a route instead
  of switching tabs. → Name each destination and the API; move this out of Non-goals into a short
  "behaviour added" subsection. Note `daily-section.tsx:37-41`'s existing empty state becomes
  redundant with a "+" cell.
- **A tappable filmstrip cell is where a signed URL leaks into navigation state.**
  `photo-lightbox.tsx:1-7` establishes the boundary explicitly. → One-line constraint: a cell tap
  passes only `meal.id`; signed URLs and `image_path` never enter route params or persisted state.
- **`adjustsFontSizeToFit` is the repo's only shrink mechanism and react-native-web ignores it.**
  There is no `maxFontSizeMultiplier` anywhere; `display` 44pt at AX5 is ~136pt. → Set
  `maxFontSizeMultiplier` centrally in `themed-text.tsx` for `display`/`headline` (a cap — never
  `allowFontScaling={false}` on a number the user needs).
- **Intrinsic aspect ratio reintroduces the jump `THUMB_SIZE` exists to prevent.** A successfully
  loaded 9:16 portrait or panorama resizes the container after first paint, corrupting FlatList
  scroll offset. → Every photo surface declares a **fixed** aspect ratio with `contentFit:'cover'`;
  the lightbox stays the only place the true ratio is shown. Add `recyclingKey` for recycled rows.
- **Nothing forbids text over a photograph, and Verify cannot measure it.** → Hard rule in
  Principles: no text, and in particular no safety copy, is ever rendered over a photo.
- **Daily↔Weekly↔Monthly toggling re-mints.** `DailySection` unmounts on switch
  (`dashboard-screen.tsx:68-74`) and focus-refetches (`daily-section.tsx:25-28`). → Host the
  signed-URL hook in `DashboardScreen`, which stays mounted.
- **Five files using the renamed tokens are missing from Files to change:**
  `components/ui/collapsible.tsx`, `features/notifications/components/reminders-section.tsx`,
  `components/web-badge.tsx`, `features/auth/components/select-group.tsx`, and **`src/app/_layout.tsx`**,
  whose React Navigation theme is derived from `Colors` at `:23-25` — miss it and the nav chrome
  will not match the redesign. Also missing: `src/global.css`.
- **`global.css` already contradicts the "system font" non-goal.** `theme.ts:6` imports it;
  `theme.ts:66` maps `Fonts.sans` to `var(--font-display)` = `Spline Sans, Inter, …`
  (`global.css:2-4`). So web has never used the system font, and the tabular-figure promise depends
  on whichever face resolves. → Reword the non-goal to "no *new* typeface; native uses the system
  font, web keeps the existing `--font-display` stack", and verify digits are actually monospaced
  on web rather than that the style was accepted.
- **Dead starter code is scheduled for a restyle instead of deletion.** `hint-row.tsx` and
  `components/ui/collapsible.tsx` have zero importers; `app-tabs.web.tsx:70-79` still renders the
  brand string **"Expo Starter"** and a `docs.expo.dev` link. For a plan titled "from Expo starter
  to a designed app", that belongs in Files to change. → Wave 1 deletes the two dead files and
  makes an explicit decision on the web chrome and `WebBadge`.
- **Logging discipline is not mentioned anywhere in the plan.** Wave 2 debugging photo layout is
  exactly where a `console.log(uri)` appears. → Add a constraint line: no signed URL, `image_path`
  or meal row value is ever logged, including during development.
- **Signed-URL exposure window widens** — bearer tokens now sit in memory for a whole foreground
  session on the default screen rather than the length of a History visit. Memory-only and never
  persisted, so the risk is modest, but the plan should say so in one line.
- **Health data on the home screen is a product consideration worth naming.** Compliance changes
  little (the App Privacy "Health & Fitness" label turns on collection, which already happens; 1.4.1
  is about physical-harm claims, not placement). But a diet app that opens onto the user's own food
  photographs is more exposed to over-the-shoulder viewing and is a heavier default for users with
  disordered-eating history. → One line in Edge cases, plus "optional 'hide meal photos on Home'"
  tracked as a deferred follow-up. Not a blocker.

### NIT

- `Radius.sheet 24` has no consumer (the app has no sheet); `control 10` breaks the 4pt grid
  declared one line earlier; `Radius.sm 8` has no successor for `calorie-bar-chart.tsx:125,129`.
  → Drop `sheet`, make `control` 12, map the bar-chart bars to `pill`.
- `Spacing.half (2)` has 3 live call sites and `six (64)` has 4; the plan calls the 2 "noise" but it
  is the intra-row gap in the rows being redesigned (`history-screen.tsx:601-602`). Name them.
- `theme.ts:1-4` is the verbatim starter header the plan's own Problem section cites — delete it.
  `theme.ts:44` `_themeColorCheck` is keyed to the literal `'primary'` and breaks on rename.
- `app-tabs.web.tsx` uses `Spacing` as a *radius*; a mechanical rename preserves the category error.
- **Open question 3 is already answered by the status quo** — `daily-summary.tsx:55-77` uses bars,
  not rings, and `metric-ring.tsx:40-55` carries the shared loading/error/empty gates for weekly and
  monthly. → Close it: "no change beyond tokens; the file survives because it carries the gates."
- **Annotate each open question with the wave it blocks.** `accent` (Q1) is needed by
  `Button variant="primary"` in Wave 1; list-vs-grid (Q2) can wait for Wave 2.
- **Define no token without a consumer**; delete anything unconsumed before the final commit.
- `photo-lightbox.tsx` is deliberately theme-independent (`:27-28`, fixed dark scrim + light ✕).
  → Mark it unchanged except radius/spacing, the way `legal.ts` is marked not changed.
- **The Dynamic Type `lineHeight` worry is unfounded** — iOS scales `lineHeight` by the same
  multiplier as `fontSize` (`RCTTextAttributes.mm:141`), and the current code already hardcodes it.
  But `display 44/46` is a 1.045 ratio, tight enough to clip descenders → use 44/50.
- `fontVariant: ['tabular-nums']` is legal on iOS and web but **ignored on Android**; and
  `themed-text.tsx` sets no `fontFamily` except for `code`, so `Fonts.sans` is currently dead code.
- `BottomTabInset` is **0 on web** while the web tab list is an absolutely-positioned overlay, so
  taller photo-led last rows will sit under it.
- **After save, the review collapses to three lines but the hero photo stays**
  (`meal-review.tsx:132-144` vs the photo in `capture-screen.tsx:302-307`). Define the saved state.

## Execution log

### Wave 1 — tokens + primitives (commit `a71cd36`, tsc 0 / lint clean)

**Deliberate deviation: type roles ship as aliases, not disjoint names.** The plan required
the new role names to be disjoint so every stale call site becomes a compile error. Doing
that literally would have forced Wave 1 to migrate ~150 call sites — exactly the failure
review identified for the `Spacing` rename, where Wave 1 swallows the whole redesign and
the three revertible commits stop existing. Instead the old names are **kept and repointed**
to the new values, with the new names added alongside. The blocker's actual requirement is
still met: no name is reused with a *different* meaning (`title` renders at `display`'s 44,
a deliberate 48→44, not the draft's silent 48→20). Aliases are removed in Wave 3. The same
shape is used for `Spacing` and `Colors`.

**`smallBold` is not aliased to `label`.** The 0044 safety copy renders at `smallBold`
(14/700) and the plan's floor is ≥14px/≥600, so it keeps its own 700 rather than silently
dropping to `label`'s 600.

**Card gained a hairline, as review predicted it would have to.** Measured during execution:
`raised` on `ground` is **1.04:1** light and **1.12:1** dark — far under the plan's own
1.3:1 floor, so the card edge would be invisible on an OLED phone. Principle 2's sanctioned
fallback is now in the primitive rather than bolted on per screen.

**Measured contrast (light / dark), all ≥4.5:1 AA:**

| pair | ground | raised | sunken |
|---|---|---|---|
| `danger #B3261E` | 6.26 | 6.54 | 5.60 |
| `inkSoft #5E5A54` | 6.57 | 6.85 | 5.87 |
| `onAccent` on `accent` | — | 7.68 (light) / 6.66 (dark) | — |
| dark `inkSoft #B5AFA6` | 6.65 | **7.72** | 5.33 |

The dark disclaimer figure (7.72 on `raised`) clears the corrected 7.64 baseline, so 0044's
constraint holds rather than regressing as the first draft's `#A09A91` would have (6.03).

Also done: deleted `hint-row.tsx` and `ui/collapsible.tsx` (zero importers); stripped the
"Expo Starter" wordmark and `docs.expo.dev` link from the web tab chrome and fixed its
`Spacing`-as-radius category error; re-derived the React Navigation theme from the new
roles; added `ScreenPadding` as the full-bleed escape hatch.

### Wave 2 — blocked on a false premise in the plan

**The image-transform prerequisite cannot be built the way the plan specifies.** Verified
against `@supabase/storage-js` (`dist/index.d.mts`):

- `createSignedUrl(path, expiresIn, { transform })` — singular, **supports** transform (:1202-1205)
- `createSignedUrls(paths, expiresIn, { download, cacheNonce })` — batched, **no transform** (:1261-1263)

So "add a transform to the minted thumbnail/filmstrip URLs" is not a few lines: batched
minting and resizing are mutually exclusive in this API. A transformed URL also points at a
different endpoint (`/render/image/sign/`), so the transform cannot be appended to an
already-minted object-sign URL either.

This is exactly the fork Open Question 5 anticipated, so Wave 2 pauses here for the
decision rather than guessing. See that question for the options and their costs.

**One fact that narrows the decision:** History today already downloads full originals to
fill 56px boxes, so photo-led History rows at ~112px cost **no additional bytes**. The new
cost is specific to the Dashboard filmstrip, which moves that existing download to
app-open on the home tab.

**Resolved (user chose resize-on-upload).** `pick-photo.ts` now caps the longest edge at
1600px via `expo-image-manipulator` before upload. Batched minting is kept, the bytes are
fixed once for every surface at no per-view cost, and the stated trade-off is that only
photos uploaded from now on benefit. `expo-image-manipulator` is a native module, so the
iOS app needs `pod install` + a rebuild.

### Wave 2 — photo-led screens (commits `7216db2`, `af0d8ae`, `3827fd5`)

**Prerequisite 2, the signed-URL re-mint**, landed as specified: first error drops the URL
and re-mints, only a second failure against a fresh URL negative-caches. The hook moved to
`features/capture/lib/use-signed-photo-urls.tsx` and was generalised off history's
`MealCard` to `readonly { image_path: string | null }[]`.

**The filmstrip's data cost is now stated honestly in the plan body.** A new narrow
`useTodayPhotos` query carries `id, image_path`; `useOwnedMealRows`'s shared allowlist was
NOT widened, because it also feeds the weekly and monthly fetches. Both hooks are hosted in
`DashboardScreen`, since `DailySection` unmounts on every section toggle.

**The review photo is capped at 30% of window height** rather than full-bleed (blocker B8).

**History rows were restructured, not resized:** Edit/Delete moved to their own row beneath
the content, because a photo + name + action band in one horizontal row leaves ~4 characters
for the dish name at 375pt, and at AX5 the actions alone exceed the row.

### Wave 3 — every screen migrated, old names retired (commit `903071b`)

26 files migrated; the deprecated `Spacing`/`Radius`/colour names deleted from `theme.ts`;
an eslint `no-restricted-properties` guard added and **verified to actually fire**.

**Safety copy got its own role, `labelStrong` (14/700).** A mechanical `smallBold → label`
sweep would have dropped the allergen warning and the 0044 disclaimer to 14/600 — still
above the plan's floor, but spending the entire margin silently. The reason is recorded in
the code so a future sweep can't undo it by accident.

**Deleting the old names (rather than keeping aliases) paid for itself immediately.**
`app-tabs.tsx` and `app-tabs.web.tsx` reach colours through `Colors[scheme].x` and string
literals, not `theme.x`, so the migration regex missed them — and `tsc` caught it. With
aliases still in place they would have compiled clean and silently kept the starter palette
in the tab bar.

### Final verification

**Contrast table — computed, not eyeballed.** Every text/surface pair, both themes:

| text | ground L | raised L | sunken L | ground D | raised D | sunken D |
|---|---|---|---|---|---|---|
| `ink` | 16.84 | 17.57 | 15.04 | 16.18 | 14.65 | 12.96 |
| `inkSoft` *(0044 copy)* | 6.57 | 6.85 | 5.86 | 8.53 | 7.72 | 6.83 |
| `danger` *(allergen)* | 6.27 | 6.54 | 5.60 | 7.64 | 6.92 | 6.12 |
| `accent` | 7.36 | 7.68 | 6.58 | 6.57 | 5.95 | 5.26 |

Solid fills: `onAccent` on `accent` 7.68 / 6.57; white on `dangerStrong` 6.54 / 5.62; white
on `success` 7.68 / 5.42. **No pair below 4.5:1.**

**The table caught a failure nothing else would have.** Dark `success` was drafted as
`#5C8F5E`, which measures **3.79:1** against the white text of the Save button — a clear AA
failure that looks completely fine to the eye, on a button that only appears in Settings.
Corrected to `#42754A` (5.42:1). This is the second shipped-or-nearly-shipped contrast bug
this plan found by measuring; the first was the allergen red at 4.02:1.

Adjacent-surface separation confirms the hairline was necessary, not decorative:
`raised` on `ground` is **1.04** light / **1.10** dark, far below the plan's 1.3 floor,
while `line` measures 1.40–1.53 and `mediaEdge` 1.47–1.75.

**Web:** bundles clean (8.3 MB, HTTP 200) after all three waves.

**STILL PENDING — device verification.** Everything above is static analysis and
measurement. Not yet done, and not claimed: the on-device pass over all 11 screens, dark
mode on a real OLED panel, Dynamic Type at AX5, an iPhone SE-class width, VoiceOver
ordering on the Dashboard/History/review, the allergen-above-the-fold check, and a
real camera capture through the new resize path.
