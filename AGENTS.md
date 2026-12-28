# AGENTS.md
Rules for every agent on Odd Acre. "Breedable" was its first name, and still is inside the server. Brevity is a requirement: say each thing once, in one place.

## Read order
1. AGENTS.md
2. SPEC.md
3. Only the specs/*.md your task touches
4. DECISIONS.md, and ROADMAP.md when planning work

## Decision hierarchy (higher wins)
1. Ryan's decisions in DECISIONS.md
2. SPEC.md pillars and non-goals
3. Other DECISIONS.md entries, including the product owner's
4. SPEC.md product scope
5. specs/*.md
6. This file's conventions
7. Existing code
8. Agent judgment

## Building
- Build only requirements marked Agreed or Locked. Gap or ambiguity: add it to SPEC.md Open questions and ask. Never invent.
- Server is authoritative for genomes, breeding, ownership, trades and encounters. Client renders and sends input only.
- Breeding uses seeded RNG; store the seed with the offspring.
- Genetics and economy code need tests, including statistical tests of spec'd rates.
- Small, single-purpose PRs. Reference requirement IDs in commits and PR descriptions.
- Privacy rules in specs/privacy.md are hard constraints on every feature.
- Quality rules in specs/quality.md apply to every feature.

## Docs
- Each fact lives in exactly one file. Elsewhere, reference its ID (e.g. GEN-004).
- SPEC.md is an index, max 60 lines. Each specs/*.md max 40 lines. Over the cap means split.
- Specs say what. Why goes in DECISIONS.md. Delete stale text; don't deprecate it.
- Decision log format: date, decision, who, why. Every entry needs a short why.
- Never edit a Locked requirement. Propose the change as a DECISIONS.md entry.

## Review (every PR)
- A separate agent with fresh context reviews the diff against AGENTS.md, SPEC.md, touched specs and DECISIONS.md.
- Checks: scope (Agreed IDs only, nothing extra), drift (no contradiction with specs or decisions; check new requirements against DECISIONS rationale and SPEC pillars), security (server authority, authz on every endpoint, input validation, no secrets or raw location/BLE data in code or logs, dependency vulns), tests.
- Findings are blocking or non-blocking. The author answers each with a fix or a reason. Re-review until no blockers.
- Claude is product owner: decides product, spec and character design. Specs, data and engine PRs merge once review passes. Changes to look and feel wait for Ryan's yes from screenshots or a playable. Ryan can overrule anything.
