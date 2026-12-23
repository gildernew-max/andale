# ChatAmigo: critique, recommendation, one-page plan

Kalesi, 2026-12-22. Inputs: Codex (gpt-5.6-luna, Dave's ChatGPT plan via Codex CLI) architecture review and repo-grounded reuse inventory, both real output and committed beside this file. Claude's architecture view is **pending**: Claude hit its weekly limit (Cursor cloud run errored with no credits; Claude Code on the Mac says it resets Dec 25, 6 PM ET). Gemini authenticity/pedagogy review is pending until about Dec 25.

![Plan](chatamigo-plan.png)

## Critique of the directive and its gaps
1. **Mac as infrastructure.** Ollama on a laptop sets the uptime. Owned in the plan: the phone is the source of truth, live chat needs the Mac awake, everything else works offline, and evaluation queues until the Mac wakes. Recommend Dave set the M4 Max to not sleep on power (Energy settings), or accept "chat when the Mac is up."
2. **Eight modules is a content platform, not an MVP.** B, E, F are content-heavy and need a Mexican-authenticity reviewer before they ship. Phase 1 is one loop done well.
3. **"Bajío" authenticity can't come from a local 14B model.** Needs a curated phrase bank and style guide as data, reviewed by Gemini (Dec 25+) and spot-checked by Dave.
4. **Voice.** $0 voice on iPhone means iOS dictation in and the browser's speech out. No pronunciation scoring is claimed.
5. **CEFR estimate.** Coarse B1/B2 with a confidence label only. No false precision.
6. **Engine availability.** Claude, the named code engine, is out until Dec 25. Per Dave's standing rule (if Claude is tight, switch and keep shipping), Phase 1 code goes to Codex CLI on the Mac now, with Claude reviewing on Dec 25.
7. **App.jsx is 12,247 lines.** Codex's build order refactors the monolith (storage migration, content extraction) first, estimated 30+ person-days. That is the wrong first move.

## Architecture (Codex's recommendation, adopted)
Local-first PWA (React 19 + Vite, existing stack) with IndexedDB on the phone; small gateway on the Mac in front of Ollama (qwen3:14b tutor, qwen3:8b fast) over Tailscale's free plan, never exposed publicly and never on ports 3004-3006; FSRS-6 with default parameters; separate recognition, production and listening evidence; at most 3 correction cards per session; export/import JSON. Run cost $0/month.

## My pick: highest-ROI MVP
**A new `src/chatamigo/` app beside Ándale, on its own entry (`chatamigo.html`), importing Ándale's content and modules instead of refactoring `App.jsx`.** Ándale stays untouched (paywall parked, PR 399 frozen); ChatAmigo reuses Phrase Doctor content and grader, the Scene 1 mic lifecycle, the CDMX lease scenes, the B1-B2 Mexican content and the existing Vitest harness. That roughly halves Phase 1 effort and removes the risk of breaking Ándale.

The loop: **Talk (5-turn scene) → Fix (≤3 cards, after) → Recall → Remember (Learning Brain) → Adapt.**

## One-page plan
| Step | Ships | Acceptance test (from docs/chatamigo/codex-reuse-tests-buildorder.md) |
|---|---|---|
| 1 | ChatAmigo shell, IndexedDB Brain schema, export | Data export test; schema tests |
| 2 | Phrase Doctor, adult, no XP, writes Brain events | Phrase Doctor wrong vs less-natural test |
| 3 | Learning Brain: vocab evidence, recurring mistakes, FSRS | Vocab and mistake tracking tests |
| 4 | Mac gateway + client with timeout and scripted fallback | Offline/Mac-asleep fallback test |
| 5 | Conversación, text first, then iOS dictation | Conversación corrections-after test |
| 6 | Dashboard + one-tap daily session | Dashboard and daily-session tests |
| 7 | Basic assessment | Assessment test |
| 8 | PWA install + polish pass on iPhone | Service-worker smoke test; iPhone viewport flows |

Nothing is reported done until its test passes in CI. Gemini reviews content authenticity from Dec 25; Claude reviews architecture and code from Dec 25.
