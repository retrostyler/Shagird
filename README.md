# Shagird

**Skills are earned. Not just watched.**

Shagird is a voice-and-vision apprenticeship room for learning practical skills by doing them. Designed for first-time cooks, makers, and learners who prefer speaking their own language over reading long instructions.

**Learn → Do → Show → Explain**

Start by entering a practical goal and choosing one of ten Indian languages (or English). Personalize your materials and time if needed, listen to a mentor, ask a spoken question, show a photo of your work, receive a concrete correction, and reflect on what you learned. Three seed projects remain available only in the offline practice selector. A local learning record preserves your practice and distinguishes actual photo reviews from self-reported or cached practice.

## Architecture

```
 Mobile / desktop browser
     │  localStorage: learning journal, language, progress
     │  canvas: 1024 px JPEG; microphone: 15 seconds
     ▼
 Next.js App Router (TypeScript + Tailwind + shadcn primitives)
     │  /api/{curriculum,coach,transcribe,speak,vision,reflect}
     ▼
 lib/sarvam.ts             | DEMO_MODE=true / no key / provider fallback
     │                     └─ lib/demo.ts + lib/skills.ts
     │                        localized cached responses + local speech
     ├─ Sarvam 105B: custom curricula, question answers, reflection
     ├─ Saaras: learner speech → text
     ├─ Bulbul: step / feedback text → speech
     └─ Token Factory Gemma4: work photo → visible observations
                       └─ 105B: observations + criteria → coaching
 Build-time only:
 scripts/seed.ts → Mayura → lib/mayura.generated.json → localized seeds
```

All network calls to Sarvam are server-side. No API key, account, database, or login is required on the client. A photo is sent only when the learner requests review; raw photo/audio is not saved in localStorage. The local journal stores text and review outcomes. Photos and recordings are processed by the API/provider in live mode.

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
| `MAX_API_CALLS` | Per-process call budget (default 250 for live app; seed script default 2500). |
| `SARVAM_LOG_USAGE` | Set to `true` to log model, operation and aggregate cached/input token counts (no prompt or learner content). |

Set server environment variables in your own Vercel project if deploying. Do not prefix the key with NEXT_PUBLIC_. No Vercel configuration or deployment is performed by this repository. Every API action uses Node runtime and a 60-second limit. Production build: `npm run build`; local production server: `npm start`.

**Live demo:** deployment URL to be supplied by the project owner.

## Sarvam integrations

| Capability | Model / service | Real job |
| --- | --- | --- |
| Curriculum, answers, reflection, photo coaching | Sarvam 105B | Creates personalized practice paths and responds to learner evidence. |
| Speech-to-text | Saaras v4 | Transcribes a microphone recording in the chosen language. |
| Text-to-speech | Bulbul v4 Flash | Speaks step guidance and answers aloud. |
| Photo observation | Gemma4 through Sarvam Token Factory | Sees the work photo and describes evidence; 105B evaluates that evidence against step criteria. |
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
- Exact successful curriculum, coaching, narration, and reflection responses are reused for the same opaque session and same input. Concurrent identical requests share a provider call. Cache keys are hashed; cache values are memory-only, limited to 96 entries/12 MiB and expire after ten minutes. A cold function instance has no previous cache. No photos, microphone recordings, or cached vision/transcription outputs.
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

## V4 personal workspace and accounts

Shagird now supports optional Firebase Authentication (email/password, email verification, password reset) and Firestore learning records. The guest flow remains fully local; explicit DEMO_MODE disables cloud accounts and Sarvam network requests. No Supabase instance is required.

1. Create a **dedicated Firebase project**, not a project used by another app.
2. Enable Email/Password under Authentication → Sign-in method. Configure verification/reset email templates and authorized domains.
3. Create a production-mode Firestore database. Deploy the provided `firestore.rules` to **this dedicated project only**. The browser has no direct Firestore access; the server verifies the session and scopes every document path to the authenticated UID.
4. Set the four Firebase server environment variables in Vercel or `.env.local`: `FIREBASE_API_KEY` (Firebase web API key), `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (service account credential; preserve newlines or escaped newlines). Never commit service credentials. Use a dedicated service account with only required Firebase Auth and Firestore permissions.
5. Set `DEMO_MODE=false` and your existing Sarvam key. Sign up, verify the email, sign in, practice, reload, and confirm the journal survives logout/login. Test a second account to confirm isolation.

The remembered session is an HttpOnly, SameSite=Lax cookie with Secure enabled in production; “Keep me signed in” lasts up to 14 days. Passwords are never saved by Shagird. Records contain plan, questions, feedback and reflections, not raw photos/audio. Guest records are separate from signed-in records and are not automatically transferred. The server displays the 100 most recently updated records per user. For a failed sync, the UI offers retry; avoid closing until saved. Cross-device concurrent changes to the same session currently use last-write-wins.

Interactive plan generation asks for clarification when the goal is broad, then previews the material list and step sequence before creating the learning session. The Sarvam planner uses the existing model adapter and prompt caching, rather than a second planning provider. The system does not present configured model status as proof that a provider call succeeded.
