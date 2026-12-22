# 1. Tutor design

Conversacion should feel like a good adult conversation partner, not an exercise engine. The tutor’s job during the exchange is to maintain the scene, remember what the learner said, and create a reason to continue.

Each session:

1. Show a one-sentence situation: “You are telling the owner of a San Miguel guesthouse about something suspicious.”
2. Give the partner a role, mood, and objective.
3. Run five turns. The learner may speak or type. The partner responds in natural Mexican Spanish.
4. Do not interrupt to correct. Allow a “Help me say that” button, but make it opt-in.
5. At the end, give two or three high-value correction cards, not a transcript critique.
6. Ask the learner to retrieve one or two improved phrases in a new situation.

Difficulty should change one variable at a time:

- longer or shorter partner turns;
- more implied meaning;
- fewer contextual clues;
- a target such as past narration, subjunctive, connectors, or polite requests;
- more repair: “¿Cómo?”, “¿A qué te refieres?”;
- more regional vocabulary.

Do not increase difficulty merely because the learner completed a session. Increase it when the learner succeeds without excessive hints and can reuse a form later.

The Learning Brain should provide a compact prompt packet:

- current active weaknesses;
- two recently encountered phrases;
- recognition-only vocabulary that needs production;
- topic confidence;
- preferred register: adult, conversational, Mexican, Bajío-aware;
- recent session summary;
- things not to over-correct.

Do not send the entire learner history to the model.

### Example five-turn exchange

**Scene:** The learner is telling a guesthouse owner about a suspicious person.

**Partner:** ¿Qué te trae por San Miguel?

**Learner:** Vine a ver a una amiga, pero ayer miré algo raro afuera de la posada.

**Partner:** ¿Qué viste?

**Learner:** Había un hombre esperando afuera. Me dio mala espina, entonces le dije la dueña.

**Partner:** ¿Y qué te contestó?

**Learner:** Me dijo que no me preocupara, que ya lo había visto antes, aunque no sabía quién era.

**Partner:** ¿Y tú qué hiciste?

**Learner:** Nada. Pensé que a lo mejor era alguien del barrio. Pero volvió esta mañana.

**Partner:** Eso sí está raro. ¿Quieres que avisemos a la policía?

**After-session correction card**

> **Le dije la dueña**  
> → **Le dije a la dueña**  
> Missing the personal **a** before a person.  
>  
> **Miré algo raro** is understandable, but **vi algo raro** is more idiomatic when reporting something you noticed.  
>  
> Keep **me dio mala espina**. It is natural, colloquial Mexican Spanish—not an error.

The card should distinguish “wrong,” “correct but less natural,” and “good regional phrase.” That distinction is central to Phrase Doctor.

# 2. UX

The iPhone experience should be one calm, obvious 10–15 minute path.

1. **Home / Today** — one large “Start today’s session” button, estimated time, and three quiet signals: “2 reviews due,” “one recurring pattern,” “travel confidence: medium.”
2. **Session preview** — scenario, topic, and optional target. The learner can accept or tap “different scene.” No configuration maze.
3. **Conversation** — large transcript, generous type, one microphone button, one text-entry fallback, and “Help me” as a secondary action. Stream the partner’s response.
4. **Correction cards** — two or three cards maximum. Swipe or tap “got it,” “still unsure,” or “save for later.”
5. **Selective retrieval** — one recognition prompt and one active prompt using the corrected phrase in a new context.
6. **Close** — a compact summary: “Today you practiced narrating an event, used *a lo mejor*, and should revisit personal *a*.” Then return to the dashboard.

For voice, default to iOS speech-to-text. Always show the transcript before submitting or allow easy correction. Do not pretend this measures pronunciation; it measures what the recognizer understood.

The dashboard should prioritize action over analytics:

- Start today;
- due reviews;
- recurring mistakes;
- topic confidence;
- a small “what is improving” summary;
- a searchable phrase and mistake history.

Do not build XP, coins, streak pressure, leaderboards, cartoon rewards, timed drills, childlike illustrations, or a giant CEFR progress bar. Also avoid subtitle scraping, social features, an in-app model selector, and real-time correction. The learner wants useful adult conversation, not game mechanics.

# 3. Architecture recommendation

Use a local-first PWA as the product shell. Keep Andale’s existing web stack if it is serviceable; do not rewrite the application merely to adopt a fashionable framework.

**Client**

- PWA with service-worker caching;
- IndexedDB as the phone’s primary local store;
- offline-capable session content, review cards, summaries, and event logging;
- responsive layouts for iPhone and Mac;
- export/import of the learner’s data as a portable JSON file.

**LLM boundary**

Create a provider-neutral tutor interface with operations such as:

- generate partner turn;
- evaluate completed exchange;
- produce correction cards;
- summarize learning evidence.

The client should call a small gateway, never expose raw Ollama directly to the public web. The gateway owns prompts, schema validation, model routing, timeouts, and redaction.

For the M4 Max, start with:

- `qwen3:14b` for the main tutor and evaluator;
- `qwen3:8b` when faster responses matter;
- `gemma3:12b` as an alternative evaluator or future illustration/story model.

