## Reuse inventory

| Item | File paths | What it does | Keep/adapt/drop | Reason |
|---|---|---|---|---|
| Phrase Doctor / Doctora | `src/App.jsx:3785`, `src/App.jsx:9111`, `src/doctoraWin.js`, `src/doctoraXp/flag.js`, `src/content.test.js`, `src/flows.camino-a.test.jsx` | 11 authored awkward phrases with natural, formal, text-message, diagnosis, and skill fields. Grades typed answers, distinguishes wrong from accepted-equivalent answers, and shows a short explanation. First session is capped at four phrases. | Keep/adapt | Strongest direct reuse. Extract content and engine from the monolithic `App.jsx`; replace gamified XP/streak behavior with Learning Brain events. |
| Scene 1 engine | `src/scene1/Scene1Shell.jsx`, `src/scene1/content.js`, `src/scene1/copy.js`, `src/scene1/recorder.js`, `src/scene1/scheduler.js`, `src/scene1/today.js`, `src/scene1/flag.js`, `src/scene1/Scene1Shell.test.jsx` | “En el mercado” scripted speaking flow: five chunks, microphone recording, native-model comparison, retries, variants, scheduling, and local recording storage. | Keep/adapt | Reusable interaction shell and microphone lifecycle. It currently records audio through `MediaRecorder`; it does not use iOS speech-to-text, adaptive conversation, or an LLM. |
| CDMX lease mission | `src/App.jsx:3955`, `src/App.jsx:4106`, `src/App.jsx:3748` | `MISSIONS.lease` covers renting an apartment in CDMX; `duel-renta` covers negotiation; `TODAY_SCENES.landlord` supplies a landlord WhatsApp scene. Related grammar and phrase content covers deposits, aval, register, por/para, and pronouns. | Keep/adapt | Good adult-life material for the brief. Keep the scenario/content, but remove the existing paywall, duel score, and XP framing. |
| Mexican-intermediate path | `src/App.jsx:299`, `src/App.jsx:942`, `src/App.jsx:2701`, `src/App.jsx:3598`, `src/onboarding.js`, `src/firstSession.js`, `src/practiceI18n.js` | 18+ grammar/mexicanismo units, three sections, stories, daily scenes, missions, onboarding levels, replay banks, and explanations. | Keep/adapt | This is the core B1-B2 content inventory. Extract it from `App.jsx`; prioritize Bajío/natural Mexican usage and reduce generic progression and gamification. |
| Content files and media | `src/App.jsx`, `src/scene1/content.js`, `src/scene1/copy.js`, `public/lectura/story-*/MANIFEST.md`, `public/lectura/story-*/CAST.md`, `public/audio/*`, `tools/audio/*` | Most curriculum is inline in `App.jsx`; Scene 1 is modular. Story directories contain manifests/cast notes, while media assets have been removed. Audio tooling documents Kokoro/Piper generation and licensing limitations. | Keep/adapt | Preserve written content and provenance notes. Move curriculum into domain files and treat removed media as unavailable until deliberately reintroduced. |
| Persistence/schema | `src/schema.js`, `src/schema.test.js`, `src/App.jsx:991`, `src/App.jsx:4914`, `src/App.jsx:5030` | `contentVersion = 2`, progress validation, live-session validation, local save migration, and resilient boot behavior. App progress uses `localStorage` through a small storage wrapper. | Adapt | Useful migration/boot guards, but the schema is an untyped JSON blob. Phase 1 needs explicit IndexedDB stores for learner profile, sessions, vocabulary, mistakes, FSRS cards, cached fallback content, and export metadata. |
| Learning and review logic | `src/App.jsx:1060`, `src/App.jsx:1092`, `src/App.jsx:5806`, `src/replayBank.js`, `src/flashDeck.js`, `src/flashDeck.test.js` | Skill classification, answer diagnosis, SM-2 scheduling, weak-skill counts, replay banks, and flashcard decks. | Adapt | Reuse skill labels, diagnosis concepts, and replay selection. Replace SM-2 with FSRS and add recognition-vs-active evidence plus recurring-mistake records. |
| Existing tests and harness | `package.json`, `vite.config.js`, `src/flowsHarness.jsx`, `src/content.test.js`, `src/schema.test.js`, `src/scene1/*.test.*`, `src/flows.*.test.jsx` | Node-based pure-function tests plus Vitest/Testing Library/jsdom component and flow tests. `content.test.js` validates units, stories, missions, Phrase Doctor, and build/config invariants. | Keep/adapt | The repository already has good deterministic fixtures, test IDs, local-storage seeding, and browser mocks. Add Phase 1 tests beside these rather than introducing another test framework. |
| LLM/gateway plumbing | No Ollama client, gateway route, model adapter, prompt registry, Tailscale configuration, or conversation API was found. `src/collector.js` and `src/firstWinEmail.js` are optional analytics/email POST code, not LLM plumbing. | Absent | Create | Conversacion cannot be adaptive today. Add a small Mac gateway contract and a browser client with timeout, offline, and Mac-asleep fallback behavior. |
| PWA/offline support | `index.html`, `vite.config.js`, `src/a2hs.js`, `src/schema.test.js` | Has iOS-safe viewport/theme handling and an Add-to-Home-Screen prompt, but no `manifest.webmanifest` and no service worker. `schema.test.js` explicitly asserts that no service worker exists. | Adapt | The requested local-first PWA requires a manifest, installable shell, cache strategy, and tests. Update the existing “no service worker” invariant rather than leaving it contradictory. |
| Existing visual/game/paywall system | `src/App.jsx`, `src/purchase.js`, `src/webPaywall.js`, `src/*Paywall*`, `src/cubetas.js`, `src/hangman.js`, `src/sobremesa.js` | Duolingo-style path, hearts, XP, gems, streaks, games, paywalls, and purchase/reservation flows. | Drop from Phase 1 | Conflicts with “adult, no gamification” and `$0` operation. Keep only reusable visual primitives, accessibility patterns, and any content that fits the new product. |

