# Decisions
One line each: date, decision, why. Newest last.

- 2026-12-23: Docs are AGENTS.md, SPEC.md (index), specs/ (max 40 lines each) and DECISIONS.md. Why: Ryan reads everything; agents load only what they need.
- 2026-12-23: Every PR gets an independent fresh-context review for scope, drift, security and tests; the author addresses findings. Why: catch drift and security issues before merge.
- 2026-12-23: Design and mockup decisions need Ryan's approval from screenshots. Why: Ryan owns the look and feel.
- 2026-12-23: Ryan renders the characters; agents spec only what the game needs from a model. Why: Ryan owns the art.
- 2026-12-23: Design for players under 13 (COPPA). Why: Ryan expects children to play.
- 2026-12-23: v1 has no login; identity is an anonymous app-generated ID; optional parent account later. Why: no personal info means no parental consent needed (COPPA 312.5(c)(7)); Toca Boca World shipped this way.
- 2026-12-23: Generated usernames (pick of 3 with rerolls) instead of typed names. Why: child safety.
- 2026-12-23: No aging or growth. Why: Ryan; keeps one render per creature and keeps genomes immutable.
- 2026-12-23: v1 is a controlled beta with a limited invited group, not a public store launch. Why: Ryan.
- 2026-12-23: Defer Apple Declared Age Range and Google Play Age Signals out of v1, possibly never. Why: Ryan.
- 2026-12-23: No parent gate in v1. Why: Ryan; parental gate only if we add purchases or outside links, or list in a Kids category.
- 2026-12-23: No Confirm All that broadcasts nearby requests; bulk is Accept all pending only. Why: Ryan; avoid spam and noise in crowds; mutual intent stays deliberate.
- 2026-12-23: Design friends before circles. BLE adds a time-limited encounters list; friendship comes from a request and accept, or from an in-person QR scan. Why: Ryan; a real-world meeting can become a friendship without a lasting stranger channel; QR is the direct in-person path; no NFC because iOS does not allow third-party peer-to-peer NFC.
- 2026-12-23: Circles are built after friends and layered on friends. Why: Ryan; friends are the base social model.
- 2026-12-23: Friends do not show creatures remotely and do not breed or trade remotely. Remote breeding and trading happen only inside circles. Friends in the same room can see creatures, breed, and trade. Breeding requires same-room friends or a shared circle. Why: Ryan; friendship is how you meet; circles are the trust gate for remote play, which incentivizes forming circles.
- 2026-12-23: Creatures have no individual names or nicknames and cannot be renamed; a creature is shown by its species name only. Why: Ryan; no free text; keeps it simple; species identity is the point.
- 2026-12-23: Each breed gives both players an egg. Each egg is rolled independently from the same two parents with a separate seed, so the offspring are full siblings with different genes and cannot breed together. Why: Ryan; fair; no fighting over one egg; encourages new bloodlines.
- 2026-12-23: Block breeding pairs within two generations: parent-child, grandparent-grandchild, full siblings, and half siblings. Cousins and more distant relatives may breed with no special penalty. Why: Ryan; close kin stay blocked; shared ancestry already raises the chance hidden recessives express, including rare or dull traits.
- 2026-12-23: Ryan reviews the first few PRs himself before merge. Until he says otherwise, PRs wait for his approval even after independent review passes. Why: Ryan; confirm we're on the right track early.
- 2026-12-23: Creature age is tracked silently as a number and shown as hatched N days ago. No visual change and no effect on genes or stats. Why: Ryan; free bragging rights for old creatures; consistent with no aging or growth (COL-003).
- 2026-12-23: Care and maintenance are on hold and not in v1. No stat boosts. Why: Ryan; kids feel guilt over neglect mechanics; avoid daily-compulsion decay.
- 2026-12-23: Every creature has a generation number and a descendant count. History belongs to the creature and travels with it on trade or gift. Lineage shows counts and species, never who owns descendants. Why: Ryan; rewards founders of big family trees, breeding, and gifting without pressure; privacy for kids.
- 2026-12-23: Releasing sets a creature free into the wild. Nobody can rediscover, capture, or re-own it. Identity stays in lineage as released. No wild pool cap and no respawn. Why: Ryan; family trees never break; no farming or recapture loop.
- 2026-12-23: Gifting is allowed only to friends or fellow circle members, never to anyone else. No gifts to strangers or encounter-list entries. Why: Ryan; gifts follow real relationships, limits pressure and spam toward kids, and supports the community and circle incentives.
- 2026-12-23: Invite to a circle exists only on the friends list, per friend. Why: Ryan; you invite people you already know, so the action lives where they are.
- 2026-12-23: Invite exists only on the friends list; vote-out exists only on a circle's member list. The friends list has no vote-out. Why: Ryan; one clear place per action keeps screens simple for kids and avoids accidental or duplicate actions.
- 2026-12-23: No invite codes or links. A new player's first in-person QR friendship is the attribution and triggers a payout: each player gets their own egg, rolled independently from the same two parents, so the eggs are siblings with different genes (BRD-008). One first-friend payout per new device. No deferred deep links, attribution SDKs, or fingerprinting. Why: Ryan; replaces remote invite links; attribution stays in person and COPPA-safe; same on iOS and Android; mirrors the approved breeding payout.
