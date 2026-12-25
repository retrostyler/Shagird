# Shagird

**Skills are earned. Not just watched.**

Shagird is a voice-and-vision apprenticeship room for learning practical skills by doing them. Designed for first-time cooks, makers, and learners who prefer speaking their own language over reading long instructions.

**Learn → Do → Show → Explain**

Start with masala chai, a paper boat, or a pencil-shaded sphere. Choose one of ten Indian languages (or English), listen to a mentor, ask a spoken question, show a photo of your work, receive a concrete correction, and reflect on what you learned. A local learning record preserves your practice and distinguishes actual photo reviews from self-reported or cached practice.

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

The three complete seed lessons work in English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia. With demo mode enabled no outbound requests are made. A bundled eSpeak synthesizer reads the lesson locally (the badge says offline voice, not Bulbul). Voice questions have a visibly labeled sample transcript; a learner may edit it or type instead. Photo review returns explicitly unverified example guidance, not an invented description of an uploaded image. Custom curriculum generation requires live service.

The initial release includes editorial translations in `lib/skills.ts` and a separate checked-in Mayura output file (initially empty). They must not be represented as API-generated unless actually generated. To generate and commit authentic Mayura output, use a privately configured key **in an environment that can access Sarvam**:

```bash
# One limited trial
npm run seed -- --skill=chai --language=hi-IN
# Complete all 30 skill-language pairs (uses API credits)
npm run seed
```

The script saves after each pair, skips completed pairs, supports `--force`, and uses the same centralized adapter. Review generated language quality and commit `lib/mayura.generated.json`. A key stored exclusively in a deployed Vercel environment is not accessible to the local generator.

## Validation

```bash
npm run typecheck
npm test
npm run build
```

Tests cover all 33 localized lessons, session progress, cached-vs-live evidence, offline synthesis, API error handling and mocked provider contracts. CI runs these checks on pushes and PRs. Live testing with an actual Sarvam key remains necessary to verify account-specific model access and current response behavior.

## Demo

See [DEMO.md](DEMO.md) for the 90-second video script and recommended real-photo test.

Built for the Sarvam Year-End Hackathon · Learn a New Skill.