Actual stack:

- Framework: React 19 with `react-dom`; entry point `src/main.jsx`.
- Build/dev: Vite 6 with `@vitejs/plugin-react`; scripts are in `package.json`, configuration in `vite.config.js`.
- iOS packaging: Capacitor 8, with `capacitor.config.json` pointing `webDir` to `dist`; native project under `ios/App`.
- Hosting: GitHub Pages, built and deployed by `.github/workflows/pages.yml`. `vite.config.js` uses `/andale/` for Pages and `/` for the Capacitor wrapper.
- Tests: Node scripts for `.test.js` files and Vitest 4 with jsdom for `.test.jsx` files. `vite.config.js` sets the Vitest environment and worker cap.
- CI: `.github/workflows/ci.yml` runs ESLint, `npm test`, the production build, and the Capacitor wrapper build.
- Current storage: mostly `localStorage` keys `andale-v3` and `andale-v3-live`; IndexedDB is only used by `src/scene1/recorder.js` for audio blobs.
- Current offline status: deterministic local lessons can run without a network, but the app is not an installable/offline PWA yet because there is no manifest or service worker.
- Verification note: the checked-in pure Node tests began successfully, but `npm test` stopped at `content.test.js` because dependencies were not installed in this workspace (`vite` was missing). The full suite was therefore not verified.

## Acceptance tests

1. **Dashboard**

   **Given** a returning B1-B2 learner with saved profile, due items, recurring mistakes, and no active session  
   **When** the app opens  
   **Then** the dashboard shows today’s 10–15 minute plan, Conversacion, Phrase Doctor, due review count, mistake summary, and one primary “start today” action.

   Automate with a new Vitest/Testing Library test, seeded through the existing `flowsHarness.jsx` pattern and rendered from `src/App.jsx` or the new dashboard component. Assert stable `data-testid` values and the IndexedDB read result. Extend the existing dashboard coverage in `src/flows.camino-a.test.jsx`.

2. **Conversacion**

   **Given** a learner transcript and a mocked gateway response containing an adaptive partner turn plus delayed correction data  
   **When** the learner completes an exchange  
   **Then** the partner responds at the learner’s level, no correction appears before the exchange ends, and the post-exchange panel contains the learner’s wording, improved wording, register, and brief reason.

   Add `src/conversation/Conversation.test.jsx` using Vitest, Testing Library, `userEvent`, and a mocked gateway client. Test both gateway success and scripted fallback. No current test covers an adaptive conversation; the existing `DIALOGUE_DUEL` in `src/App.jsx` is fixed-choice dialogue only.

