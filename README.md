# Shagird

**Your AI ustaad. Learn by doing.** Shagird is a voice-first, multilingual apprenticeship agent for practical skills. It guides a learner through a project, answers spoken questions, reviews photographs of their work and checks conceptual understanding.

Sarvam Year-End Hackathon — **Learn a New Skill**.

## Run locally

Node.js 22+ required.

```bash
npm ci
cp .env.example .env.local
# Add your own SARVAM_API_KEY to .env.local. Never commit it.
npm run dev
```

Open http://localhost:3000. With no key, the English curated practice lessons are usable without AI; AI features clearly report that credentials are required. No mock feedback is ever presented as a real result.

```bash
npm test
npm run build
npm start
```

## Flagship demo

1. Choose **Make a cup of masala chai** and a learning language.
2. Hear the ustaad narrate the step. Ask a question with the microphone.
3. Safely photograph the completed work; Shagird reviews visible evidence.
4. Explain the concept in your own words. Get feedback, then personally confirm practice.
5. Repeat, then export the learning journal.

Paper folding, pencil shading and custom low-risk curricula are beta modules. The flagship is chai; full live verification is pending.

## Model architecture

| Service | Essential job |
|---|---|
| Sarvam 105B via Token Factory | Personalized curriculum and native-language mentor |
| Saaras v4 | Transcribe spoken questions |
| Bulbul v4 Flash | Speak step instructions and mentor replies |
| Token Factory Gemma 4 | Describe observable photographic evidence |
| Clef | Classify photo evidence against a visible rubric |
| Sarvam Prism | Evaluate conceptual teach-back (not practical safety) |
| Dictate | Turn a spoken explanation into editable text |
| Mayura | Translate the current instruction during practice |
| Document AI | Import written recipes/manuals as contextual source text |

Document AI is a document parser, not a general-purpose visual inspection model. Real-world photos are processed by the multimodal models served via Sarvam Token Factory. All provider APIs use the same Sarvam key. Distinct product eligibility is determined by hackathon organizers, not by the number of model IDs.

```
Learner → Next.js Learning Room → /api/[action] (Node runtime)
                                    │
                 ┌──────────────────┴─────────────────┐
           Speech APIs                      Token Factory / Doc AI
         Saaras · Bulbul                 105B · Gemma · Clef · Prism
           · Dictate                           Mayura · Document AI
                                    │
                            Coaching + practice evidence
                                    │
                          Local learning journal
```

## Deploy on Vercel

Import the GitHub repository as a Next.js project. Use Node 22+ and set `SARVAM_API_KEY` in the deployment project's server-side environment variables; do not prefix it with `NEXT_PUBLIC_`. Optional `MAX_API_CALLS` caps requests per running instance. The app uses Node API routes with a 60-second max duration. Device photos are resized to 1024px and compressed before upload; voice clips are limited to 15 seconds.

Serverless instance caps are not a distributed quota or abuse prevention system. Monitor usage and enforce a deployment-level budget and rate limit before sharing widely. Actual selected platform limits must be verified at deployment.

## Privacy and safety

- No account or database. Progress and feedback persist locally in the browser. Uploaded photo bytes aren't retained in the journal.
- Submitted text, audio, and photos are sent to Sarvam for processing. Avoid sensitive data.
- Images provide visible evidence only: temperature, taste, torque, hidden defects, electrical state and safety cannot be certified from images.
- The first release is limited to low-risk projects. Physical completion is explicitly self-reported; no AI certification is issued.
- Ten Indian languages plus English are selectable; live model and voice support across all ten must be verified before claiming language points.
- No fake AI, fake certificate or fake demo points.

## Current status

Implemented Next.js UI and server adapters, curated practice mode, photo and voice capture, localized curriculum generation, translation, document import, learning journal. Unit tests and production build pass. **Live provider calls, mobile browser verification and deployment remain pending.**

## Official Sarvam references

- https://docs.sarvam.ai/api/token-factory/chat-completions
- https://docs.sarvam.ai/api/token-factory/models/gemma-4-31b
- https://docs.sarvam.ai/api/token-factory/models/clef
- https://docs.sarvam.ai/api/token-factory/decisions-api
- https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview
- https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api
- https://docs.sarvam.ai/api-reference/dictate/clip
- https://docs.sarvam.ai/doc-ai/parse/overview