Ollama lists Qwen3 14B as a roughly 9.3 GB quantized model and Gemma 3 12B as roughly 8.2 GB; both are practical starting points for Apple silicon, but benchmark them against a hand-written Mexican-Spanish test set rather than trusting generic benchmarks. [Qwen3 14B](https://ollama.com/library/qwen3%3A14b), [Gemma 3 12B](https://ollama.com/library/gemma3%3A12b)

Use non-thinking mode for ordinary conversational turns. Reserve deeper reasoning, if enabled, for after-session analysis. Later, `nomic-embed-text` could support semantic retrieval, but Phase 1 should use tags and structured lookup instead.

**Phone to Mac**

For personal development and this one-learner deployment, install Tailscale on the iPhone and Mac. Its Personal plan is free for personal use. [Tailscale pricing](https://tailscale.com/pricing)

The Mac gateway is reachable over the private Tailscale network; do not put Ollama on an open internet port. Ollama binds to localhost by default and documents changing that behavior through `OLLAMA_HOST`. [Ollama networking FAQ](https://docs.ollama.com/faq)

The important limitation: a sleeping or offline Mac cannot generate responses. Therefore:

- when the Mac is awake: use live adaptive Conversation;
- when it is asleep: continue reviews, saved stories, phrase retrieval, and pre-authored conversation branches;
- queue transcripts and request post-session evaluation later;
- never make the entire daily session fail because the model is unavailable.

If live adaptive conversation while the Mac is asleep is non-negotiable, the constraints conflict. You need either a hosted inference service, an always-on machine, or an iOS-native on-device model. A PWA plus sleeping Mac cannot provide that.

# 4. Learning Brain data model and SRS choice

The Brain should be an evidence ledger, not a single “knowledge score.”

Core records:

- **Learner profile:** age-appropriate tone, CEFR range, region preference, interests, correction tolerance.
- **Interaction:** session, scenario, turns, transcript, response latency, hints used.
- **Item:** phrase, word, grammar pattern, connector, idiom, or regionalism.
- **Evidence event:** recognized, understood in context, typed, spoken, self-corrected, prompted, or forgotten.
- **Mistake:** learner form, preferred form, category, severity, register, region, explanation, and recurrence count.
- **Knowledge state:** separate recognition, active production, and listening states.
- **Topic state:** travel, crime, culture, narration, opinion, etc., with confidence, evidence count, and recency.
- **Summary:** a short episodic summary plus a stable learner profile.

One phrase should be allowed to have multiple cards. For example:

- Spanish phrase → meaning: recognition;
- situation/meaning → produce Spanish: active production;
- audio → identify phrase: listening.

Use FSRS-6 with fixed default parameters in the MVP, behind a scheduler interface. Do not optimize it for this learner until there is meaningful review history. FSRS models memory using difficulty, stability, and retrievability and has mature open implementations. [FSRS project](https://github.com/open-spaced-repetition/fsrs4anki)

Use simple learner-facing choices: “not yet,” “hard,” “okay,” and “easy.” No streaks or points. Keep the daily review budget around five to eight items.

# 5. Highest-ROI Phase 1 slice and build order

The highest-ROI slice is not a miniature version of all eight modules. It is one excellent loop:

**Conversation → after-session corrections → retrieval → Brain update → next session adapts.**

Build in this order:

1. PWA shell, IndexedDB schema, export/import, and offline caching.
2. Dashboard and one-click daily session.
3. Text-first Conversacion with five-turn sessions and deterministic scenario templates.
4. iOS speech-to-text input and browser speech output where available.
5. Phrase Doctor correction cards with wrong/natural/register distinctions.
6. Mistake and vocabulary evidence logging.
7. FSRS review queue with recognition and active cards.
8. Basic assessment: a short baseline conversation and a coarse B1/B2 estimate with confidence, not false precision.
9. Mac gateway and Ollama routing.
10. Test with 20–30 hand-authored scenarios and a Bajío style guide before adding more modules.

Callejero, CineLingo, Historias, and 80/20 Spanish should consume the same Brain records later. Do not build their separate intelligence systems.

# 6. Top 5 risks and disagreements

1. **The model invents “Mexican” language.**  
   Mitigation: maintain a curated style guide and approved phrase bank for Bajío/Mexican usage. Treat regional labels as editorial data, not model guesses.

2. **The tutor over-corrects.**  
   Mitigation: cap corrections at three, rank by communicative value, and preserve good colloquial usage.

3. **The Mac dependency breaks the habit.**  
   Mitigation: make the phone the authoritative local client and provide a graceful offline mode. My disagreement with the directive is expecting a home Mac to behave like reliable infrastructure.

4. **The Brain becomes impressive-looking but educationally weak.**  
   Mitigation: store observable evidence and separate recognition from production. Avoid a single invented mastery number.

5. **PWA voice quality is inconsistent on iOS.**  
   Mitigation: make text first-class, show transcripts, and plan a native wrapper only after usage proves voice is the retention driver. I would not build a native app in Phase 1, but I also would not promise the PWA will be a permanently ideal voice product.

The strongest product opinion is this: ChatAmigo should be a quiet, adult, conversation-centered tutor with an excellent memory—not an eight-module content platform at launch.