3. **Phrase Doctor**

   **Given** an awkward phrase and two learner submissions, one plainly wrong and one correct but less natural  
   **When** each submission is checked  
   **Then** the first is marked wrong, while the second is marked accepted-but-less-natural and shows the natural version, register, and short why.

   Extend the existing Phrase Doctor flow in `src/flows.camino-a.test.jsx` and the structural checks in `src/content.test.js`. Existing selectors include `phrase-doctor-board`, `phrase-doctor-guess`, `phrase-doctor-miss`, `phrase-doctor-fail`, and `word-order-tip`.

4. **Vocabulary tracking**

   **Given** a vocabulary item encountered through recognition and then produced actively  
   **When** both events are recorded  
   **Then** the item has separate recognition and active-production evidence, with the active event weighted more strongly for “known” status.

   Add a pure Node test such as `src/brain/vocab.test.js` for the scoring reducer and an integration test in Vitest for the UI event path. Use an injected IndexedDB repository, not `localStorage`, and assert the stored record rather than only visible text.

5. **Mistake tracking**

   **Given** the learner makes the same subjunctive/register mistake on two separate exchanges  
   **When** the second miss is committed  
   **Then** one recurring-mistake record is updated with count, skill, examples, and an FSRS due date, and the next daily session includes it.

   Add `src/brain/mistakes.test.js` and a Vitest integration test around the conversation and lesson reducers. The current `applyResult` path in `src/App.jsx` only updates `weak` and an SM-2-style `srs` map, so the test should initially fail until the new FSRS record exists.

6. **One-click daily session**

   **Given** a learner has due vocabulary, one recurring mistake, and some new Bajío content  
   **When** they tap the single daily-session CTA  
   **Then** one session is created containing due review, targeted mistake practice, a short Conversacion exchange, and new content sized for 10–15 minutes.

   Adapt the existing `camino-daily-workout` coverage in `src/flows.camino-a.test.jsx`. The current `startDailyWorkout` in `src/App.jsx` creates five mixed questions; the new test must assert the new session composition and duration budget rather than only that a lesson opened.

7. **Basic assessment**

   **Given** a new learner selecting B1-B2 during onboarding  
   **When** they complete the baseline assessment  
   **Then** the app stores a level estimate and skill profile and routes them directly to a suitable first daily session without requiring path completion.

   Add a Vitest flow test using the existing onboarding helpers in `src/flowsHarness.jsx` and `src/onboarding.js`. Reuse the current section test machinery (`startTestOut`, ten questions, maximum two mistakes) only as a starting point; the acceptance test must check persisted assessment output, not section unlocks.

8. **Offline/Mac-asleep fallback**

   **Given** the gateway request times out, rejects, or the Mac is unreachable while cached content and the learner’s local data are available  
   **When** the learner opens Conversacion or starts the daily session  
   **Then** the app remains usable, gives a clearly labeled scripted/local fallback, saves the exchange locally, and never blocks the learner on the gateway.

   Add gateway-client tests with mocked `fetch` rejection and timeout, plus a Vitest browser test with `navigator.onLine = false`. Add a service-worker/cache smoke test after the PWA layer exists. Current code has no gateway, no fallback, and no service worker, so this is entirely new coverage.

9. **Data export**

   **Given** local profile, sessions, vocabulary, mistakes, and FSRS data  
   **When** the learner taps Export  
   **Then** the app downloads valid versioned JSON containing those records and no gateway credentials, raw microphone audio, or unnecessary analytics identifiers.

   Add a pure Node test for the serializer and a Vitest DOM test that mocks `Blob`, `URL.createObjectURL`, and an anchor click. There is currently no export feature or export test; `src/schema.js` and `src/funnel.js` provide useful versioning and allow-list patterns.

## Phase 1 build order

