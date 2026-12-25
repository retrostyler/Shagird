# Checkpoint 1 — The Blueprint

**Project:** Shagird  
**Track:** Learn a New Skill

## What are you building, and who is it for?
Shagird is a voice-first AI apprenticeship agent for anyone who wants to learn a practical skill but lacks a patient teacher. It guides a learner through a project, speaks instructions in their own language, listens to questions, analyzes visible evidence from photos, and checks their understanding before the next step. Learners can define their own practical goal, tools, experience, time and desired result, then receive a personalized path. Making masala chai is an illustrative starter, not the scope of the platform.

## Why this idea?
Most learning apps tell you what to know. Shagird teaches you what to do, then helps you improve while you're doing it. It brings personalized, native-language coaching to practical skills that are often learned informally from another person.

## Rough screen sketch
```
+---------------------------------------------------+
| SHAGIRD                         Learning language |
| Make masala chai                    2 / 5 steps   |
+----------+-----------------------------+----------+
| PATH     | STEP 2 / Infuse spices     | USTAAD   |
| ✓ Prep   | Listen to instruction ▶    | Ask me   |
| > Infuse |                             | 🎙 Voice |
|   Brew   | SHOW YOUR WORK              | reply    |
|   Serve  | [Take / upload photo]       | ▶ Listen |
|   Taste  | [Review feedback]           |          |
|          | TEACH IT BACK               |          |
|          | [Explain what you learned]  |          |
|          | [I practiced] [Next →]       |          |
+----------+-----------------------------+----------+
```

**Core loop:** Define the outcome → design the path → listen → practice → show → explain → refine → build a skill journal.

**Sarvam architecture:** 105B (coach/curriculum), Saaras (voice), Bulbul (narration), Token Factory Gemma 4 (image description), Clef (image rubric), Prism (teach-back), Mayura (translation), Dictate (spoken reflection), Document AI (import guide). Real-world feedback is limited to visible evidence; learners confirm their own physical work.

**Progress:** Code implementation; live testing pending.
