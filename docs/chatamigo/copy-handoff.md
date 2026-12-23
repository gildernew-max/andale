# ChatAmigo copy handoff

For the writer. George's copy pass is applied in `src/chatamigo/strings.js`, plus one later fix: `phraseDoctor.rigid` is now "Suena a traducción".

## Where the copy lives

All ChatAmigo user-facing strings are in `src/chatamigo/strings.js`, in one grouped object. Components import it as `CHATAMIGO_STRINGS`. `CHATAMIGO_STRING_LIST` flattens it to `{ key, value }` pairs with dotted keys such as `offline.retry`.

Keys are `group.key`. The group is the screen or shared area:

| Group | Screen / where it shows |
|---|---|
| `common` | Shared labels: Volver, Salir, "Registro:", "Por qué:", "Frase útil" |
| `dashboard` | Home dashboard: today's plan, "Cómo vas", direct entries, assessment prompt, "Tu cuaderno, contigo" |
| `dailySession` | One-tap daily session shell, part labels (Repaso · Taller de frases · Conversación), end-of-session summary |
| `review` | Daily session review (FSRS recall) part |
| `phraseDoctor` | Taller de frases, standalone and inside the daily session |
| `conversation` | Conversación: turns, mic, send, after-conversation cards, English toggle, recall, "Modo práctica" note |
| `assessment` | B1–B2 placement and its result ("Nivel estimado") |
| `offline` | "Modo práctica" banner and "Reintentar" |

Some values are functions with named placeholders for dynamic text (counts, estimates, scene names). Keep the function signature and placeholder names; change only the words.

A test (`src/chatamigo/strings.test.jsx`) fails if a ChatAmigo component has hard-coded user-facing text, so new copy should go in `strings.js`.

Not in `strings.js`:
- Scene text and scripted partner turns: `src/chatamigo/conversation/scenes.js`.
- Taller de frases items: `src/chatamigo/content/phraseDoctor.js`.
- Assessment questions: `src/chatamigo/assessment/assessment.js`.
- Correction text written by the model (`whyEs`, `whyEn`, `register`), which comes from the gateway prompt in `gateway/prompts.js`. Register is always one of six Spanish values: Coloquial mexicano, Cotidiano mexicano, Cortés, Formal, Neutro, Regional del Bajío.

## Screenshots

All in `docs/chatamigo/screens/`, iPhone size (390 px wide). These are the files that exist:

| File | What it shows |
|---|---|
| `dashboard-seeded-iphone.png` | Dashboard with 2 due reviews and a recurring "Subjuntivo" pattern; the summary lists the preferred forms ("prefiero que el contrato sea por seis meses · Le dije a la dueña") |
| `dashboard-iphone.png` | Dashboard with the "Modo práctica" banner because the configured gateway is unreachable (same image as `offline-banner-dashboard-iphone.png`) |
| `dashboard-after-assessment-iphone.png` | Dashboard after the assessment, "Nivel estimado B2", with the "Modo práctica" banner |
| `offline-banner-dashboard-iphone.png` | Dashboard with the "Modo práctica" banner and "Reintentar" |
| `offline-banner-conversation-iphone.png` | Conversación with the same banner before turn 1 |
| `daily-session-review-iphone.png` | Daily session, review part: "La última vez dijiste…" and "¿Cómo lo dirías ahora?" |
| `daily-session-review-compare-iphone.png` | Review after "Comparar", with "Todavía no" / "Ya la puedo usar" |
| `daily-session-phrase-doctor-iphone.png` | Daily session, Taller de frases part, "Frase 1 de 2" |
| `daily-session-conversation-iphone.png` | Daily session, conversation part |
| `taller-de-frases-iphone.png` | Standalone Taller de frases |
| `correction-card-whyes-iphone.png` | Correction cards with the Spanish "Por qué" (whyEs), Spanish register, and "Ver en inglés" |
| `correction-card-why-english-iphone.png` | First card after tapping "Ver en inglés": the English gloss replaces the Spanish, and the toggle reads "Ver en español" |
| `assessment-iphone.png` | The 9-item assessment |
| `assessment-result-iphone.png` | Assessment result: "Nivel estimado: B2" and the per-skill summary |
| `home-iphone.png` | Early steps 1–3 shell, before the copy pass |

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