| Order | Concrete work | Files to create/adapt | Effort |
|---|---|---|---|
| 1 | Define the ChatAmigo domain model and migration boundary: learner profile, session, exchange, vocabulary evidence, mistake, FSRS card, cached content, and export format. | Adapt `src/schema.js`, `src/schema.test.js`; create `src/chatamigo/schema.js`, `src/chatamigo/schema.test.js` | 1.5–2 days |
| 2 | Replace the JSON/localStorage persistence path with an IndexedDB repository while preserving migration from `andale-v3`. Keep synchronous UI boot only for a small shell preference if needed. | Adapt `src/App.jsx:991–1005`, `src/App.jsx:4914–5043`; create `src/storage/db.js`, `src/storage/repository.js`, `src/storage/repository.test.js` | 3–4 days |
| 3 | Extract content from the monolithic app into stable domain modules without changing IDs or answer semantics. | Create `src/content/units.js`, `src/content/scenes.js`, `src/content/missions.js`, `src/content/stories.js`, `src/content/phraseDoctor.js`; adapt imports in `src/App.jsx` and `src/content.test.js` | 2–3 days |
| 4 | Build the Mac gateway contract and browser client: Tailscale URL configuration, request timeout, response validation, no-secret client storage, and deterministic fallback payloads. | Create `src/gateway/client.js`, `src/gateway/protocol.js`, `src/gateway/fallback.js`, `src/gateway/*.test.js`; add a small Mac-side gateway directory outside the current React component tree | 2–3 days |
| 5 | Implement Conversacion around exchange state rather than the current fixed-choice `DIALOGUE_DUEL`. Corrections must be generated and displayed only after the learner finishes the exchange. | Create `src/conversation/Conversation.jsx`, `src/conversation/reducer.js`, `src/conversation/speechInput.js`, `src/conversation/*.test.jsx`; adapt `src/App.jsx` navigation and `src/scene1/recorder.js` only where microphone lifecycle is reusable | 4–5 days |
| 6 | Adapt Phrase Doctor into a standalone, adult-oriented practice surface and emit vocabulary/mistake events instead of XP/streak awards. | Extract from `src/App.jsx:3785` and `src/App.jsx:9111`; adapt `src/doctoraWin.js`, `src/doctoraXp/flag.js`; add `src/phraseDoctor/PhraseDoctor.jsx` and tests | 1.5–2 days |
| 7 | Build Learning Brain: recognition versus active-production evidence, recurring-mistake aggregation, and FSRS scheduling. Preserve existing skill classification and replay-bank ideas, but remove SM-2. | Adapt `src/App.jsx:1060–1100`, `src/App.jsx:5806`, `src/replayBank.js`, `src/flashDeck.js`; create `src/brain/vocab.js`, `src/brain/mistakes.js`, `src/brain/fsrs.js`, and tests | 4–5 days |
| 8 | Create the dashboard and one-click daily-session planner. Show only the highest-value actions: today’s plan, Conversacion, Phrase Doctor, due review, and mistake signal. | Create `src/dashboard/Dashboard.jsx`, `src/dashboard/dailyPlan.js`; adapt the Camino hub in `src/App.jsx`, `src/flowsHarness.jsx`, and relevant flow tests | 3–4 days |
| 9 | Add basic assessment and onboarding for the single learner profile, using existing B1-B2 content and skill tags rather than path unlocks. | Adapt `src/onboarding.js`, `src/Onboarding.jsx`, `src/App.jsx:startTestOut`; create `src/assessment/assessment.js`, `src/assessment/*.test.*` | 2–3 days |
| 10 | Add iOS speech-to-text as an input adapter and make Scene 1 a reusable scripted fallback/example rather than the primary conversation engine. | Create/adapt `src/conversation/speechInput.js`; adapt `ios/App/App/AndaleBridgeViewController.swift` only if a native bridge is required; preserve and extend `src/scene1/Scene1Shell.test.jsx` | 2–3 days |
| 11 | Make the app a real local-first PWA: manifest, app-shell caching, cached content, gateway-unavailable behavior, and an explicit offline state. | Create `public/manifest.webmanifest`, `public/sw.js`, `src/pwa/register.js`, `src/pwa/offline.test.jsx`; adapt `index.html`, `src/main.jsx`, `vite.config.js`, and the no-service-worker assertion in `src/schema.test.js` | 2–3 days |
| 12 | Add versioned JSON export and a minimal settings entry; exclude audio blobs, credentials, and analytics identifiers. | Create `src/export/exportData.js`, `src/export/exportData.test.js`; adapt `src/App.jsx` or the new dashboard/settings surface | 1–1.5 days |
| 13 | Run the full polish pass on iPhone-sized viewports, gateway failure modes, reload/resume, voice permissions, reduced motion, and data migration. | Adapt `src/flowsHarness.jsx`, `src/bootPaint.test.jsx`, `src/scene1PhoneLangPersist.test.jsx`, `.github/workflows/ci.yml`; add a Phase 1 flow suite | 3–4 days |