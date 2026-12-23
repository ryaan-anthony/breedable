# Decisions
One line each: date, decision, why. Newest last.

- 2026-12-23: Docs are AGENTS.md, SPEC.md (index), specs/ (max 40 lines each) and DECISIONS.md. Why: Ryan reads everything; agents load only what they need.
- 2026-12-23: Every PR gets an independent fresh-context review for scope, drift, security and tests; the author addresses findings. Why: catch drift and security issues before merge.
- 2026-12-23: Agents merge once review passes, except design decisions, which Ryan approves from screenshots. Why: keep momentum; Ryan owns the look and feel.
- 2026-12-23: Ryan renders the characters; agents spec only what the game needs from a model. Why: Ryan owns the art.
- 2026-12-23: Design for players under 13 (COPPA). Why: Ryan expects children to play.
- 2026-12-23: v1 has no login; identity is an anonymous app-generated ID; optional parent account later. Why: no personal info means no parental consent needed (COPPA 312.5(c)(7)); Toca Boca World shipped this way.
- 2026-12-23: Generated usernames (pick of 3 with rerolls) instead of typed names. Why: child safety.
- 2026-12-23: No aging or growth. Why: Ryan; keeps one render per creature and keeps genomes immutable.
- 2026-12-23: v1 is a controlled beta with a limited invited group, not a public store launch. Why: Ryan.
- 2026-12-23: Defer Apple Declared Age Range and Google Play Age Signals out of v1, possibly never. Why: Ryan.
- 2026-12-23: No parental gate in v1 (PRV-010, TEC-008 Deferred). No parent approval to meet a new player. Why: Ryan.
- 2026-12-23: Creatures have no names or nicknames and cannot be renamed. Shown by species name only. Why: Ryan.
- 2026-12-23: Friends first. In-person QR scan makes friends directly. BLE detections are anonymized, ~24h Proposed, and allow only a friend request or one-tap block. Incoming requests: accept one or accept all pending; no broadcast confirm-all. Why: Ryan.
- 2026-12-23: Remote friends see no creatures and cannot breed or trade. Same-room friends see all creatures and can breed and trade. Why: Ryan.
- 2026-12-23: Circles are opt-in, join only in person, and allow remote breed and trade. A player may join many circles. Each creature lives in one circle and can move. Stay only while at least one of your creatures is in the circle. Why: Ryan.
- 2026-12-23: Both players get a breed egg. Relatives within two generations are blocked. Why: Ryan.
- 2026-12-23: Friends list rows show username, remove friend, and Gift. Together now unlocks all creatures, breed, and trade. Gifting is friends or circle members only. Why: Ryan.
- 2026-12-23: Whether accepting a circle invite auto-adds friends is open. Why: Ryan.
- 2026-12-23: No new-player invites, codes, or links. A new player installs, meets in person, and scans the existing player's QR to become first friends. That first friendship gives both players an egg: one random starter species, each egg rolled separately from the starter gene pool; the two eggs are siblings. Why: Ryan.
- 2026-12-23: Invite-to-circle lives only on the friends list, per friend row. Vote-out lives only on a circle member list, per member, behind a confirm, visually low-key. Why: Ryan.
- 2026-12-23: Pending Bonuses is a merit-badge screen. Each badge is a short task that awards a new egg. States: locked or in progress with progress, and completed (egg earned, claimed). Badge list is not final. Why: Ryan.
- 2026-12-23: Pending Bonuses has no breeding badge. Breeding already produces an egg (BRD-008). Why: Ryan.
