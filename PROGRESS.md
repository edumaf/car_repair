# Rust or Trust (working name: Used Car Check) — Progress log

> **For every new chat / Claude session:** read `CLAUDE.md` (the brief) and then this file before doing anything.
> Update this file at the end of every milestone or work session (what was done, what's next, open owner actions),
> in the same PR as the work.
>
> **Owner's opening prompt for a new chat** (copy-paste):
> ```
> Read CLAUDE.md and PROGRESS.md before doing anything.
>
> 1. Summarize in 5–8 short lines: what's done, what's in progress, and what I (the owner) still need to do.
> 2. Check GitHub: are there open PRs or unmerged branches? Is PROGRESS.md up to date with main?
> 3. If "NEXT CHAT: START HERE" below says a phone test is pending, walk me through it first,
>    one step at a time, and note what fails.
> 4. Tell me the next step, then wait for my OK before you start building.
>
> Rules for this chat:
> - I write in Romanian or English; you always reply in English, short and simple.
> - Give me instructions one step at a time and wait for "done".
> - Never ask me to paste secret keys in the chat.
> - Every change goes through a PR into main.
> - At the end of the session (or each milestone), update PROGRESS.md in the same PR.
> - Crystal Check (edumaf/crystal_app) has priority if Apple asks for fixes.
> ```

Last updated: **2026-12-24** (final sweep, 11 rounds: every screen polished, cars from 1992 to 2026; PR
edumaf/car_repair#8, stacked on #7, waiting for the owner's phone test T). 2026-12-21: interface pass
(dashboard car report, PR #7). 2026-12-20: phone test finished, PRs #2 → #6 merged. 2026-12-08: parts, every car pickable.

## ▶ NEXT CHAT: START HERE

**State (2026-12-24):**
- `main` has everything up to PR edumaf/car_repair#6 (Expo update, latest SDK 58 versions, expo-doctor 20/20).
- PR edumaf/car_repair#7 (branch `claude/happy-carson-cytxx9`): **interface pass** (see "Session 2026-12-21" below).
- PR edumaf/car_repair#8 (branch `claude/nice-davinci-o4z8bu`, **base `claude/happy-carson-cytxx9`**): **final sweep**
  (see "Session 2026-12-21, final sweep" below, incl. rounds 2 to 12, and the new parts for dealers, sellers and browsing). Quality gates: `tsc` clean · **1,405 Jest tests**, 35 Deno tests, the database test ·
  `expo lint` **0 errors, 0 warnings** · iOS bundle exports · expo-doctor 19/20
  (8 Expo packages got a patch release on 2026-12-22: run `npx expo install --fix` **after** phone test T, not before) · browser
  check EN + RO, light + dark, iPhone SE + Pro Max.
- **Next: owner phone test T** (covers #7 and #8 together, below). Then **merge #7 first**, then change #8's base to
  `main` (GitHub: Edit next to the PR title → base `main`) and merge #8.
- **App name and icon: ✅ chosen 2026-12-25** (Rust or Trust; icon 2). Then the **share card** (nicer + the app name), then
  the owner's accounts.
- **After any package update:** restart with `npx expo start --clear` and fully close Expo Go on the phone. On
  2026-12-20 all pictures vanished after the Expo update until the owner did that (stale cache, not an app bug).
- **Schedule:** Dec 20 has passed. None of the owner's accounts exist yet (Supabase + AI key, RevenueCat + App Store
  Connect products, Expo account, app name + bundle ID, privacy/terms URLs + support email). **Target: early January**,
  as soon as the accounts exist (deploy backend → RevenueCat → dev build → sandbox purchase → TestFlight → submit).

**Design language (keep it for new screens; owner: "no AI slop"):** night panels for heroes; **lamps** (yellow symbol
on a small night square) for icons, section heads (`SectionHead`) and tools (`ToolLamp`, `PartLamp`); **fuel-gauge
segments** for progress (`gaugeSegments`); **sentence-case tags**, or a colored dot + words, never shouted capitals;
amber = look at this, red only for "don't drive", green only for official good news (crash rating). No uppercase card
titles inside cards; one clear main button per screen.

**Full phone test, second round (2026-11-18 → 12-20) — ✅ all passed:**
- ✅ A onboarding · ✅ B language · ✅ C region · ✅ D US car by VIN · ✅ E European VIN · ✅ F pick make and model.
- ✅ **G inspection** (all 8 steps, incl. the verdict script after ≥ 40% of the checks).
- ✅ H listing check · ✅ I Diagnose · ✅ J Premium features (price check, compare, share card) · ✅ every car
  pickable (catalog, body types, years, engines, engine years). ✅ K–Q, R1–R5 (R6 skipped) on 2026-12-20.
- **Fixes from this round (all pushed to PR #3):**
  1. Screen headers stayed in the starting language after switching (React Compiler cached `tr()` in the root
     layout) → root layout opts out (`'use no memo'`), regression test `core/i18n/compilerSafety.test.ts`. ✅ re-tested
  2. Price/mileage hidden behind the number pad on Add a car → `FormScroll` (ScrollView with
     `automaticallyAdjustKeyboardInsets`) on add car, price check, verdict. ✅ re-tested
  3. "Looks OK" jumped to the next item → only Skip moves on; OK shows a hint + **Next item** (owner wants to add
     notes after OK). ✅ re-tested
  4. Verdict button in the inspection was easy to miss → small traffic light next to it (`MiniSignal`). ✅
  5. No way back to the car report from the inspection → Garage opens inspection/verdict **on top of the report**
     (`features/car/openCar.ts`, router test), back button says "Report". ✅ re-tested
  6. Owner couldn't find Friendly/Firm on a "Keep checking" verdict → card says when the script appears
     ("once you've done 22 of the 54 checks"). ✅ re-tested.
  7. Going through 54 checks with only Back/Next was slow → **All checks** list (tap "All checks 14/54" under the
     section chips): every check by section with its answer icon, search (accents ignored, RO + EN), "Only
     unanswered", tap to jump (`features/inspection/AllChecksSheet.tsx`, `core/checklist/checksList.ts`, tested).
     **Swipe left/right** between checks: the first try (plain touch events) didn't work on the iPhone (the scroll
     view takes the touch). Now each check is a page of a native **horizontal paging list** (like Photos); the
     visible page becomes the current check (`onViewableItemsChanged`), so answers go to the check on screen.
     Checked in a browser (touch swipe, Next, All checks jump, answer after swipe). ✅ re-tested on the phone.
     Far jumps (All checks, section chips) restart the pager at the target (`key`), because scrolling the
     virtualized list far in one go left the page blank in the browser check.
  8. The section chip strip didn't follow the current check (in "Test drive" the lit chip was off screen) → the
     strip centers the current chip by itself (`core/ui/centerOffset.ts`, tested). Checked in a browser. Needs a
     phone check.
  9. Price and mileage of a saved car couldn't be changed, so the price check never showed a fair range (it needs
     both) → **Edit price and mileage** card on the car report and the price check (`features/car/CarDetailsEditor`).
     ✅ re-tested.
  10. Tapping the new price field on the car report scrolled the page far down (every keyboard jumped to the
     listing card) → only the listing box jumps there now. ✅ re-tested.
- **Every car pickable (owner request, 2026-12-07):** `data/catalog.json` = 85 makes, 1,043 model names sold in Europe
  and the US since ~1995 (incl. Chery, MG, BYD, Omoda, Leapmotor, Lada, Daewoo, ARO). The picker lists every make;
  per make: models with a full page first, then all others by name (→ year + fuel, no typing). Cars without a page
  say "We don't have known problems for this model yet" (no more "choose the exact model" when none exists).
  Tested (`catalog.test.ts`) and clicked through in a browser. **Owner: skim the names list.**
- Fixes from that test (owner, 2026-12-07): 11. year is **tapped from a grid** (newest first, "Older…" to type);
  12. **body type known per model** (catalog v2: `[name, ...bodies]`, 174 models with several) → the body is
  asked only when there are several (also on model pages, e.g. Golf hatchback/estate); a Tiggo 4 showed as a
  sedan before; 13. **car drawings redrawn** so front and back differ (side mirror, almond headlight, tail-light
  block; sedan with a short boot and long bonnet) + a new **estate** drawing (`assets/source/cars/*.svg` → PNG
  1x/2x/3x, white on transparent). All checked in a browser. ✅ re-tested.
- **Catalog v3 (2026-12-08, owner: Tiggo 4 showed years back to 1990 and no engines; "all models must have engines,
  years and everything"):** every model has **production years** (year grid shows only those) and, batch by batch,
  its **engines as sold** [name, fuel]; picking an engine sets the fuel; "Not sure" → fuel + engine size. Models
  without a list yet ask fuel + size. Sources: `scripts/catalog/` (bodies.py, years.py, engines*.py →
  `python3 scripts/catalog/build.py data/catalog.json`). **All models now have years and engines**: 888 from the
  car list (4 batches: Chinese brands + VW group + Dacia/Renault; mainstream EU/Asian; premium; US/Eastern Europe/
  exotics) + 155 with full model pages; a test fails if any name-only model lacks engines. Fixed: KGM / SsangYong
  listed no models. **Owner/mechanic: the engine lists are AI-drafted from general knowledge — skim them.**
  Owner: car-list models must use the same steps as a model page (Golf Mk7) → `catalogAsModel` shapes them like a
  model page without problems: **model → engine → year → save** (one question per screen; one engine → no engine
  screen; "Not sure" + several fuels → fuel question on the save screen). The car never stores a fake model id.
  The typed-in form is only for "My car isn't listed".
  Owner: after picking an engine, show only the years that engine was fitted → engines can carry `years`:
  model pages 152 engines (`scripts/catalog/model_page_engine_years.py`, applied to data/models), car list 782 of
  2,812 engines (`engine_years.py` + "(2024)"-style hints in names). The engine list shows them ("Hybrid · from
  2024", "2015–2020"); the year screen offers only those years. Build/schema/tests reject years outside the model's.
- **Owner decisions this round:** carVertical-style history reports → **after launch**, as an affiliate link
  ("Check the car's history", clear commission note; owner signs up). **Interface pass after all tests:** the owner
  finds the car report page "too AI-made" — redesign it (and review the other screens) once A–Q pass.
  **2026-12-07:** owner wants **every car** pickable and **aftermarket parts per car** (e.g. sport vs comfort
  suspension brands) **now, before launch**; per-model photos postponed (stock photos = copyright/logo risk; the
  idea of the owner's own photo of the car stays on the list). Plan: (a) names list of all makes/models sold in
  Europe (US already covered by NHTSA lists), (b) ~100 more full model pages incl. Chery Tiggo, MG, BYD,
  (c) parts guide: brands by part category and purpose, exact part via the VIN at any shop (never AI),
  RAR approval note for suspension changes in Romania. Told the owner Dec 20 is at risk until the accounts exist.
- Known, not urgent: `expo lint` shows 11 React Compiler errors (refs read during render in the car report,
  VerdictSignal, useKeyboardShown; setState in an effect). They predate this round; the compiler skips those
  components, so they work — clean up during the interface pass. Region change doesn't redraw already-open screens
  until they reopen (compiler caching, same cause as fix 1).
- Merge plan (owner asked): **test first, then merge #2, then #3** (PR #3 contains #2).

**The 4 fixes from the phone test are done** (offline fallback, 44 pt engine buttons, engine picked from the VIN,
clear VIN model match).

**New in the 2026-11-17 session (✅ checked on the phone 2026-12-20, tests M–Q):**
1. Check tab → **Take a photo of the VIN** (camera or photo library; sample VIN until the server is live).
2. Car report → Listing check → **Read it from screenshots** (Premium; sample text until the server is live).
3. Price check → **Fill in from a screenshot**; asking price far below similar listings → **"Far below typical"**
   warning, also in the verdict and compare.
4. Night look on the **paywall, Diagnose, Learn, share card**; car drawings by body type in the garage and report.
5. **Everything in Romanian**, including Diagnose codes, symptom flows and model pages; Romanian numbers ("118.000 km",
   "8.500 €").
6. Diagnose search finds **symptoms by words** ("shakes", "nu pornește").
7. Settings → **Share anonymous usage stats** switch (analytics stay off until a PostHog key exists).
8. **Design round 2** (owner asked for "very cool, very intuitive"): night onboarding where your progress is a car
   driving along a road; Garage cards with one clear next step (Start / Continue / See the verdict) and a
   **"Continue: <car>"** button; report **tiles** (recalls, complaints, known problems, crash rating) that jump to
   their section; inspection **walk-around map** (the part of the car you're checking lights up); verdict reveal
   (the traffic light sweeps, then lands on the verdict).

## ⚠️ Scope change (owner decision, 2026-11-16) — read CLAUDE.md "Scope change" first

Worldwide from v1.0, our own model database (~200 generations), a Diagnose tab (error codes + symptom flows), nothing
cut. **New submission target: ~Dec 20** (early January if it slips past Dec 22). English + Romanian at launch.

## Status at a glance

| Milestone | Status |
|---|---|
| M0 — Skeleton, data, design | ✅ Done, tested on the owner's iPhone (edumaf/car_repair#1) |
| M1 — Add a car + vehicle report | 🟡 App + backend code built and **evaluated on 41 US models** (docs/eval-vehicle.md). **Waits for the Supabase project to deploy** |
| M2 — Guided inspection + photo checks | 🟡 Built, `/photo-check` written + tested. **Real AI waits for deploy + an AI key** |
| M3 — Verdict, repairs, questions, script | ✅ Built + tested |
| M-D — Model database + Diagnose | ✅ Data + screens + **full Romanian**. Left: mechanic review of the data |
| M4 — Listing check + price check | ✅ App side done (paste, screenshots, VIN photo, comps by screenshot, field flags). Real AI waits for deploy |
| M5 — Garage/compare, onboarding, paywall, quotas, dev build | 🟡 All app screens done; `eas.json` ready. Left: **RevenueCat** (owner account), server quotas live (deploy), pass-expiry reminder, dev build |
| M6 — Share, Learn, analytics, settings, polish, store assets | 🟡 Share card, Learn, Settings, **analytics (§14 events)**, eval §16.1, **store listing draft**, **privacy/terms drafts** done. Left: PostHog key, eval photos §16.2 (owner), screenshots |
| M7 — Submit | **Early January 2027** (waits for the owner's accounts; Dec 20 passed) |

**Critical path (all need the owner):** Supabase project → deploy backend + AI key; RevenueCat + App Store Connect
products; Expo/EAS account → dev build; app name + bundle ID; privacy/terms URLs.

### Session 2026-12-21, final sweep (PR edumaf/car_repair#8, stacked on #7)
- Owner: "final sweep" of every screen (EN + RO, light + dark, iPhone SE + Pro Max): remove what looks AI-made or
  template-like, everything reachable in 1–2 taps, plain text, newer cars up to 2026. Plan approved (A: capitals only on
  the welcome screen).
- **App-wide:** headlines and the small labels above them in sentence case (`type.hero`, `type.overline`); only the
  welcome headline keeps capitals; the share card keeps its own `caps` style (unchanged until the app name exists).
  Section lamps stay visible on their dark squares (dim grey / dark amber were invisible). Night panels get a faint
  edge in dark mode. Long tags wrap inside their card. `Button compact` for two buttons side by side.
- **Garage:** sorted by answered checks / date added; the banner's Continue car doesn't repeat "Continue" on its card;
  "0 with a verdict" hidden; lock icon instead of "(Premium)"; clear empty text for Bought / Passed filters.
- **Check:** "Type it" and "Take a photo" next to the Scan button (the VIN photo was under "No VIN yet?").
- **Diagnose:** the 9 symptom groups are a 3×3 grid of lamps, one list open at a time (urgent ones get a red dot and an
  "Urgent" tag); shorter search hint; the code-reader tip sits in Warning lights; "Try yourself" is plain text with a
  tool icon (it looked like a link).
- **Settings:** group labels outside the cards (Premium, Language and region, Your data, About, Developer).
- **Car report:** VIN on its own line (one line on an iPhone SE); lamp names fit (RO "Crash-test"); one "Recalls,
  complaints and crash test: US cars only" line instead of three; the Verdict tool works after the first answered
  check; recalls show the defect (`recallGist` drops NHTSA's "X is recalling certain…" opening); strengths and
  what-to-check as plain lists; one complaints caveat.
- **Inspection:** no repeated section label above each check (the chip strip shows it), just "3 of 7".
- **Verdict:** plainer reasons ("Problem that can be costly: Body rust."); notes in brackets left out of the negotiation
  script; "Decided?" is one control (Still deciding / Bought it / Passed); "Back to the checklist" is a link; the panel
  says "0 / 54 checks" instead of "Based on Not started".
- **Compare:** equal columns that fit 2–3 cars on an iPhone SE, row names above the values; problem areas translated.
- **Price check:** section heads (Fair price, Find similar cars, Similar listings), sites before the listing form.
- **Parts:** no "Your car" label, title fits small phones, sentence-case tags, one note line on a part's page.
- **Car picker:** makes, models, engines and fuels as one grouped list (not a pile of boxes); Petrol/Gas by region;
  one "Change the model" under the VIN box; year buttons keep their width on the last row.
- **Romanian:** generation names translated everywhere (`trGen`: "2nd gen" → "generația a 2-a").
- **Lint:** `useKeyboardShown` writes its ref in an effect → `expo lint` 0 errors.
- **Newer cars up to 2026** (`scripts/catalog/generations_2026.py`, idempotent; list for the mechanic in
  `docs/mechanic-review-newer-cars.md`):
  - **Bug fixed:** a model with a page hid the years no page covered (no 2025 Duster, no 2022+ Civic, ~70 models).
    Those years now show as their own entry with the years under the name (`uncoveredYears`, tested). Only 2 small
    gaps are left that way (Chevrolet Aveo 2016–2020 = US Sonic; Nissan Micra 2024, when none was sold).
  - **105 generation pages added or extended**, all marked `review`: **51 with problems** (existing, already-translated
    texts reused where the engine or gearbox is the same, e.g. the 1.2 PureTech belt, DSG DQ200, AdBlue; 12 new texts
    for widely reported issues and recalls: 48 V mild-hybrid faults, Kuga PHEV and Jeep 4xe battery recalls, Civic
    sticky steering, Mazda3 false emergency braking, Subaru windshield, Explorer axle bolt, GM 6.2 L87 recall, Hilux DPF,
    Tacoma gearbox hunting, Volvo Drive-E oil use, early MX-5 gearbox); **40 too new** (launched 2022 or later, e.g.
    Duster 3, Passat B9, Tiguan 3, 3008 III, C3 IV, Clio 6, CR-V 6, RAV4 2026, Model 3/Y facelifts): they list **no
    problems on purpose** ("Too new for known problems", dim "Too new" lamp); **22 not listed yet** (e.g. Qashqai J12,
    Yaris 2020, Juke F16, i20, Kangoo 3): pickable by name, years and engines, shown like a car without a page.
  - Schema: `too_new` / `not_listed` pages list no problems; `review` marks sweep pages.
  - `data/catalog.json`: 19 names sold up to 2026 added (Tayron, C-HR+, Grand Highlander, Lexus TX, Kia EV4/K4, Ioniq 9,
    Tourneo Courier, A6 e-tron, ES90, Mazda 6e/CX-70, DS N°8, Equinox/Blazer/Silverado EV, Optiq, Envista, Smart #5);
    end years for models that stopped (Audi A1/A4 2025, Subaru Legacy 2025, Chevrolet Aveo 2020).
- **Round 2** (owner, same day: "one more round"): reviewed my own changes and the screens not yet checked closely
  (onboarding, symptom flows, Learn guide, VIN typing, confirm, All checks, paywall) in EN + RO, light + dark, SE.
  - Fixes: Compare says "Too new" (was 0); fallback entries read "Petrol"/"Diesel" and save the fuel, not "Petrol /
    gas" as an engine; "e.g. 8500" price hints in Romanian (the i18n check now catches short `tr()` texts too); NHTSA
    engine text in Romanian ("2.5L 4 cil."); part names get 3 lines on small phones; fuel chips read Petrol/Gas by region.
  - **More cars:** 14 pages for bestsellers sharing engines with pages we have (Kamiq/Scala, T-Cross/Taigo, Arona, Puma,
    Kona + 2023 too new, Grandland X + 2024 too new, Crossland X, C5 Aircross + 2025 too new, Arkana, C-HR 1st (not
    listed) + 2nd (too new)). Pages that already described a sister model are named for it (`3008 / 5008`,
    `Mazda3 / CX-30`, `A-Class / B-Class / CLA / GLA`, `Focus / C-Max`, `Mondeo / S-Max / Galaxy`, `XC60 / S60 / V60`,
    `C3 / C3 Aircross`, `C4 / C4 Picasso`, `Megane / Scenic`…): picking a 5008 or a CX-30 now finds its page, and the
    save screen asks **"Which model?"** so the car keeps its own name (and "Kia", not "Hyundai / Kia"). Fallback entries
    list only years an engine was sold (no "Puma 1997–2018"). End years: Audi e-tron 2025, Ford Edge 2024, Escape 2025,
    Toyota Venza 2024, Kia Rio 2023, Forte 2024. Totals: **119 sweep pages** (75 with problems, 44 too new, 23 not
    listed); the generator rebuilds `docs/mechanic-review-newer-cars.md`.
- **Round 3** (owner: "fix everything you can, today we do the accounts"):
  - ~~No gaps since 2015~~ **Correction (round 4): this was wrong.** Many models had no page at all (7 Series, Mini, Range
    Rover, Lexus, Mustang…) and only the models that already had one were checked. Round 4 closed it. New sister generations (S-Max/Galaxy
    Mk2, Scenic IV, S60/V60 2018-, Prius+, GL/GLS X166, GLS X167, 2 Series Active Tourer U06); documented problems added
    to pages that had none (Nissan **VC-Turbo bearing recall** on Rogue/X-Trail T33 and Altima L34, Hyundai/Kia **Theta
    II** on Sonata LF / Optima JF, CVT on Sentra/Rogue, DCT on Juke F16, EA211 coolant housing on Jetta Mk7, EDC/AdBlue on
    Kangoo 3, Subaru windshield on Forester SK, DPF on Mazda2 diesel). 15 generations stay `not_listed` on purpose (no
    well-documented problems: Yaris XP210, Jazz 4, i20 BC3, Picanto/Rio, Qashqai J12, Elantra, Santa Fe TM, Model S
    2021, Micra, C-HR 1, Equinox 3, Impreza GT, Sonata DN8).
  - **18 older generations common in Romania** (average car ~17 years old): BMW E46/E39, Audi A4 B5/B6, A6 C5, A3 8L,
    Opel Astra G, Corsa C, Ford Focus Mk1, Mondeo Mk3, Kuga Mk1, Renault Clio II, Laguna II, Skoda Fabia I, VW Polo 9N,
    Mercedes W210, Honda Civic 7; the Logan 1st gen page also covers the Sandero I. 8 new well-documented problems
    (plastic cooling parts, VANOS, E46 subframe, Multitronic, broken springs, Twinport chain, older dCi injectors/turbo,
    slipping automatics). Older years still without a page (mostly 1990s, US-only or rare in RO) are pickable with
    their engines through the fallback.
  - **Totals:** 143 sweep pages (107 with problems, 45 too new, 15 not listed) → `docs/mechanic-review-newer-cars.md`.
  - **Text:** no long dashes in user-facing text (10 texts, EN + RO); a scan for filler/AI phrases found none.
  - **Bug:** NHTSA model names matched pages by their first letters (a US GLE/GLC/GLK 2016–2019 would have linked to
    the new GL / GLS page); short page names now need an exact match, a number after them or "class" (tested).
  - Compare: year + make small, model bold (3 cars fit an iPhone SE without breaking words). Lint 0 warnings.
- **Round 4** (owner: "review the full app once more" and "more cars, like the E36, at least from '92 for every model"):
  - **Every generation since 1992:** a model that has a page now has one for every year it was sold (tested: "leaves no
    year since 1992 without a page"). **1,223 pages, 1,832 car generations, 1,269 models, 94 makes.** 108 pages are "too
    new" and 63 "not listed" (no problems on purpose). **274 models have no page** (exotics, most Chinese brands, very new
    EVs, rare ones): they can be picked with years and most with engines, and the report says "We don't have known
    problems for this model yet". 1,082 pages carry `review`: AI-drafted, **the mechanic must check them**.
  - **Pick the model, then the generation** (BMW → 3 Series → 1990–2000 · E36). Search finds "e36", "golf 6", "w124",
    "3 series 2004".
  - **One row per car:** a page can cover several cars (`names`), each with its own name, years, engines and faults. No
    more "3008 / 5008" row or "Which model?" question when picking from the list.
  - **Facts checked:** recalls named on the pages were looked up at NHTSA (campaign numbers in the generators' comments);
    wrong years and claims were corrected. Faults from years a car wasn't sold are never shown.
  - **US Fusion ≠ EU Fusion:** two different Fords with one name; the US one (2005–2012) and its Mercury Milan twin were
    missing. Badge twins (Tourneo Custom, Infiniti Q30, Abarth, Suzuki Across/Swace, BMW i5/i7/iX1…) use the page of the
    car they are built on.
  - **Seller questions:** each check has a real question ("When was the timing belt last replaced…"), EN + RO.
  - **Bugs fixed:** adding a car with "Not sure" as engine showed "Gas" and could save the wrong fuel (now "Pick the fuel
    first"); "(from the VIN)" on cars without a VIN; strengths and tips about engines the car doesn't have (`adviceFor`);
    no way back from the year step; tab labels and the bottom button cut on phones without a home bar (iPhone SE);
    American date in the Romanian report; "hp" in Romanian engine buttons; US users who pick a car from the list are now
    told to check the VIN for recalls.
  - *(Round 5 changed the totals above.)*
- **Round 5** (2026-12-22, owner: "one more full sweep, everything, perfect"):
  - **Cars, new totals: 1,649 pages, 2,499 car generations, 1,620 models, 98 makes.** The model names NHTSA lists
    since 1992 were compared with ours and the missing ones added (not the exotics below). 199 pages are "too new", 145 "not listed" (no problems on purpose).
    **78 models have no page** (Ferrari, Lamborghini, McLaren, Rolls-Royce, Bentley, Aston Martin, Lotus, Mirai, DR, some
    Chinese brands, Tata, Wartburg, Rivian R2…): they can be picked. **1,509 pages carry `review`** for the mechanic.
  - **Serious recalls** as model problems: Takata air bags, the Ford cruise-control switch fire recall and others, for the
    models and years in the official lists (NHTSA; UK government recall list, check-vehicle-recalls.service.gov.uk, read
    2026-12-22; Citroën C3 / DS3 stop-drive, June 2025). They say to check the VIN with the maker, never that this car
    is affected.
  - **Problems fit the car better:** a diesel no longer lists the petrol engines' problems while the engine isn't picked;
    serious ones come first; a scanned US VIN finds its page when NHTSA names it differently (328i, Cooper, F-250).
  - **Search from the first step:** "golf 6", "bmw e36", "vw", "Seria 3" on **Which make?** (used to find nothing). US list:
    "f150" finds F-150.
  - **Verdict "Walk away" (a serious problem): "How to say no"**, a short polite refusal instead of a negotiation script.
    "Possible scam" shows no text to send at all.
  - **Bugs fixed:** very quick taps in the inspection could lose or change an answer (24 of 30 kept, now 30 of 30); notes and
    photos could overwrite each other; photos disappeared after an app update; double taps opened two screens; a car
    already priced under the fair range got an offer with no repairs taken off; settings were lost by "Delete my data"; "7.900 €" was
    read as 7.9 by the server; partial NHTSA reports were cached; the listing's facts now fill in the car's form.
  - **Wording:** severity is Minor / Major / **Serious** everywhere; "Known problems" everywhere; no capitals for emphasis in
    the data; warnings quote the ad's own words; "See a mechanic either way" gives the reason; Compare says "Not inspected".
  - **Large text** (iPhone text size): buttons, garage cards and tab names no longer cut.
  - Code: `searchMakes` / `searchAllMakes` (`src/core/models/matchModels.ts`), `infoLine` (i18n), `moneyRange` (region),
    `see_mechanic` in `data/symptoms.json`. `generations_rest.py` and `generations_us.py` hold the new car lists.
  - **Bug found on the owner's phone (2026-12-22), fixed:** "The imperative router is unavailable before the first render
    has finished" on leaving the welcome questions, and on every other `replace`/`navigate`. Cause: `src/navigation.ts`
    copied Expo Router's functions (`...expoRouter`) before the first screen was drawn; on the phone the copies only
    throw. The browser preview loads files in another order, so it didn't show. `navigationReal.test.tsx` now runs the
    real router the phone's way.
  - **New test `src/appWalk.test.tsx`:** the whole app in its iPhone version (real screens, router and database code),
    used like a person does: welcome → car from the list → US car by VIN → 24 quick checks → verdict → scam ad → every page
    in English and Romanian → delete all data. Any console error fails it. Also run once by hand: about 390 presses, every
    button on every page. Left out (they need a real phone): camera, photos, sharing.
  - **Last polish:** section lamps sit next to their title; facts break between items ("12 rechemări" stays together); known
    issues in the verdict are a line with a flag, not a two-line pill; tighter chips on small phones; no lone pencil under
    the price/mileage chips (each chip opens the form); a note that recall texts are NHTSA's own, in English.
  - **Looks checked only in a browser preview** (SE + Pro Max, EN + RO, light + dark, larger text), not on a phone.
- **Generators** (edit these, never the JSON; run from the repo root, in this order, twice gives the same result):
  `python3 scripts/catalog/generations_2026.py && python3 scripts/catalog/generations_classic.py && python3
  scripts/catalog/engines_per_car.py`. `generations_more.py`, `generations_rest.py` and `generations_us.py` hold more
  lists and are imported by the classic one.
- Not changed on purpose: share card (waits for the app name), onboarding flow, paywall layout.

**First-visit check (2026-12-22):** the app used as a Romanian buyer, a US buyer and a car dealer (played by Claude, not
real users).
- **Listing check bug fixed:** a pasted link (Autovit, OLX, Facebook) came out as "Looks normal". Now it says it's only a
  link and asks for the ad's text. Real Romanian wording is caught: "rezerv doar cu avans", "contract pe firmă străină",
  "numere roșii" (new flags `contract_other_name`, `temporary_plates`).
- **RAR history link removed** (owner), and no ITP link. The RAR *approval* note for lowered suspension stays: it's a rule.
- App Store picture and icon ideas shown to the owner (yellow icon with one broken headlight; "Nu cumpăra o rablă.").
  Not in the repo yet, waiting for the owner's choice. The final ones need the app name and live data.
- The App Store already has "Car Inspector: Used Car Check", so the working name has to change.
- Waiting for the owner: a report to send as PDF (after launch); dealer mode; the icon.

**The grey icons now work outside the US (2026-12-22, owner: "don't hide them, make them show data"):**
- Four lamps on a non-US car: Problems, **Recalls**, **Yearly test** ("La ITP"), **Crash test**. All offline, looked up for each
  car by model, build year and fuel. Files `data/europe/*.json`, made by `scripts/europe/*.py` (read its README before
  adding or renaming models: run the three scripts again), used by `core/europe/europe.ts` and `features/car/EuropeCards.tsx`.
- **Recalls:** EU Safety Gate, 2005 to now: 3,291 alerts on 1,172 car names. Unsure matches are left out; the app says the
  list isn't complete. Own short headline per alert, official text on tap (the Romanian one is the Commission's machine
  translation and is marked so). They also count in the verdict's facts, the seller questions, compare and the garage card.
- **Yearly test:** UK MOT results 2024 (29.6 million tests matched): how many fail first time against cars of the same age, and
  which parts fail more. 968 car names. Never green; amber when it does worse.
- **Crash test:** US government stars when the same model was sold there (front/side stars before 2011), not when
  America had another car under that name (Passat B7, Civic 2001-2017…). For cars tested by **Euro NCAP** from 2017 on only a
  link: its terms don't allow showing its stars in a paid app. Owner could ask Euro NCAP for permission by email.
- Complaints stay US-only (no such public data in Europe), so that lamp isn't on non-US cars. A US buyer who picked a car by
  name now reads "Needs the VIN" instead of "US cars only".
- **Listing check understands German ads** (mobile.de, AutoScout24): Motorschaden, Unfallwagen, ohne Papiere, nur für
  Export… (before, such an ad came out as "Looks normal"). New flag `inspection_expired`. AI-drafted, like the rest: have
  someone who speaks German look at the German phrases in `data/listing_red_flags.json`.

**Five first-visit critics (played by Claude, not real users):** dealer, seller, buyer, curious, dealer buying in Germany.
They missed: money and profit per car, a short check, help with selling, a car database to open without adding a car,
and a welcome that speaks to more than buyers. The owner chose to build all of it, except help with buying in Germany.

**For dealers, sellers and the curious (2026-12-22, owner: "we do 1, 3 and 4 now"):**
- **Who you are** (`core/role.ts`, saved in `app_meta.role`): the first welcome question is now "What brings you here?"
  with 6 answers. Only "found a car" and "seeing a car today" get the three buyer questions; the others go straight to
  their first screen (browsing → look up a model; my car has a problem → Diagnose). Changeable in Settings → What you do.
- **Money per car** (`car/[id]/money`, `core/deal/*`, `features/deal/*`; table `costs`, new `cars` columns, migration 4):
  before buying: resale price − costs − wanted profit = **the most you can pay**; after: paid, costs, days in stock,
  expected profit; sold: real profit. Shown for dealers and for any car with a price paid. Numbers stay on the phone;
  analytics only says that something was saved, never how much.
- **Dealer garage:** "Your stock" (money in stock, profit this month, longest in stock), filters In stock / Looking at /
  Sold, and the money on each card. Free for now: **the owner may want it in Premium.**
- **Quick check** (`core/checklist/quickCheck.ts`): always exactly 10 checks: papers, mileage, accident signs, warning
  lights, engine/gearbox or battery, plus the areas this model is known for. It fills the same answers as the full
  inspection and uses the same free inspection. No problem found → "a good first sign, not a verdict"; below 40% of the
  checks it never gives a good verdict.
- **"I'm selling my car"** (`car/[id]/sell`, `core/sell/sellPlan.ts`, `data/selling_guide.json`): check it like a buyer,
  what to sort first (serious → cheap → price it or say it in the ad), known problems and questions buyers will ask,
  papers and steps to tick off (Romania, UK, US, general EU / rest), an ad written from the answers (it also lists what's
  wrong), safety tips. After the sale only the last papers stay. Cars for sale have no verdict, listing check or compare.
- **Look up a model** (`/look`): the model's problems, recalls, yearly inspection and crash test without adding a car.
  From Check, Learn and the empty garage. In the US by year from NHTSA's list, elsewhere from our list.
- **Bug fixed on the way:** the first paywall could open on top of a check when someone started the inspection within a
  second of seeing the report. It now waits for the report to be in front (tested).
- **Selling papers: general guidance, not legal advice.** Sources are in `data/selling_guide.json`. The Romanian list
  (contract ITL 054 model 2026, 4 copies, 90 days) needs a check by someone who sold a car recently or a local tax office.

**Round 6 (2026-12-22, owner: "full sweep again, bugs and looks, 5 critics again"):** the critics (played by Claude, not real
users) were a buyer, a seller, someone curious, a dealer and an owner whose engine light came on. Each walked the whole app.
- **Known problems sit on the right check** (`core/checklist/problemsAbout.ts`): they were matched by area only, so "Timing
  belt" showed EGR and DPF problems. Now matched by what the problem is about; 95%+ of the known problems have a check (tested).
- **Your own car has its own checks:** no "is the title in the seller's name?"; the how-to texts speak to the owner
  (`own_car` in `inspection_checklist.json`), and the quick check starts with what buyers look at first.
- **The welcome answers do something:** "Who's selling?" is filled in for the first car; "What worries you most?" puts one row
  first on the report until it's done (`core/report/firstForYou.ts`). The paywall headline fits sellers and dealers too.
- **Listing check:** two new warnings, no service history and a car just brought from another country. Two "questions for the
  seller" were statements; all are questions now (tested).
- **Diagnose:** search understands everyday words (the box's own example "tremură" missed the shaking engine), links to Look up
  a model. Romanian error codes about the ignition were filed under "Contact"; now "Aprindere". No text may have two
  translations (tested).
- **Money:** "Not bought after all"; buying and selling days can't be in the wrong order; the page goes back to the number on
  top after saving; no green "the price fits" on a car whose verdict is "Walk away". "I sold it" works from the selling plan.
- **Smaller:** a Golf Variant is always an estate; look-up no longer says "from the VIN" and passes the chosen engine on;
  sold cars drop the recall count in the garage; "After the sale", "Add another car", no double "and" in the script.
- **Random tapping** as each kind of user (6 runs, about 470 taps, 5 screen sizes) and a scroll through every screen looking
  for cut-off text: no errors.

**Round 7 (2026-12-22, owner: "remove the questions at the start, two menus on top of the garage: buyer and seller"):**
replaces the welcome questions and the roles described above (`core/role.ts`, `firstForYou.ts` and Settings → What you do are gone).
- **Welcome is one screen**, then the garage. No questions, no camera page; the VIN camera asks for access when it's opened.
- **Buying / Selling switch** on top of the Garage and the Check tab (`core/side.ts`, `features/garage/SideSwitch.tsx`).
  Buying = cars you're looking at; Selling = your own cars, bought or for sale, with stock and profit once a price paid is
  known. A dealer uses both. A car moves to Selling by itself when you buy it.
- **Two separate things:** the half shown (`side`, saved) and whose car is being added (`adding`, not saved). The center Check
  tab always starts as buying, so a car checked right after a purchase isn't saved as your own (tested).
- **Money** is on every car ("Buying it to resell?"), not only for dealers. The app remembers if you use the quick or full check.
- **A car you bought shows your price**, not what its seller asked, and no "Seller?" chip (selling plan, price check; tested).
- Five critics (played by Claude) and random tapping again on the final version: no errors; what they found is fixed.
- **Owner decisions:** the dealer pages stay **free**; the yellow icon is **OK for now**; the owner knows **nobody who can check the
  Romanian selling papers**, so that list stays "general guidance" with the note to ask the local tax office.
- **Name search:** App Store (US, RO, UK, DE, FR, CA, AU), web and .com/.app addresses. This is not a legal trademark check.
  - Nothing found: **Rust or Trust** (both addresses free), **Motorspect** (both free; one App Store didn't answer), LemonSpot (.app free), Clunk Check (both
    free, but close to an existing check app, Clanky).
  - Carfident: no app, but a used-car dealer in Canada has the name, and "Carfidant" was a US trademark (lapsed 2024).
  - Taken or too close: Car Verdict, Lemon Check, Tire Kicker, CarProof, Autoscop, Motorscan, Carly, NoLemon, Clunker, Revizo.

**Round 8 (2026-12-22, owner: "20 critics, 2 or 3 for each kind of person: the picture, the name, absolutely everything"):**
Claude played all 20 (4 buyers, 3 private sellers, 3 dealers, 3 owners with a fault, 2 curious, 2 experts, 3 about trust), each
with their own phone size, language and goal. No errors in any walk. Fixed from what they found:
- **Search:** cars by engine, size, badge or with typos ("320d", "golf4", "wolkswagen pasat"), in `core/models/searchCars.ts`;
  Diagnose by everyday words, English and Romanian, in `core/diagnose/symptomWords.ts` (about 80 typed descriptions tested).
- **4 new symptoms:** brake pedal, engine stalls, manual gears, heater stays cold (30 now). A car that won't start no longer
  says "stop when it's safe" but "Try the checks below first".
- **31 more makes** in the picker (Trabant, Moskvich, Aixam, Changan…): 129 makes, 1,707 models.
- **British English outside the US** (`core/i18n/british.ts`): tyre, bonnet, V5C logbook. The US texts stay the translation keys.
- **Listing check** knows British ads: no V5, Cat S/N, spares or repair, deposit secures, text only.
- **Verdict** says what nobody checked yet ("Not checked yet: Test drive"). Clearer Romanian for "get an inspection first".
- **Your own photo of a car** (its page and the garage card; migration 5; stays on the phone, not on the share card). The garage
  gets a search box from 8 cars.
- **Money** sits at the bottom of the report until you own the car or have shown you resell (`resellsCars`).
- **Selling plan:** a mileage or VIN that doesn't add up is "Tell every buyer, in writing", never "sort this".
- **Smaller:** a Tesla VIN gives the exact model; an electric-only car isn't asked for its engine; Duster 2 and Astra G got
  their missing engines; no "0 recalls" on garage cards; report lamps fit with large text.
- **Icon:** the yellow one looks like a taxi app next to real ones in the Romanian App Store. Four options in
  `docs/icon-options/` (Claude's pick: 2, half rusty, half clean). **Owner to choose**, then put it in `assets/`.
- **Name:** "Used Car Check" is already the name of two apps in the US App Store, so it can't stay.
- **Open, owner decides:** icon, name, and when the paywall first shows (now on the first report; Claude suggests after the
  first verdict).

**Round 9 (2026-12-22/23, owner: "60 critics, each with their own goal, maybe some aren't interested at all"):**
Claude played all 60 (10 people the app isn't for, 16 buyers, 7 private sellers, 6 dealers, 9 owners with a fault, 12 experts and
odd cases), each with their own phone, language and goal. No app errors in any walk. Fixed from what they found:
- **"Check an ad"** (Check tab, `src/app/listing.tsx`): paste an ad before calling, see its warning signs, then **Add this car** takes
  the ad, its price and mileage along (`state/listingDraft.ts`, memory only, dropped when they go back). The ad box and the signs
  are shared with the car's page (`features/listing/`). The free paste box comes before the Premium screenshots.
- **Ads:** "as far as I know" / "din câte știu" / "laut Vorbesitzer" (also after "no accidents") and "trade or export only".
- **Search:** nicknames (Miata), short makes, Cyrillic, "7 seats" in a name search; says so when it's a number plate (also on the VIN
  page), a motorbike, a truck, or only words like "family car". Typing stays smooth (the list follows the letters).
- **538 more names** in the picker: Holden, Ford Falcon, Maruti Suzuki, Mahindra, Tata, Haval, JAC, Perodua, Proton, South American and Asian
  models, classics (Beetle, Golf Mk1/Mk2, W123, 2CV). 145 makes, 2,245 names (`scripts/catalog/world_2026.py`), next to 1,649 model
  pages. "MG4", no longer "MG MG4".
- **Diagnose:** 4 new symptoms (other warning lights, loud exhaust, water inside, electric car won't charge) and "the trunk won't
  open": 34 symptoms. Several codes typed at once. An airbag light says the airbags may not work in a crash.
- **"Not sure" is no longer "no problems found":** the quick check says how many points weren't checked; the verdict says many unsure
  points in one line.
- **Yearly test bars** are out of 100 now (23% looks like 23%).
- **Money:** prices use the phone's own currency in "Other Europe" and "Rest of world" (zł, kr, ₹, A$ as $); "nothing is left to pay"
  instead of a price of 0; number fields take only numbers.
- **Learn:** coins and papers only for the reader's own country; new guide **Buying a used electric car**.
- **Selling plan:** "Is the car in your name?" first (inherited cars); no oil-change question for electric cars.
- **Still open, owner decides:** icon, name, when the paywall first shows.

**Round 10 (2026-12-23, owner: "the last sweep before testing: 100 critics"):**
Claude played all 100 (a phone set to 2027, buyers, sellers, dealers, owners with a fault, people in other countries, impatient and odd users, and six
readers: contrast, Romanian, American and British English, a mechanic, a programmer / App Store reviewer), then repeated the 94 walks on
the fixed app. Fixed from what they found:
- **January 1, 2027:** cars still built in 2026 had an end year, so "2027" was refused. Now they stay current (`core/data/knowledge.ts`
  `keepYearsCurrent`); `src/core` tests also pass with the clock on 2027.
- **A double tap** on Save made two cars or two costs (`Button` ignores a second tap within 0.35 s; `useCreateCar().save` saves once).
- **An empty page:** "Change" on the save page of a car with one engine (every electric car) opened a page with nothing on it, and so did
  "Check a car like this" for them. Found by random tapping, tested in `appWalk.test.tsx`.
- **Words per country** (`core/i18n/british.ts`): American, British and European English over all texts, checked word by word by a test (no
  "petrol" in the US, no "gas tank" in the UK, miles only where people drive miles).
- **Numbers and prices** the way each country writes them ("35 000 zł", "€9.500", "CHF 9’500"); cents kept on small amounts; examples in empty
  fields fit the currency.
- **Search:** other names (Egea, Aristo, RVR), versions (Hellcat, Raptor, OPC, C63), spaced codes ("e 220 d", "bmw e 90", "clk w209",
  "x5 e70 30d"), "euro 6" and "ulez" ignored.
- **Ads:** "60.000 mile", "180 mii km", "150 tkm" are read; one or two words are "too short to check", never "looks normal"; more warning
  words (Copart, airbags replaced, lovită față).
- **Diagnose:** "po420" with a letter O works; flat battery, lost coolant, losing air, gearbox noise go to the right symptom. **Home checks on
  brakes and steering removed** (rule §2.5), with a test that keeps them out.
- **Contrast:** small gray text and colored words were too pale for sunlight. `tokens.ts` now has `text` and `fill` shades, at least 4.5:1 on
  every surface, light and dark (`tokens.test.ts`). Input fields are 44 pt tall inside.
- **No hanging "·"** at the end of a line (`design/components/InfoLine.tsx`); recalls and "bought 3 days ago" have their own line.
- **Compare:** "Known problems" counts all of them, so it agrees with "Known problem areas". Money: the note picks the cost type ("ITP" → papers).
- **Data:** "rust around the tailgate" fixed on 19 cars that have a trunk lid.
- **Still open, owner decides:** icon, name, when the paywall first shows.

### Session 2026-12-21, interface pass (PR edumaf/car_repair#7)
- Owner: the car report looked "too AI-made". Two mockups (A "job card", B "dashboard") → owner picked **B** and asked
  for the best possible version plus a pass over the whole app.
- **Car report = instrument cluster** (`features/car/ReportCluster.tsx`, logic `core/report/lamps.ts`, tested): the car
  on a night panel with four warning lamps (Problems, Recalls, Complaints, Crash test). Amber when there is something to
  look at, red only when NHTSA says don't drive / park outside, green only for a 4–5★ crash rating, dim when nothing was
  found, off with "US cars only" outside the US. Tap a lamp → its section. **Bulb check** on open (all lamps on for
  0.75 s, like a dashboard at ignition; skipped with Reduce Motion). The inspection is a **fuel gauge** (tap →
  start/continue). Price/mileage/seller as chips ("+ Asking price"). **Tools** as lamp buttons: Price (lock),
  Parts, Listing, Verdict (dim until there is one). Sections with lamp heads: recalls, owner complaints, known for this
  engine (one quiet "Common · Major" line with a colored dot instead of two uppercase chips), strengths (green chips),
  buying tips, crash test, history (RAR / MOT links for non-US cars), listing check. "Petrol" instead of "Gas" outside
  the US. The old React Compiler lint errors in the report are gone (scroll anchors made once).
- **Verdict**: traffic light on a night panel with the fuel gauge ("Based on 24 / 54 checks"); lamp section heads.
- **Diagnose**: likely causes as a 3-segment gauge + word ("Most likely"); symptom groups with lamp heads.
- **App-wide**: list-row icons are small lamps (Check, Learn, Settings, Diagnose, model picker); tags are sentence
  case; inspection and garage progress use the gauge segments; garage verdict = dot + words; "1 car" (was "1 cars").
- **Seller questions** (behaviour change, from the brief's template): the bad sign is named only when the check has
  just one; otherwise "Coolant level and color: I noticed a problem there. Has that been looked at?", because the
  first listed sign may not be what the user saw.
- Not changed on purpose: share card (waits for the app name), onboarding, paywall, Learn guides, parts (already in
  this style).

### Session 2026-12-20 (PR edumaf/car_repair#5)
- **Phone test finished** (K Learn, L delete data, M VIN photo, N listing screenshots, O price far below, P looks,
  Q design round 2, R3 oil & filters + tires). R6 (Romanian + dark) skipped by the owner. Then **#2 → #3 → #4 merged**.
- **Parts: a dashboard-lamp picture for every part** (owner: "a small picture next to each part that catches the eye,
  like the symbols on the dashboard"): our own pictograms for the 13 categories (shock absorber, brake disc + caliper,
  steering wheel, tire, battery, oil can, timing belt, clutch disc, spark plug, glow-plug coil, AdBlue can, wiper,
  headlight) in `assets/source/parts/*.svg` → PNG 1x/2x/3x (64 px base), tinted at runtime. `PartLamp`: yellow symbol
  glowing on a small night square (AdBlue blue, like its cap; glow only on iOS). Used on the part tiles, the top of
  each part page and the "Parts for this car" card. Test: every category in `data/parts.json` has a drawing.
- **Fix (test O): the verdict now names the listing warning signs.** It only said "The listing has a warning sign
  that needs proof from the seller". The Why card now lists each sign with its tag ("Far below typical" for the price,
  like the price check and compare) and its explanation (`features/car/listingFlagStyle.ts`, shared with the listing
  card, tested).
- **Paywall fits on one screen without scrolling** (owner, test P, "like in Crystal Check"; the look stays our own,
  guideline 4.3): compact night hero (headline up to 3 lines, shrinks to fit, short road strip; no road on small
  phones), 4 one-line benefits, plan rows with the price next to the title and the **full renewal terms always
  visible**, "Most popular" badge on the border, buy block together at the bottom; "prices are examples" note only in
  dev builds. Browser-checked at SE / 15 / Pro Max, EN + RO (fits; RO on an SE scrolls a little in dev only because of
  the dev note). Romanian: pass renamed "Permis de 30 de zile", two shorter benefit lines (owner to review).
- Owner feedback for later: the **share card** could be nicer and should carry the **app name** (after the name exists).
- **The critics' tools are in `scripts/critics/`** (2026-12-24, README there): browser build, 115 people, random tapping, page
  crawler, contrast, the database as a hacker, the app against the real server code.
- Dev notes: the browser preview needs a **temporary `metro.config.js`** (not committed): `config.resolver.assetExts.push
  ('wasm')` + response headers `Cross-Origin-Embedder-Policy: credentialless` and `Cross-Origin-Opener-Policy:
  same-origin` (expo-sqlite web). In the cloud container Metro's file watcher misses edits: restart the web server (and
  use a fresh browser profile) before each check.

### Session 2026-12-08, parts (PR edumaf/car_repair#4)
- **Parts for each car** (owner decision 2026-12-07; plan approved: free for everyone, stacked PR on #3).
  - `data/parts.json` (**AI-drafted Dec 2026 from public tests and buying guides → mechanic review**): 13 categories
    (brakes, suspension, steering joints, tires, battery, oil & filters, timing kit, clutch, spark plugs, glow plugs,
    AdBlue, wipers, bulbs), each split by purpose (e.g. suspension: comfort / sport / coilovers / heavy loads) with
    well-known brands and product lines, "known for" (one line) and a price tier (budget / mid / premium, shown as
    $$$ / €€€ / ££, not a price). Brands by market (US / EU / RO / global); notes by region and fuel (RAR approval
    for lowering springs and coilovers in Romania, TÜV in the EU, insurer in the UK, M+S winter tires in Romania…).
    Validated (`partsSchema.ts`: zod, ids, fuels, no links, no "best/guaranteed/certified/safe/%", brakes/steering/
    suspension always "fitted by a mechanic") in Jest and at dev startup. Fully Romanian (`data/i18n/ro.json`).
  - Rules (`core/parts/parts.ts`, tested): no clutch on automatics/EVs (Manual / Automatic chips, remembered per
    car; not sure → "Manual only" tag; hybrids default to automatic), EVs get only brakes, suspension, steering,
    tires, the 12 V battery, the cabin filter, wipers, bulbs; glow plugs only on diesels; AdBlue only on diesels
    from 2010 with "only if your car has a blue AdBlue filler cap". Tiles list only the types that apply.
  - **Fitment is never decided by the app or AI**, and there are **no shop links** (owner, 2026-12-08, after the
    eMAG search showed parts for other cars: "we'll do it without a site, people buy wherever they want"). Each part
    page has a **Getting the exact part** box: give the parts shop or mechanic your VIN (on the registration
    document) for the exact part number, buy from any shop you trust; tires: copy the size from the sidewall. We say
    we sell nothing and earn nothing from these brands. (The first version opened RockAuto / eMAG / Autodoc
    searches: removed, see git history of `src/core/parts/shops.ts` if ever wanted again.)
  - Screens: `/parts` (car hero, gearbox chips, 2-column category grid, trust card), `/parts/[category]` (purpose
    chips, brands budget → premium, fitting advice, "getting the exact part", notes). Picker reuse: `/add/model?for=parts`
    (garage cars + last car as quick picks; "Not sure" engine on a petrol/diesel model → fuel question; nothing is
    saved to the garage). Entry points: car report **Parts for this car**, Diagnose **Parts for my car** (opens the
    last car, or the picker). `AppText raw` keeps brand names untranslated.
  - Analytics: `parts_viewed` (category only).
  - Checked in a browser: EV (Tesla), hybrid (Prius: no "Not sure" gearbox), diesel (Golf, Logan), saved car, RO + EN,
    light + dark, iPhone SE width.

### Session 2026-11-17
- **Phone-test fixes 1–4** done (see above). Network errors are friendly and translated (were "Failed to fetch").
- **Listing check from screenshots, VIN from a photo, similar listings from a screenshot** (mock until the server is
  live). Temporary images go to a cache folder and are deleted after reading.
- **Field-based warning signs** (`data/listing_red_flags.json` → `field_flags`): asking price far below the similar
  listings (< 75% of the fitted price), mileage not stated. Listing card, verdict and compare share
  `listingFlagsForCar`.
- **Eval light §16.1** (`npm run eval:vehicle` → `docs/eval-vehicle.md`): 41 popular US models by VIN, **41/41 OK**.
  Fixed: Silverado/Sierra 1500 lost 10 of 12 recalls and all 800 complaints (load class now in the model name);
  Mercedes ("C-Class" + "C300") and Lexus ("ES" + "350") recalls are now found. 20 Deno function tests pass.
- **Analytics**: typed §14 events, PostHog (EU, no autocapture/replay/person profiles), off without a key,
  console-only in dev, user switch in Settings, reset on "Delete all my data".
- **Night look** extended to paywall, Diagnose, Learn, share card (our own line-art car by body type).
- **Romanian complete**: 1,090 Diagnose texts, 1,264 model-page texts, 76 repair-cost names, error messages; tests
  fail on any missing string. Romanian number/price format.
- **Release prep**: `eas.json` (development/preview/production), export-compliance flag, `docs/store-listing.md`
  (name/subtitle/description/keywords/privacy label/review notes/screenshot plan, Romanian page),
  `docs/legal/privacy-policy.md` and `docs/legal/terms-of-use.md` drafts (owner fills brackets, has them checked,
  hosts them).
- **Design round 2**: `RoadProgress`, `VinScanDemo`, `WalkaroundMap` (top view built from plain shapes, no SVG),
  `GlanceTiles`, garage `NextStep` + `answerSummaries`/`checklistProgress` (tested), `VerdictSignal reveal`.
  Also fixed "12 rechemares" (recall plural) and an untranslated photo-permission message.
- **Phone-test fixes (2026-11-18)**: colored answer bar, Next item after Problem/Not sure, keyboards close on Enter
  everywhere (`TextField` defaults, `KeyboardDone` bar for number pads, `keyboardDismissMode="on-drag"`),
  `useKeyboardShown` hides bottom bars while typing and scrolls the field into view (inspection, car report).
- **Bug hunt** (browser click-through of every flow, EN + RO, light + dark, iPhone SE size; code review):
  - **Crash**: picking a year in "US car not in our list?" crashed (FlatList numColumns change). Fixed.
  - Notes typed in the inspection were lost when tapping Next with the keyboard open. Fixed.
  - Section chips 36 pt → 44 pt; filter chips fit on one line; engine chips 44 pt.
  - Low-coverage reason said "finish more checks for a verdict" next to a "Possible scam" verdict. Fixed.
  - Garage counted "Keep checking" as a verdict; compare said "Below typical" for "Far below". Fixed.
  - Untranslated bits in Romanian (asking price, seller type, recall counts, copy alerts, "now"). Fixed.
  - Huge headlines capped at 1.3× system text size so large text can't break layouts.
  - Checked: iOS bundle exports, `tsc`, 370 Jest + 20 Deno tests, lint (0 errors), expo-doctor 20/20.

### Session 2026-11-16 (later)
- **Backend written, ready to deploy** (`supabase/`, README "Backend"): migration (usage counters, cache, RLS),
  functions `vehicle`, `photo-check` (§7.2 prompt, allowed findings, retry, refund on unusable photo), `listing-check`
  (screenshots = Premium, VIN photo = free with a daily cap, contacts scrubbed), `quota` (status, delete data).
  30-day pass expiry is computed from RevenueCat purchase dates (stacked passes add up), so no `passes` table.
  20 Deno tests. The app's live clients (anonymous Supabase sign-in, friendly errors, paywall on HTTP 402) are wired;
  they switch on when `.env.local` has the Supabase URL + anon key.
- **English + Romanian** (CLAUDE.md scope change §6): gettext-style `tr()`; English text is the key, Romanian in
  `src/core/i18n/ro.json` (UI, 638 strings) and `data/i18n/ro.json` (checklist, listing warning signs, Learn guides).
  The phone's language picks it; Settings → Language switches. `npm run i18n` lists gaps; Jest fails on any missing
  string. Listing check now matches Romanian OLX/Autovit phrases with or without diacritics.
- App icon + splash (white car with a green check on blue).

**Round 11 (2026-12-24, owner: "one more round with 100 critics for absolutely everything, then we test, set up the accounts
and launch"):** the critics (played by Claude) went where round 10 didn't: the real server code, launch rules, facts.
- **NHTSA (US cars), found by running the real server code:**
  - Complaints of a popular car take NHTSA 12 to 25 s, every time, and we gave up after 10 s: most popular cars showed
    "Couldn't load". They now load on their own (`complaintsAsk` → `getComplaints`, `hooks/useComplaints.ts`); the rest of the
    report shows in 2 to 5 s. They are saved with the car, and kept 7 days on the server.
  - NHTSA files pickups by cab ("F-150 SUPER CREW"), some BMWs as "3 SERIES", Audis as "AUDI A4", heavy Fords as "F-250 SD":
    a 2015 F-150 showed **0 complaints instead of 1,425**. `nameFamily` / `namesToAsk` in `core/vehicle/nhtsa.ts` ask under every
    name of the car, never another model's (Evoque isn't Range Rover). 41/41 cars OK (`npm run eval:vehicle`).
  - Its model lists send only 10 names unless asked for more (`max=1000`): Honda 2018 had no CR-V.
- **Server:** new Supabase projects give nobody rights on new tables, not even the service role: the migration grants them now
  (tested on a real Postgres set up like a new project; app users blocked everywhere). Old lookups are really deleted after
  7 days. New ceiling `FREE_AI_CHECKS_PER_DAY` (1000, all free users together) against a runaway AI bill. Without its database
  the AI stays off, and "delete my data" never claims success. Works with Supabase's new key names (`_shared/keys.ts`).
- **App Store rules:** the app names the AI company and asks before the first picture is sent (guideline 5.1.2(i),
  `features/ai/askAi.ts`; Settings → AI photo checks). Usage stats are off in the EU / UK until switched on. Privacy, terms and
  support links appear once their pages exist. **`npm run release-check`** lists what is missing for the store build, and a
  production build on Expo stops while something is.
- **Cars:** 173 engines added to 86 popular pages that only offered a few (Golf 4 1.4, Passat B5 1.6, A4 B6 2.4, E500...): the
  oldest pages had holes, the newer ones didn't. AI-drafted like the rest: **mechanic review**. "octavia 1" finds the 1st gen.
- **Codes:** 195 → 376 (other bank, sensor, cylinder or signal of the same families), in Romanian too.
- **Small:** welcome headline ran off a 320 pt screen in Romanian; an unknown link opened Expo's own page (now the garage);
  a price of 0 is no price; "a noise in reverse" offers the gearbox first; checks keep their order if complaints arrive
  during an inspection; the car search is 3.5 times faster (same results on 928 searches), and finds "demio 2012".
- **Checked:** 114 walks, the 34 fault flows in EN + RO on a 320 pt screen, 8 rounds of random tapping, screen-reader names on
  every page, the live mode against the real server code (working, down, garbage answers, lost account). Purchases, the real AI
  and a real phone are **not** tested: they need the accounts.

**Round 12 (2026-12-24, owner: "150 critics check my app before launch"):** the critics are played by Claude and helper agents,
not real people. Helpers only look; every report is checked before a fix, and every fix has a test.

| Critics | Who | State |
|---|---|---|
| 1-25 | Buyers | ✅ done, fixed |
| 26-60 | Private sellers and dealers | ✅ done, fixed |
| 61-75 | Owners with a fault | ✅ done, fixed |
| 76-90 | First impression and looks | ✅ done, fixed |
| 91-105 | People who break things | ✅ done, fixed |
| 106-125 | Launch: hacker, AI bill, Apple, privacy, refund, slow server, free plan | ✅ done, fixed |
| 126-145 | Car specialists (2 web sources per fact) | ✅ done, fixed; open points: `docs/mechanic-review-open-questions.md` |
| 146-150 | Language | ✅ done, fixed |

All 150 are done. **Final run on the finished code (2026-12-24):** 115 earlier walks (p30 fails on purpose), 723 random taps with 0 errors, every page
in 8 sizes/languages, the live server incl. down, slow, garbage and lost account, types, lint, all tests, iOS bundle. Not testable here: a real
iPhone (camera, VoiceOver, share sheet, a call in between), real purchases, the real AI. What they found and what changed:

- **Server (found by running the real server code against the real NHTSA):** a hiccup at NHTSA was kept for a week for everybody (a 5-star
  Civic shown as "Not rated", F-150 complaints asked under the wrong names, 31 makes missing from a year). Now `incomplete` / `partial`
  mark what is missing, the page says so, and only full answers are kept. A made-up model name could leave "0 complaints" in another car's
  place. The saved lookups are capped at 20,000.
- **Premium:** someone who bought the 30-day pass and later the yearly plan lost Premium (RevenueCat keeps naming the pass, which "never
  ends"): subscriptions are read from their own list now. RevenueCat refusing to answer switched the ceiling for free AI checks off;
  `FREE_AI_CHECKS_PER_DAY=0` meant 1000, now it means none.
- **Free plan:** opening the checklist and answering nothing no longer uses up the month's check; a car added by mistake gives it back when
  it's deleted; a car checked with Premium can be finished after the pass ends (`src/db/freeChecks.ts`).
- **Diagnose, safety:** smoke or fire in the car, a flickering oil light, a battery light while driving, a flat tire, dead brake lights, a
  hybrid fault, a stuck gas pedal and a loose wheel said "usually OK for short trips" or found nothing: all say stop now. New symptoms: smoke
  or fire, gas pedal, wrong fuel (37). "Stop at once if…" is a red list of its own (`stop_if`), what to do comes before the causes, and a full
  soot filter has its own line (`advice`). Home checks at a hot or running engine are gone. 4 new codes (P0218, P0638, P0A93, P2A00: 380);
  codes are read as people type them; B2, C2, U2 and P30-P33 belong to the maker.
- **Money:** "The asking price fits" in green on a car the app calls a scam or "Walk away" (it looked at the saved verdict, not the current
  one), and with no profit at all. "Not sold after all" asks first, and a price still being typed can't bring the sale back. Costs keep their
  cents. The garage shows the last 12 months, so December isn't gone on January 1.
- **The ad for a car you sell** no longer says "timing belt changed" for engines with a chain, contradicts itself, or names three engines. The
  owner's own notes about a problem go along. Flood, frame and title problems are "Tell every buyer", never "sort before anyone sees it".
- **Selling papers (official texts read 2026-12-24):** Romania: the buyer must have no unpaid local taxes either, or the sale is void (Codul de
  procedură fiscală art. 159); the price is in lei. UK: what to do with the log book when the car goes abroad. Everywhere: money before papers;
  US: fake cashier's checks.
- **For the mechanic's list:** P0016-P0019 (keep driving or not: sources disagree), soot-filter advice, "broken timing belt: don't keep trying".
  Not written, no official page found: taking a car sold abroad off the Romanian register.
- **Buyers:** real ads are read as people write them ("no accidents", "tax write off", German and Romanian phrases, an Arabic ad says "we can't
  read this"); a VIN names the car outside the US for many more makes; a BMW 330i or F-150 XLT is found by its everyday name; the suggested
  offer never goes under a fair price without a reason; several unchecked critical points say "mechanic first".
- **EU recalls:** "Peugeot 2008" was read as the year 2008 (a 2013 208 showed 14 recalls of later cars); Takata airbags were hidden from petrol
  Audis, BMWs and Hondas; 204 alerts about one fuel were shown to all. Corrections with their proof: `scripts/europe/corrections.py`, applied by
  `recalls.py`. The official Romanian text said an airbag is "installed" when it goes off: corrected.
- **Car facts** (`scripts/catalog/critics_2026_12.py`, run last, sources named inside; tests `carFacts.test.ts`): belts on chain engines and
  belts nobody mentioned (24 pages), the dry DSG on 2.0 engines (24 pages), CVTs, a "rotary shifter" recall that never was, 20 missing faults
  and recalls (BMW EGR fire, Hyundai/Kia ABS fire and theft, Mercedes balance shaft and subframe, Jeep and Ford roll-away…), BMW 128i/135i to
  2013. "Very reliable" and "very safe" are gone. A page with two generations of one name (RS4 B7/B8) opens the one that was picked.
- **Checks fit the car** (`by_fuel` in `inspection_checklist.json`, `itemFor`): no oil, belts or spark plugs on an electric car, no charging
  check on a hybrid without a plug. New check "No tire bulges, no cracked wheels" (55 → 56 checks). A damp carpet or a missing battery report
  no longer adds $3,000-20,000 to the repairs. Causes are priced as themselves (a solenoid isn't a new gearbox): 5 new price ranges.
- **Breaking things** (`src/appBreaks.test.tsx`): a double tap on an answer erased it; a save that fails (full phone) says so; a failed read
  isn't an empty garage; photos the AI never saw say so and can be checked later; a half-typed note or price survives a phone call; a wrong
  clock can't block the AI photos; Arabic, Persian and Hindi digits work.
- **Looks and VoiceOver** (`src/appVoiceOver.test.tsx`): the 4:5 share card lost its disclaimer, "Free check" and the app's name for every car;
  its texts have a fixed size now and `crawl.js` measures it. Settings' switches, recall details, off-screen checks and the garage's buttons
  read correctly; results are announced. Large text: answers, Diagnose tiles, welcome. One name per thing: "ad" (not "listing") for the ad being
  checked, "MOT" in the UK. "Page not found" has a way to the garage; "Open Settings" when the camera is off.
- **Language:** Romanian safety texts that said the opposite ("don't drive" + "take the car to be checked"; the AI's confidence upside down);
  "de" from 20 up (`{total:de}` in a translation); British papers and MOT (a V5C has no mileage), American words on the selling plan; the
  longest warnings are half as long. No promises: safety praise is gone from the model pages, "usually free" for recalls (US law covers about 15
  years), Premium says "up to 60 AI photos a day", our ad says "my own check, not a mechanic's". A fuel leak has no home check. Two plain scam
  ads ("bank transfer in advance", "mașina se află în depozit") had no warning.
- **Owner's answers (2026-12-25):** no more "in 15 minutes" (welcome, garage, store text: "step by step"). **Icon: number 2** (half rusty, half
  clean), now in `assets/`. **Name:** Rust or Trust is fine, but with "car" in it so people find it by chance. ✅ Owner said yes: store name **"Rust or
  Trust: Used Car Check"** (29 of 30 characters; Romanian page: "Rust or Trust: Verifica masina", without diacritics, owner's choice), "Rust or Trust" under the icon. It's
  everywhere now (`src/core/appName.ts`, app.json, share card, permission texts, legal and store texts). The internal name (slug) changed too,
  so Expo Go starts with an empty garage once. Bundle ID, with the owner's accounts: suggested `com.rustortrust.app` (can't change later). Looked up again 2026-12-25: no app of that name in the US and UK stores ("rust" alone
  finds only the video game), .com and .app free. **No mechanic:** the owner knows none; open points take the careful side (section 11 of
  `critics_2026_12.py`), and no text may say a mechanic checked the data.
- **Slow server:** after 8 seconds the VIN lookup offers "Pick make and model instead" (it could spin for a minute).
- **For the RevenueCat step:** after "Delete all my data" the pass belongs to the old anonymous account: say so there, and make "Restore
  purchases" bring it back. Also switch on Apple's server notifications in RevenueCat, or a refunded pass keeps working (README "Backend").

## What exists today

**"Night road" look (2026-11-17, owner asked for a more distinctive, attractive design)**
- Our own **line-art car drawings** (sedan, hatchback, SUV, pickup, coupe, van): `assets/source/cars/*.svg`, rendered to
  PNG (1x/2x/3x) and tinted at runtime (`CarArt`). Body type from vPIC body class or our model database (`bodyKind`,
  tested). Also the planned silhouette for the share card (§13).
- **Night panels** (`NightPanel`, tokens `night`, `onNight`, `lane` = road-paint yellow) for hero areas only: welcome
  screen, Garage, Check tab, car report header. `RoadScene`: animated road (oncoming traffic, lane marks); still when
  Reduce Motion is on. Yellow `road` button only on night panels. Signal colors unchanged.
- Welcome: huge headline with the last word in yellow (works in Romanian too). Garage empty state: "How it works" in 3
  steps. Check tab: VIN-first hero with the two VIN spots marked on the drawing. Tab bar: night Check button.
- Browser preview fixed (web only: SQLite worker warm-up, no exclusive transactions on web).
- Not restyled yet: inspection, verdict, paywall, Diagnose, Learn, Settings (next, after the owner likes the direction).


**From the earlier sessions (edumaf/car_repair#1, #2):** Expo SDK 58 app; VIN scan/typing; NHTSA lookup (dev-only
direct mode); report; guided inspection with notes, photos and AI-suggestion chips (samples); verdict engine (§8) with
questions and a 2-tone script; offline listing check; garage list. See git history for details.

**Model database & Diagnose (this session)**
- **Data** (all AI-drafted, validated by tests, **must be reviewed by a mechanic**):
  - `data/models/*.json`: **213 model generations, 923 known problems** (VW/Skoda/Seat/Audi 51, Dacia/Renault/
    Peugeot/Citroën/Opel 44, Ford/BMW/Mercedes/Fiat/Volvo 46, Toyota/Honda/Nissan/Mazda/Hyundai/Kia/Mitsubishi/
    Suzuki/Subaru/Chevrolet/Jeep/Tesla 72). Each: engines, strengths, problems by engine/years (signs, what to check,
    severity, frequency, repair-cost link), buying tips, VIN hints.
  - `data/obd_codes.json`: **195 generic OBD-II codes** with drive/stop advice and causes (most likely first).
  - `data/symptoms.json`: **26 symptom flows, 88 outcomes** (warning lights, noises, shaking, smoke/smells, leaks,
    starting, driving, gearbox, A/C and electrics).
  - `data/repair_costs.json`: 20 more ranges (injectors, DSG mechatronic, EGR, dual-mass flywheel, AdBlue…).
  - Validation (`knowledgeSchema.ts`): ids, engines, years, repair-cost and complaint-group references, symptom flows
    (no dead ends, no loops, every outcome reachable), safety (urgent outcomes always say "see a mechanic").
- **Cars from any country:** "Pick make and model" (our list: make → generation → engine → year). A VIN NHTSA doesn't
  know (European cars) goes straight there, pre-filled from the VIN (manufacturer code; VW-group model code + year, so
  a Romanian Golf 6 VIN becomes "Golf Mk6, 2011"). "My car isn't listed" → free entry. US cars matched by NHTSA are
  linked to our model automatically when it's unambiguous.
- **Report:** "About this model" card (engine picker, strengths, common problems for that engine/year with signs and
  what to check, buying tips). Non-US cars: clear "official recall data not available for this market" + links to
  **GOV.UK MOT history** (UK). (The RAR link for Romania was removed on 2026-12-22, owner decision.)
- **Inspection:** the model's problem areas are pushed first, and each matching check shows a "Known for this model"
  box (e.g. the timing-chain cold-start check on a 1.4 TSI).
- **Diagnose tab** (new, between Garage and Check): search codes (by code or words; manufacturer-specific codes get an
  honest explanation), code page (drive/stop banner, causes most-likely-first, what to try yourself, US cost range in
  the US), symptom flows (questions → urgency, causes, "see a mechanic if").
- **Region** (Settings, detected from the phone): km/mi, which history links appear, and **US repair prices only in
  the US** (elsewhere severity only, per the brief).
- Database migration 3: `cars.model_id`, `engine_id`, `mileage_unit`.

**Price check, compare, onboarding, paywall, share, Learn (2026-11-17, later)**
- **Price check** (`src/core/price/priceCheck.ts`, tested): the user adds similar listings; ≥ 3 with mileage →
  least-squares fit, fair range (± max(residual SD, 5%)), below/within/above; fewer → min/median/max. Feeds the
  verdict (above → Negotiate) and floors the suggested offer. Links to KBB/Edmunds (US), Autovit/OLX (RO), Auto
  Trader (UK), mobile.de (EU). Prices shown in the region's currency (€ for Romania).
- **Garage:** status filters; **compare 2–3 cars** side by side (verdict, repairs, price, price vs similar, mileage,
  engine, recalls, known problem areas).
- **Welcome** (§11): one screen, no questions. **Buying / Selling** switch on top of the Garage and Check.
- **Paywall** (§9): pass pre-selected, headline for buying or selling, restore, close. Purchases are
  **simulated** until RevenueCat + dev build (Settings → Developer → Simulate Premium).
- **Free limits (local until /quota exists):** 1 inspected car, 10 AI photo checks, price check and compare are
  Premium; paywall once after the first vehicle report.
- **Share card** (§13): story/post, generic silhouette, verdict, 3 facts, "Free check" mark for free users; no VIN,
  plate, price or photos.
- **Learn:** 8 offline guides in `content/learn.json` (tire date, coin tread test, PPI, papers incl. Romania, scams,
  test drive, OBD2 reader, warning lights).
- **Settings:** Premium status, restore, **delete all my data**, region, dev toggles (simulate Premium, show
  onboarding again).

**Quality gates:** `tsc` clean · **291 Jest tests** + 20 Deno tests pass · `expo lint` clean · `expo-doctor` 20/20 · iOS bundle
exports. Clicked through in a browser: Romanian Golf 6 VIN → engine → report with model card and RAR link → inspection
with "Known for this model" → Diagnose: P0301, "shakes at idle" flow, manufacturer code P1234.

## Decisions made
- **Free plan = one car a month** (owner, 2026-12-24; was one car, once): every calendar month one full check with 10 AI photo
  checks, and 10 VIN photos (was 10 a day). A car that had its free check stays free. `core/limits.ts` decides what the app
  offers, `consume_check` in the migration counts on the server (per month for free, per day for Premium). The payment page says
  which car had this month's check and when the next one is. Premium and prices unchanged. Why: people check a car a few times
  a year, so a free check next month is a reason to keep the app. If it doesn't work out: `FREE_PER_MONTH` + the texts.

- Plain SQL; seed/knowledge data read straight from bundled JSON (validated by tests and at dev startup).
- Dev-only direct NHTSA mode; release builds can't use it (§2.8).
- **No paid VIN decoder** (owner agreed): outside the US the user confirms make/model/engine; free VIN hints pre-fill.
- Model data is split per make group (`data/models/*.json`) instead of one huge `models.json`; a test checks every file
  is loaded.
- VIN model codes and years are only hints: the user always confirms.
- Repair costs are US ranges: shown only when the region is the US. Romanian (RON) costs need a reviewed price list.
- `ProgressRing` (§12) still waits for `react-native-svg` (not in §3). **Owner: OK to add it? (works in Expo Go)**
- **Night-road look** (owner liked it): line-art cars are our own SVGs rendered to PNG and tinted (no new dependency);
  night panels only in hero areas; signal colors unchanged.
- **Field-based listing flags** live in `data/listing_red_flags.json` (`field_flags`), so texts stay in reviewed data.
- **Analytics** is opt-out (Settings switch), anonymous, never identifies a person; off until the key exists.
  Owner/lawyer to confirm opt-out vs opt-in for EU users when writing the privacy policy.
- RevenueCat wiring and the pass-expiry reminder wait for the owner's RevenueCat project (can't be tested without it);
  Crystal Check's working RevenueCat module should be reused then.
- `expo-dev-client` is **not** installed yet: installing it makes `npx expo start` default to dev-build mode instead of
  Expo Go. Install it in the dev-build session and use `npx expo start --go` for Expo Go after that.

## Things learned about NHTSA

- "No results" comes back as HTTP 400 with a normal body (handled). 2015 F-150 has 0 complaints in the API.
- vPIC decodes European VINs to the make at most (Dacia/Skoda: "manufacturer not registered"), so non-US cars use our
  model list.
- vPIC puts the pickup load class in `Series` ("Silverado" + "1500"); NHTSA records say "SILVERADO 1500". Mercedes
  decodes as "C-Class" + trim "C300-4M" but recalls are filed under "C300"; Lexus as "ES" + "350" vs "ES350"/"ES 350".
  All handled; re-run `npm run eval:vehicle` after any change to the lookup.

## Owner actions (open)

1. **Phone test T** (PRs #7 + #8 together), then merge **#7 first**, then set #8's base to `main` and merge #8. Skim the
   car data when you can: `data/catalog.json` names, `scripts/catalog/engines*.py` / `engine_years.py`, and the new
   generations in `docs/mechanic-review-newer-cars.md` (AI-drafted engines, years and problems).
2. **Supabase project** for this app (separate from Crystal Check) → then I deploy the backend step by step. Needs an
   **AI key** (Anthropic or Gemini) as a Supabase secret. Never paste keys in the chat.
3. **RevenueCat + App Store Connect**: products `car_hunt_pass_30d` ($14.99 non-renewing) and `pro_annual` ($39.99),
   trial yes/no; Apple Developer account in good standing.
4. **Expo account** (for EAS builds) → dev build on the iPhone.
5. **App name:** ✅ Rust or Trust. **Bundle ID** (§18.1): with the Apple account, suggested `com.rustortrust.app`.
   **App icon:** ✅ number 2 (2026-12-25).
6. **Privacy policy + terms**: fill in the [brackets] in `docs/legal/*.md`, have them checked, publish them (e.g. GitHub
   Pages), send me the URLs + a **support email**.
7. **PostHog** (optional): EU project key, if you want analytics at launch.
8. **Mechanic review** of `data/models/*.json` (start with the sweep pages in `docs/mechanic-review-newer-cars.md`), `obd_codes.json`, `symptoms.json`, `repair_costs.json`,
   `listing_red_flags.json`, **`parts.json`** (brands, tiers, "fitted by a mechanic" advice, RAR note) (start with
   Logan, Golf, Octavia, Astra, Focus, Passat, Duster).
9. **Review the Romanian texts** (when Romanian matters again): `src/core/i18n/ro.json` (UI) and `data/i18n/ro.json`
   (data, ~2,900 lines); also phone test R6 (parts in Romanian + dark mode).
11. **App name** also goes on the share card (owner wants it nicer, with the name).
10. Employment-contract check; **eval photos** (§16.2, overdue: needed before tuning the AI photo prompt).
12. **Selling papers (Romania):** nobody available to check the list. When the owner next has something to do at the local tax
    office, ask there; until then it stays "general guidance" (car for sale → Selling plan).

## How to test on the phone

Setup (once, on the Windows PC):
```
cd F:\projects\car_repair
git fetch
git checkout main
git pull
npm install
npx expo start --clear
```
Scan the QR code with the iPhone camera → opens in **Expo Go**. If the app was open before, shake the phone → Reload.

All tests A–R below passed on 2026-12-20 (R6 skipped). **T** (2026-12-21) is open; it covers S. Keep them as a regression list after big changes.

Each test: what to do → what you should see. Report anything different (a screenshot helps).

**A. First launch (onboarding)** — if the app opens straight to the Garage: Settings → Developer → Show the welcome
again.
1. Welcome screen: "Don't buy a lemon." (or Romanian "Nu cumpăra o rablă." if the phone is in Romanian) → Get started.
2. You land in the Garage, with **Buying / Selling** on top.

**B. Language**
1. Settings → **Language → Română**: the whole app redraws in Romanian and you stay in Settings.
2. Tabs read Garaj · Diagnoză · Verifică · Învață · Setări. Switch back to English: everything is English again.
3. Close and reopen the app: the language you chose is kept.

**C. Region** — Settings → Your region: Romania (or the phone's country). Data source: **Real NHTSA (dev)**.

**D. US car by VIN** — Check → Type the VIN → `1N4AL3AP4DC900001` (sample Nissan Altima; with "Sample cars"
data source) or any real US VIN → Look it up → add a price and mileage → Save. You should see recalls, owner-complaint
bars, crash rating. The **paywall** appears once after the first report: close it with ✕.

**E. European car by VIN** — Check → Type the VIN of a car on the street (VW/Skoda/Dacia) or `WVWZZZ1KZBW123456`.
A check-digit warning is normal for EU cars → Look it up → the app asks to confirm make/model (pre-filled) and the
engine → Save. Report shows **About this model** (tap a problem: signs + what to check).

**F. Pick make and model** — Check → Pick make and model → Dacia → Duster → engine → year → Save.

**G. Inspection** — on a car: Start the inspection → answer a few items (Looks OK / Problem / Not sure / Skip), add a
note, take a photo of a tire (AI result is a **sample** until the backend is live) → Confirm or Dismiss the AI chip.
"Under the hood" shows a blue **Known for this model** box for model-database cars. Then **See the verdict**: headline,
"Why", questions for the seller, negotiation script (Friendly / Firm, Copy).

**H. Ad check** — on a car report, paste:
`Vând urgent, plată în avans, livrare prin curier. Fără acte, km necunoscuți.` → Check the ad →
**Possible scam** with several warnings, in Romanian if the app is in Romanian. Also try English:
`wire transfer only, car is in storage` → Possible scam.

**I. Diagnose tab** — search `P0301` → causes, "Try yourself", urgency banner. Search `P1234` → "manufacturer-specific".
Pick **Engine shakes or runs rough at idle** → answer the questions → an outcome with likely causes.
Type a word (`shakes`) → matching symptoms appear above the codes. In Romanian everything is Romanian (try `rateu`).

**J. Premium features** — Settings → Developer → **Simulate Premium** on. Then: car → **Price check** (add 3 similar
listings with price + mileage → fair range), Garage → **Compare cars** (pick 2), verdict → **Share card**
(Story / Post → share sheet opens).

**K. Learn** — open 2 guides; in Romanian they should be fully Romanian.

**L. App icon + delete data** — home screen icon is Expo Go's (the real icon shows only in a dev/store build: OK).
Settings → **Delete all my data** → confirm → back to onboarding, garage empty.

**M. VIN photo** — Check → **Take a photo of the VIN** → Take a photo (or Choose from photos) → the VIN screen opens
pre-filled with an orange "Sample VIN" note (real reading needs the server) → Look it up.

**N. Listing screenshots** — Settings → Developer → Simulate Premium on → car report → Ad check → **Read it from
screenshots** → pick 1–3 screenshots → sample text appears for review → Check the ad.

**O. Price far below** — Price check on a car asking much less than 3 similar listings (e.g. asking 6,500 vs listings
9,800 / 10,400 / 9,200 with mileage) → orange **"Far below typical"** with a question to ask; the verdict and Compare
show it too.

**P. Looks** — welcome, Garage, Check, car report header, paywall, Diagnose, Learn, share card: night panels with
line-art cars and moving road (still when iPhone Settings → Accessibility → Reduce Motion is on). Try dark mode.

**Q. Design round 2** — Garage: each car has one action at the bottom (Start /
Continue with a progress bar / See the verdict); the yellow **Continue** button reopens the inspection you were doing.
Car report: tap a tile (e.g. **Known problems**) → it scrolls to that section. Inspection: the small car top-right
lights up the part you're checking (papers, body, wheels, bonnet, cabin…). Verdict: the lamps sweep, then stop on
the verdict.

**T. Interface pass + final sweep** (PRs #7 + #8, updated 2026-12-24; covers test S below). Setup on the PC:
`git fetch`, `git checkout claude/nice-davinci-o4z8bu`, `git pull`, `npm install`, `npx expo start --clear`, then close
Expo Go fully on the phone and scan the QR code.
0. **New on 2026-12-22, for dealers, sellers and the curious:**
   a. Settings → Developer → **Show the welcome again** → one screen → Get started → the Garage, with **Buying / Selling** on top.
   b. On **Buying**: add a car with an asking price → **Quick check** → answer the 10 checks, one with Problem → See the verdict.
   c. The car, at the bottom → **Buying it to resell?** → fill "I can sell it for" and "The profit I want" → the most you can pay. Add a
      cost. **I bought it** → price and day → Save. Garage: the car is now on **Selling**, with the money in stock. Then
      **I sold it** → the profit.
   d. On **Selling**: add your own car → **Get it ready to sell** → quick check → the plan: what to sort, papers (tick one,
      close the app, open it: still ticked), **Copy the ad** → paste it in Notes.
   e. Check → **Look up a model** → `golf 7` → problems, recalls, yearly test. Nothing is added to the garage.
   f. The car → tap the small **camera** on the car drawing → Take a photo → it shows on the car's page and in the Garage. Tap it
      again → **Remove the photo** → the drawing is back.
   g. Check → **Check an ad** → paste `Golf 6 2.0 TDI, 198.000 km, 4.900 euro, fără accidente din câte știu, trimiteți avans` → **Check the
      ad** → two warning signs, the price and mileage → **Add this car** → pick it: price and mileage are already filled in.
   h. Diagnose → type what you'd say, e.g. `masina nu porneste` or `scartaie la frane` → the right symptom is first.
   i. **New on 2026-12-24:** in an inspection tap **Problem** twice, quickly → it stays chosen. Turn on airplane mode, take a photo of a check →
      it says the AI hasn't looked at it yet; airplane mode off → **Check with AI now**.
   j. A checked car → verdict → **Share card** → **Post 4:5** → everything is on the picture, down to "Rust or Trust" at the bottom.
1. **Garage:** "Your list" on Buying, "Your cars" on Selling (no capitals anywhere except the welcome screen). The car you last
   answered checks on is first. The yellow **Continue** button reopens it; its card shows the gauge without a second
   "Continue". With Premium off, **Compare cars** shows a lock.
2. **Check tab:** "Start with the VIN"; under the yellow Scan button, **Type it** and **Take a photo** side by side.
   "No VIN yet?" lists Pick make and model and the US list.
3. **Cars:** Check → Pick make and model → type `bmw e36` right away → BMW 3 Series · E36 → Not sure → 1996: the panel
   shows no fuel, the button says **Pick the fuel first** → Gas → Save. Again, type `duster` → 2024–now → Hybrid → 2025:
   the report says **Too new for known problems**. Type `zzzz` → "No car matches" and **My car isn't listed**. Look up your
   own car and a few you know well: right years, right engines, believable problems?
4. **Car report** (sample Altima `1N4AL3AP4DC900001`, test S): the 4 lamps flash on at opening, then only the ones with
   something stay lit; tap a lamp → its section. VIN on one line. Chips **+ Asking price / + Mileage / + Seller**, then
   Price, Parts, Ad, Verdict. Recalls say what is wrong (not "Nissan is recalling…").
5. **Inspection + verdict:** tap **Looks OK** and **Next item** quickly 10 times: all 10 are kept (All checks). Answer one
   **Problem**. Verdict: traffic light on a dark panel with the gauge, "Why", a real question for the seller for each
   problem, **Negotiation script**, **Decided?** with 3 chips, Share card, "Back to the checklist" as a link. Then the
   car → Ad → paste `Car is in storage, payment by wire transfer` → Check the ad → the verdict is **Possible
   scam** and there is no script. On another car, answer the check **VIN matches everywhere** with **Problem** → the
   verdict is **Walk away** with **How to say no**.
6. **Diagnose:** a grid of 9 lamps; tap **Noises** → the list below changes. Warning lights shows the code-reader tip.
   Search `P0301` → causes with the small "Most likely" gauge; "Try yourself" in black text with a tool icon.
7. **Premium tools:** Settings → Developer → Simulate Premium on. Garage → Compare cars → pick 2 → both fit, no sideways
   scrolling. A car → Price → sections Fair price, Find similar cars, Similar listings.
8. **Parts:** Diagnose → Parts for my car: tags in normal letters ("Mechanic fits", "Garage job"), title fits.
9. **Romanian + dark:** Settings → Română, iPhone in dark mode: garage, Duster report ("generația a 2-a", power in
   "CP"), Diagnose, verdict all Romanian; the switch says **Cumpăr / Vând**; panels have a faint edge; section icons visible. Back to English + light.
10. **Large text:** iPhone Settings → Display & Brightness → Text Size bigger: garage, report lamps, buttons and Compare
    still readable, nothing cut.

**S. Interface pass** (PR #7, 2026-12-21)
1. Garage → a car → the **car report**: dark panel with 4 lamps that flash on for a moment when the page opens, then
   only the ones with something to show stay lit. Tap a lamp → the page scrolls to that section.
2. Under the panel: **+ Asking price / + Mileage / + Seller** chips (tap one → the form), then 4 lamp buttons
   (Price, Parts, Ad, Verdict). The yellow gauge in the panel fills as you answer checks; tapping it opens the
   inspection.
3. **Verdict** (after some checks): traffic light on a dark panel with the gauge; sections with small lamp heads.
4. **Diagnose** → a code (e.g. P0301): causes show "Most likely / Possible" with a small 3-bar gauge.
5. Check, Learn and Settings rows: small yellow-on-dark icons. Tags read "Major", "Needs proof" (not capitals).
6. Dark mode and light mode both look right.

**R. Parts for each car** (PR #4)
1. Diagnose tab → **Parts for my car** → pick Volkswagen → Golf (Mk6) → 1.6 TDI → 2011 → the parts screen: car at the
   top, Manual / Automatic, a grid of parts. Glow plugs and AdBlue are there (diesel); tap **Manual**: Clutch stays;
   **Automatic**: Clutch disappears.
2. Tap **Suspension** → pick **Sport**: brands from budget to premium; in region Romania an orange **RAR** note.
   Under the brands: a blue **Getting the exact part** box (give your VIN to any parts shop or mechanic). No shop
   button.
3. Tap **Oil & filters**, **Tires** (the box says to copy the tire size from the sidewall). Prices show as €€€ / $$$
   levels, never a price.
4. Back to Diagnose: the card now names the Golf and opens it straight away. On the parts screen, **Change car** →
   pick a Tesla Model 3 → no oil, plugs, timing or clutch; Battery = 12 V only; Oil & filters = cabin filter only.
5. Garage → a saved car → report → **Parts for this car** → its parts. The Manual/Automatic answer is kept.
6. Romanian: everything in Romanian, brand names unchanged. Dark mode looks right.

## Next steps

**With the owner, in this order, one step at a time:**
1. **Phone test T** (PROGRESS above) → merge PR #7, then PR #8 (base changed to `main`).
2. **Supabase:** owner creates the project (supabase.com, region EU) → README "Backend": `supabase login`, `link`,
   `db push` (creates tables, rights and counters), Anonymous sign-ins on, secret `ANTHROPIC_API_KEY` (owner pastes it in the
   dashboard, never in chat), a monthly spending limit on the AI account,
   `functions deploy`, `.env.local` with URL + anon key → app switches to Live → check a real VIN photo, a photo check,
   listing screenshots.
3. **App name + bundle ID** (needed by App Store Connect and RevenueCat).
4. **App Store Connect + RevenueCat:** products `car_hunt_pass_30d` ($14.99 non-renewing) and `pro_annual` ($39.99,
   trial yes/no) → reuse Crystal Check's RevenueCat module (attach `edumaf/crystal_app` read-only) → real purchases,
   restore, pass-expiry reminder; `REVENUECAT_SECRET_KEY` as a Supabase secret.
5. **Expo account** → `eas login` → install `expo-dev-client` → development build on the iPhone → sandbox purchase.
6. Privacy/terms pages + support email → `EXPO_PUBLIC_PRIVACY_URL`, `_TERMS_URL`, `_SUPPORT_EMAIL`; share card with the app
   name; App Store screenshots.
7. `npm run release-check` until everything has a ✓ → production build → TestFlight → submit.

Later: mechanic review (`docs/mechanic-review-newer-cars.md` first), PostHog key (optional), problems for the 145
`not_listed` pages once a mechanic can confirm them, and pages for the 78 models without one, by demand.
