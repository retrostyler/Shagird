# SHAAGIRD

**Skills are earned. Not just watched.**

Shagird is a voice-and-vision apprenticeship room for learning practical skills by doing them. Designed for first-time cooks, makers, and learners who prefer speaking their own language over reading long instructions.

**Learn → Do → Show → Explain**

Start by entering a practical goal and choosing one of ten Indian languages (or English). Personalize your materials and time if needed, listen to a mentor, ask a spoken question, show a photo of your work, receive a concrete correction, and reflect on what you learned. Three seed projects remain available only in the offline practice selector. A local or signed-in learning record preserves your practice and distinguishes actual photo reviews from self-reported or cached practice.

## Hackathon release — feature freeze

The mobile-first application on `main` is the release baseline. Only verified bug fixes, security updates and release maintenance should be added until after the hackathon.

- Reviewed application commit: [`74760a052a3b`](https://github.com/retrostyler/Shagird/commit/74760a052a3b4103135b8edd57c22c1d8fa071df).
- [GitHub Actions build and test](https://github.com/retrostyler/Shagird/actions/runs/52157834233): dependency installation, TypeScript, 57/57 tests and production build passed.
- Vercel reported successful deployment for that application commit. [Open SHAAGIRD](https://shaagird.vercel.app/).
- Production database inspection on 2026-12-29 confirmed all three application tables exist, with forced row-level security and owner policies. Managed Better Auth email/password and the production origin are configured; email verification is currently disabled.
- Before claiming live end-to-end verification, check [release status](https://shaagird.vercel.app/api/status) and exercise a real custom course, microphone question, online narration, photo review, course resume and optional account sign-in on a phone. A successful build or configured status alone does not prove that the live Sarvam key and every model are working.
- Guest practice remains usable without an account. Browser reminders work while open, with calendar export for closed-app reminders. No background push scheduler is shipped.

For recovery, select an explicitly labeled offline lesson if the mentor provider is unavailable. Report reproducible defects with the displayed error code and release prefix; do not include credentials, recordings or photographs. Roll back to the last verified Vercel deployment if a subsequent application release introduces a regression.

## Architecture

```
 Mobile / desktop browser
     │  localStorage: learning journal, language, progress
     │  canvas: 1024 px JPEG; microphone: bounded segments
     ▼
 Next.js App Router (TypeScript + Tailwind + shadcn primitives)
     │  /api/{curriculum,coach,understanding,transcribe,speak,vision,reflect}
     ▼
 lib/sarvam.ts             | DEMO_MODE=true / no key / provider fallback
     │                     └─ lib/demo.ts + lib/skills.ts
     │                        localized cached responses + local speech
     ├─ Sarvam Prism: optional step understanding check
     ├─ Sarvam 105B: custom curricula, question answers, reflection
     ├─ Saaras: learner speech → text
     ├─ Bulbul: step / feedback text → speech
     └─ Token Factory Gemma4: work photo → visible observations
                       └─ 105B: observations + criteria → coaching
 Build-time only:
 scripts/seed.ts → Mayura → lib/mayura.generated.json → localized seeds
```

All network calls to Sarvam are server-side. No API key or database credential is sent to the client. Accounts are optional. A photo is sent only when the learner requests review; raw photo/audio is not saved in localStorage. The local journal stores text and review outcomes. Photos and recordings are processed by the API/provider in live mode.

## Local setup

Requirements: Node.js 22+, npm.

```bash
git clone https://github.com/retrostyler/Shagird.git
cd Shagird
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

| Environment variable | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Private server-only Sarvam subscription key. Leave empty for the offline demo. |
| `DEMO_MODE` | `true` forces cached demo operation; `false` uses live APIs when a key is present. |
| `MAX_API_CALLS` | Hourly per-process call budget (default 250 for live app; seed script default 2500). Not a distributed billing cap. |
| `SARVAM_LOG_USAGE` | Set to `true` to log model, operation and aggregate cached/input token counts and latency (no prompt or learner content). |

Set server environment variables in your own Vercel project if deploying. Do not prefix the key with NEXT_PUBLIC_. The existing GitHub-to-Vercel integration deploys the application; server configuration is managed in Vercel rather than committed to this repository. Every API action uses Node runtime and a 60-second limit. Production build: `npm run build`; local production server: `npm start`.

**Live demo:** https://shaagird.vercel.app/ — use `/api/status` to check the deployed release prefix before recording or submitting.

## Sarvam integrations

| Capability | Model / service | Real job |
| --- | --- | --- |
| Curriculum, answers, reflection, photo coaching | Sarvam 105B | Creates personalized practice paths and responds to learner evidence; Gemma4 is a bounded curriculum recovery model. |
| Speech-to-text | Saaras v4 | Transcribes a microphone recording in the chosen language. |
| Text-to-speech | Bulbul v4 Flash | Speaks step guidance and answers aloud. |
| Photo observation | Gemma4 through Sarvam Token Factory | Sees the work photo and describes evidence; 105B evaluates that evidence against step criteria. |
| Step understanding check | Sarvam Prism | Classifies a learner’s answer with a confidence-gated, optional check; no generated output or mastery claim. |
| Build-time localization | Mayura v1 | Translates seed text ahead of time. No runtime translation call. |

Sarvam Document AI is document parsing/OCR, not a general visual inspection model. The adapter uses Token Factory's multimodal model for photos instead. Model availability can depend on the Sarvam account; adapters and model IDs are centralized in `lib/sarvam.ts`. Live credentials are required to perform end-to-end provider verification.

## The visual review

A review contains concrete visible observations, one actionable correction, and a state: aligned, retry, retake, or unverified. Blurry, poorly lit or uncertain photos request retakes. No numerical confidence or claims of hidden defects, taste, temperature, safety, or certified proficiency. Photos of hot cookware should only be taken when safe; never hold a phone over a hot stove.

## Offline / cached mode

The three complete seed lessons work in English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia. With demo mode enabled no outbound requests are made. A bundled eSpeak synthesizer reads the lesson locally (the badge says offline voice, not Bulbul). Voice questions have a visibly labeled offline transcript; a learner may edit it or type instead. Photo review returns explicitly unverified example guidance, not an invented description of an uploaded image. Custom curriculum generation requires live service.

The initial release includes editorial translations in `lib/skills.ts` and a separate checked-in Mayura output file (initially empty). They must not be represented as API-generated unless actually generated. To generate and commit authentic Mayura output, use a privately configured key **in an environment that can access Sarvam**:

```bash
# One limited trial
npm run seed -- --skill=chai --language=hi-IN
# Complete all 30 skill-language pairs (uses API credits)
npm run seed
```

The script saves after each pair, skips completed pairs, supports `--force`, and uses the same centralized adapter. Review generated language quality and commit `lib/mayura.generated.json`. A key stored exclusively in a deployed Vercel environment is not accessible to the local generator.

## Error catalogue

Errors returned by API routes include a stable `code` and readable `error` string. The UI preserves the current lesson and displays the reference code. Live coach, transcription, photo and reflection failures return recoverable error codes rather than fabricated results. Narration alone can fall back to clearly labeled local speech synthesis. Offline practice is intentionally unverified; custom curriculum failures never substitute a different skill or pretend to succeed. Server logs contain only category and status, not API keys or learner inputs.

| Codes | Meaning / recovery |
| --- | --- |
| CUR_001 / CUR_002 | Malformed curriculum / incomplete step. One automatic repair attempt, then retry or select a starter skill. |
| CUR_003 / CUR_004 | Unsafe skill / live generation unavailable. Choose a low-risk workshop task. |
| API_001 / API_007 | Missing configuration / provider authentication. Administrator checks server credentials. |
| API_002 / API_003 / API_006 | Request limit / timeout / provider unavailable. Wait or use clearly marked cached guidance. |
| API_004 / API_005 / API_008 | Invalid response / empty answer / truncated output. Regenerate within the bounded retry policy. |
| API_009 / API_010 | Provider rejected the request / provider billing or credits issue. Retry only when appropriate or choose saved practice. |
| STT_001 / TTS_001 | Missing transcript / audio. Record again, type, or read the text. |
| VIS_001 / REF_001 / LANG_001 | Incomplete photo, reflection, or translation result. Retry the relevant action. |
| REQ_001 / REQ_002 / REQ_003 | Invalid text, language, or step/skill. Correct input or restart the lesson. |
| REQ_004 / REQ_005 / REQ_006 | Unsupported upload, excess size, or unknown route. Select a valid smaller file or action. |
| SYS_001 / SYS_002 | Connection interruption / unexpected failure. Retry without losing practice progress. |

Model reasoning is disabled for short teaching and structured output calls to avoid consuming the generation budget before the JSON is produced. Curriculum generation validates every required step and reflection field before entering the learning room.

Provider contracts: [Chat completions](https://docs.sarvam.ai/api/token-factory/chat-completions), [Saaras REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api), [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul), [Token Factory image-capable models](https://docs.sarvam.ai/api/token-factory).

## Efficiency and caching

- Stable operation-specific prompt prefixes and versioned `prompt_cache_key` for Sarvam 105B; `x-session-affinity` for Gemma4 only, with the opaque apprenticeship UUID.
- Unnecessary generated example replies are not requested; only real lesson instructions, criteria, questions, and reflection are generated. Recent coaching history is capped; no full journal or example fields are sent to the chat model.
- Exact successful curriculum, coaching, narration, reflection, and repeat photo responses are reused for the same scope and inputs. Microphone transcripts are not cached server-side. Concurrent identical requests share a provider call. Warm cache keys are hashed and values are limited to 96 entries/12 MiB for ten minutes. Media bytes are never retained; only identical media digests and response values are cached in memory. The signed-in durable text cache is described below.
- `cacheHit` means genuine successful response reuse; `cached` continues to identify offline/demo content. Errors and refused or invalid curricula are not cached. No model output is put into a public HTTP/CDN cache.
- Live speech uses compact MP3, offline speech WAV. Browser photos are resized on-device; no model request is sent before the learner asks for review. Voice replies are narrated on demand or for a newly received reply, not automatically for old conversation history.

Provider prompt-cache savings depend on actual repeated prefix lengths, model and provider routing. `SARVAM_LOG_USAGE=true` reports returned cached-token usage; no savings are claimed without live metrics. See [Sarvam session affinity](https://docs.sarvam.ai/api/token-factory/chat-completions#session-affinity-for-multi-turn-conversations).

## Check model credentials

The status route reports whether live mode is configured, not whether the provider accepted a key. With a private key configured on a local or trusted runtime, execute:

```sh
npm run check:models
```

The script sends only synthetic inputs, checks curriculum (105B), MP3 narration (Bulbul), its transcript (Saaras), synthetic image review (Gemma4 + 105B), and one Hindi translation (Mayura). It reports pass/fail and duration, does not print keys or raw output, and consumes a small number of live API calls. Mayura seed generation is separate.

## Validation

```bash
npm run typecheck
npm test
npm run build
```

Tests cover all 33 localized lessons, session progress, offline-vs-live evidence, offline synthesis, API error handling, curriculum repair, scoped caching, request deduplication, and mocked provider contracts. CI runs these checks on pushes and PRs. Live testing with an actual Sarvam key remains necessary to verify account-specific model access and current response behavior.

## Demo

See [DEMO.md](DEMO.md) for the 90-second video script and recommended real-photo test.

Built for the Sarvam Year-End Hackathon · Learn a New Skill.

## V5 — Neon accounts and personal workspace

Firebase has been removed; Shagird uses Neon Postgres with Managed Better Auth. No Supabase or separate authentication database is required. The guest mode continues to save practice locally. DEMO_MODE=true disables all cloud calls.

### Connect a dedicated Neon project

1. Create a dedicated Neon project in a supported AWS region near your Vercel deployment. Enable Managed Better Auth on the same project/branch.
2. In the Neon console, enable email/password and configure verification/password-reset email delivery. Shagird follows managed Better Auth’s verification policy; require email verification in Neon when production email delivery is ready. Add your exact Vercel domain as a trusted domain; allow localhost only for development.
3. Set server-only environment variables:
   - `DATABASE_URL`: pooled connection string for the dedicated Neon project/branch.
   - `DATABASE_URL_UNPOOLED`: optional direct migration connection string.
   - `NEON_AUTH_BASE_URL`: the same branch's managed authentication URL.
   - `NEON_AUTH_COOKIE_SECRET`: randomly generated secret at least 32 characters, e.g. `openssl rand -base64 32`. Never commit any credential.
4. Run `npm run db:migrate` against **only** the dedicated Shagird database, or apply the reviewed `db/001_initial.sql` in the Neon SQL editor. It creates the profile, learning record and response-cache tables and row-level policies. Application routes also enforce the verified UID in every query.
5. Set `DEMO_MODE=false`, preserve the existing Sarvam API key, and run `npm run dev`. Verify sign-up, verification, remembered login, password reset, save and resume using two independent accounts. Configure cookie/session duration in Neon Auth; the UI passes the remember-me choice. Signed session data is cached for 60 seconds.

The frontend uses Next.js 16 because the pinned Neon Auth SDK requires Next.js 16+. Guest and cloud records remain separate; no Firebase data was migrated. A signed-in journal currently shows the 100 most recently updated records. Edits to the same record from multiple devices are last-write-wins. Raw photographs and recordings are never stored in the journal.

### Performance

- One initial account/workspace/model-status request; a separate status endpoint remains for retries.
- Versioned, canonical SHA-256 exact-input cache, 96 warm entries and 12 MiB. Coalesces simultaneous requests in the same process.
- Authenticated plans, coaching and reflections use an indexed, UID-isolated Neon cache with a 24-hour reuse TTL (up to 100 entries per user). Expired entries are cleaned when that learner next writes; for global cleanup, schedule a privileged nightly deletion of expired cache entries on the dedicated DB. Cache lookup times out after 1.5 seconds; failure never blocks inference. Writes run after the response.
- Narration has a bounded, in-memory browser cache cleared during account changes; duplicate photo uploads use content digests in the warm cache. No raw image/audio is persisted. No public CDN cache contains private responses.
- Stable Sarvam system prompts and versioned operation cache keys; actual provider cache reuse is dependent on the provider. Enable `SARVAM_LOG_USAGE=true` to observe cached token counts without logging learner content.
- `npm test` covers local PostgreSQL table and policy behavior, safe guest mode, adapter behavior, and cache logic. Live Neon/Sarvam verification must be performed using your credentials.

Interactive plan generation requests clarification when a goal is broad, previews the step sequence and tools, and starts a learning room only after learner confirmation. Offline practice stays clearly labeled.


## V6 stabilization and release scope

- Courses: save a plan before starting, resume, archive/restore, delete, set a deadline and a practice reminder. Course language changes preserve the session ID, step indices, practice evidence and original conversation language. Seed lessons use bundled localized content; generated courses use a single structured translation request and retain previous translations.
- Voice: 24-second independently encoded REST clips are transcribed in order while the microphone remains active (up to five minutes per turn); the waveform is driven by microphone samples. Optional auto-send submits completed voice turns; sample/partial transcripts remain editable. This is turn-based chunked voice, not a realtime duplex WebSocket. Recording stops active spoken playback.
- Cache: guest plan/translation/voice successes use versioned, bounded IndexedDB (24h, 32 entries, 8 MB). A tab's guest session ID survives refresh. Personal account data never uses the persistent guest response cache; clearing response cache preserves courses. Offline course records are stored locally; the service worker caches only the public shell and static assets once visited. Offline voice requires previously cached audio; a first offline visit is not supported.
- Reminders: installable manifest and service worker for notification clicks; opt-in browser notifications while the app runs, plus downloadable calendar events with alarms. No closed-browser push scheduler is provisioned. Dates and reminders are stored with the course, no Neon required.
- Router: optional economy and balanced chat models may be configured after checking access, language quality and pricing. Primary model remains 105B for plans, vision feedback and reflection; invalid or rejected plans get one validated Gemma4 recovery attempt. Route short eligible coaching by active load, latency, failures and configured optional INR pricing; at most one model fallback (back to the primary from an optional model, or to Gemma4 from the primary). Models can request escalation. Safety prompting and structural checks reduce—not eliminate—incorrect answers. Vision retains evidence-grounded two-pass assessment. Short mentor, reflection and photo feedback requests reserve enough output tokens for reasoning and reject truncation, with a bounded model fallback.
- Costs: set `SARVAM_MODEL_PRICES` to a JSON map of model IDs to input/output/cached prices in INR per million tokens. Set `SARVAM_LOG_USAGE=true` for content-free token, latency and estimated-cost logs. Usage counts and rate limits are process-local, not distributed per-user budgets. HTTP 400/422 chat errors receive one minimal-payload retry, cached for 10 minutes per warm model/response mode on success. Authentication, payment and rate-limit failures do not retry. Provider prompt caching remains opt-in; `SARVAM_DISABLE_REASONING=false` is a compatibility escape hatch. Verify model IDs and pricing against current Sarvam docs before enabling alternatives.
- Privacy: no browser persistence of raw microphone recordings or photo bytes; server no longer caches voice transcripts by content hash. Cross-site AI POSTs are rejected, uploads are size-bounded, origin checks remain mandatory for account writes, and cloud records remain isolated by verified identity.
- Release checks: `npm ci && npm run typecheck && npm test && npm run build`. Before production, run `npm run check:models` with a private live API key, test real microphone and photo interactions on target phones, verify Neon Auth only when configured, review usage costs, and validate live deployment. No deployment configuration is changed by this release.

### Release recovery

The public `/api/status` endpoint includes the deployed commit prefix (`release`). It reports configuration, not live provider verification. If curriculum generation fails, the learner can explicitly choose a localized saved practice lesson; cached guidance is not live vision evidence. The account route uses managed Neon sessions by user ID and never fabricates a successful registration or verification. Account and provider diagnostics contain fixed status categories rather than raw provider responses.

## Mobile and efficiency refinement

- Responsive layout switches to a fixed safe-area-aware navigation bar on handheld screens, with a compact header and stacked learning panels.
- Plan clarification preserves the original goal and sends the selected focus topics together. Daily practice time is separate from total course duration.
- Typed mentor replies no longer generate speech automatically unless hands-free mode is enabled. Reading a reply does not incur a TTS request; pressing Listen does. Existing scoped caches remain in place.
- Set `SARVAM_CONVERSATIONS=true` to trial the Sarvam conversational model for eligible short, low-risk questions. Keep it disabled until the multilingual live benchmark passes.
- `SARVAM_LOG_USAGE=true` enables structured server-only model, cache and audio-volume logs. Truncated billed completions count in usage totals. Audio upload bytes are not audio duration and cannot establish STT charges; TTS character counts are estimates, not invoice totals. No request text or audio content is included in the new telemetry.
- The current browser reminders run while the app is open, including when it returns to the foreground. Calendar export remains the closed-app alternative; true scheduled background Web Push requires subscriptions, VAPID credentials, and a scheduler and is not part of this increment.
- Post-release backlog (not shipped features): production usage reconciliation, multilingual model benchmark, schema-constrained generation, scoped semantic caching and durable usage aggregation. Real-device mobile QA remains a release verification task. Do not claim cost savings before measuring them.

### Shaagird brand and local-first course refinements

The customer-facing name is **SHAAGIRD**. Internal storage keys, API names, repository name and existing database tables are intentionally retained so that earlier saved courses and accounts remain compatible.

- The original green/ivory palette and warm accents are restored. The navigation uses a text-only SHAAGIRD wordmark; the PWA icon is a typographic S.
- Language selection is visible inside the learning room. Changing language preserves completed steps, previous mentor replies, and photo feedback language. Course preferences can update daily time, voice mode, deadline and reminders without regenerating the curriculum.
- Playback uses a matching, explicitly local device voice first, with online fallback when no compatible device voice is available; the user can choose online voice directly. Browser/OS language packs determine which voices work. Device voice playback failures are reported instead of silently retrying through paid speech.
- Quick help displays existing step instructions, checks and materials with no provider call. Personal notes are stored with course progress. The photo preflight uses a tiny local image sample to suggest brighter/darker or higher-resolution images; it never decides whether the learner's work is correct.
