# Decisions
One line each: date, decision, why. Newest last.

- 2026-12-23: Docs are AGENTS.md, SPEC.md (index), specs/ (max 40 lines each) and DECISIONS.md. Why: Ryan reads everything; agents load only what they need.
- 2026-12-23: Every PR gets an independent fresh-context review for scope, drift, security and tests; the author addresses findings. Why: catch drift and security issues before merge.
- 2026-12-23: Agents merge once review passes, except design decisions, which Ryan approves from screenshots. Why: keep momentum; Ryan owns the look and feel.
- 2026-12-23: Ryan renders the characters; agents spec only what the game needs from a model. Why: Ryan owns the art.
