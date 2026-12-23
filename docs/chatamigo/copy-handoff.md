# ChatAmigo copy handoff

For the writer doing the copy pass. Current strings are placeholders from the build; nothing here has been through a copy review yet.

## Where the copy lives

All ChatAmigo user-facing strings are in `src/chatamigo/strings.js`, in one grouped object. Components import it as `CHATAMIGO_STRINGS`. `CHATAMIGO_STRING_LIST` flattens it to `{ key, value }` pairs with dotted keys such as `offline.retry`.

Keys are `group.key`. The group is the screen or shared area:

| Group | Screen / where it shows |
|---|---|
| `common` | Shared labels: Volver, Salir, "Registro:", "Por qué:", "Frase útil" |
| `dashboard` | Home dashboard: today's plan, signals, direct entries, assessment prompt, export/import |
| `dailySession` | One-tap daily session shell, part labels, end-of-session summary |
| `review` | Daily session review (FSRS recall) part |
| `phraseDoctor` | Phrase Doctor, standalone and inside the daily session |
| `conversation` | Conversación: turns, mic, send, after-conversation cards, English toggle, recall, local-mode note |
| `assessment` | B1–B2 placement and its result |
| `offline` | Practice-mode banner and "Reintentar" |

Some values are functions with named placeholders for dynamic text (counts, estimates, scene names). Keep the function signature and placeholder names; change only the words.

A test (`src/chatamigo/strings.test.jsx`) fails if a ChatAmigo component has hard-coded user-facing text, so new copy should go in `strings.js`.

Not in `strings.js`:
- Scene text and scripted partner turns: `src/chatamigo/conversation/scenes.js`.
- Phrase Doctor items: `src/chatamigo/content/phraseDoctor.js`.
- Assessment questions: `src/chatamigo/assessment/assessment.js`.
- Correction text written by the model (`whyEs`, `whyEn`, `register`), which comes from the gateway prompt in `gateway/prompts.js`.

## Screenshots

All in `docs/chatamigo/screens/`, iPhone size (390 px wide).

| File | What it shows |
|---|---|
| `dashboard-online-iphone.png` | Dashboard with the gateway reachable: no banner, today's plan, signals, direct entries, assessment prompt, export/import |
| `dashboard-iphone.png` | Dashboard from the previous round (before the strings file) |
| `dashboard-seeded-iphone.png` | Dashboard with 2 due reviews and a recurring "Subjuntivo" mistake |
| `dashboard-after-assessment-iphone.png` | Dashboard after the assessment, showing "Perfil · estimación B2" and "Repetir la estimación" |
| `offline-banner-dashboard-iphone.png` | Dashboard with the practice-mode banner and "Reintentar" because the configured gateway is unreachable |
| `offline-banner-conversation-iphone.png` | Conversación with the same banner before turn 1 |
| `offline-conversation-after-iphone.png` | Offline conversation finished; scripted cards shown as "Frases útiles para esta escena" |
| `correction-card-whyes-iphone.png` | Live-style correction cards with the Spanish "Por qué" (whyEs) and "Ver en inglés" |
| `correction-card-why-english-iphone.png` | First card after tapping "Ver en inglés": the English gloss replaces the Spanish, and the toggle reads "Ver en español" |
| `conversation-after-evaluation-iphone.png` | Previous round: after-conversation cards before whyEs/whyEn |
| `daily-session-review-iphone.png` | Daily session, review part: "La última vez dijiste…" and the correction prompt |
| `daily-session-review-compare-iphone.png` | Review after "Comparar", with "Todavía no" / "La puedo usar" |
| `daily-session-phrase-doctor-iphone.png` | Daily session, Phrase Doctor part, "Frase 1 de 2" |
| `daily-session-conversation-iphone.png` | Daily session, conversation part |
| `assessment-iphone.png` | The 9-item assessment |
| `assessment-result-iphone.png` | Assessment result: "Estimación: B2" and the per-skill summary |
| `home-iphone.png` | Early steps 1–3 shell |

## Learner profile

- Dave, 55.
- Spanish B1–B2; the app's own estimate is B2.
- Goal: natural Bajío Mexican Spanish, as spoken in San Miguel de Allende, Querétaro and Ajijic.
- 10–15 minutes a day.
- Adult tone. Interests: drama, crime, travel, culture.
- No kid drills, no gamification.

## Copy constraints

- UI in Spanish.
- Correction "why" in Spanish first (`whyEs`), with an optional English gloss (`whyEn`) behind a tap.
- Warm adult register.
- Mexican usage.
- Short lines that fit a 390 px-wide screen.

## Known copy gaps

- The "Registro:" value on cards is often English, for example "adult, conversational, Mexican" from the model or "Polite conversational Mexican Spanish" on scripted cards. It is content, not a `strings.js` entry.
- In the live check, one Spanish explanation called "a" "el artículo" when it is a preposition. That wording comes from the model.
