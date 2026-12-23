# Breedable spec
Index of the product. Details live in specs/. Requirement status: Proposed, Draft, Agreed, Locked or Deferred.

## Pitch
A social mobile game (iOS, Android) where players collect, breed and trade creatures whose traits pass to offspring. The best traits come from players you meet in person.

## Glossary
- Genus: a group of species that can interbreed. No breeding across genera.
- Species: a distinct creature in a genus, with its own anatomy and model.
- Trait: an inheritable characteristic with a rarity tier.
- Genome: a creature's full set of alleles. Expressed alleles are its traits.
- Hybrid: not in the product yet. Cross-species offspring follow GEN-011.
- Encounter: BLE proximity that adds a player to a time-limited encounters list.
- Friend: a mutual accepted connection. QR can create friendship directly in person.
- Circle: an opt-in group. Details: specs/circles.md.

## Pillars
TBD

## Non-goals
TBD

## Scope
Initial release goes to a limited invited group, not a public store launch. No parent gate. Meeting a new player does not need parent approval. Care and maintenance are not in the product yet (COL-006).

## Specs (planned)
Order: see ROADMAP.md.
- specs/tech.md: stack, architecture, data model
- specs/privacy.md: identity, child privacy, data limits
- specs/quality.md: non-functional requirements
- specs/names.md: genus, species, and username naming
- specs/genetics.md: genome, traits, rarity, inheritance, mutation
- specs/creatures.md: genera, species, content scale, what the game needs from a model
- specs/collection.md: collection grid, creature detail, age, lineage
- specs/breeding.md: pairing rules and offspring
- specs/encounters.md: encounters list, friend requests, QR friendship, friends list
- specs/trading.md: trades, gifts, and economy
- specs/circles.md: opt-in circles, remote circle trade and breed, gifts
- specs/releasing.md: releasing a creature into the wild
- specs/onboarding.md: first-run journey to the social loop
- specs/hybrids.md: cross-species model and skin generation

## Open questions
- How do new players get their first creatures? First-friend eggs (ONB-004) give a generation-0 egg from a starter genome pool. Still open: starter choice (ONB-001, ONB-002), and whether players can find creatures solo (wild spawns or daily eggs) or only via other players.
- Lawyer review of specs/privacy.md before launch.
- Trading: creature-for-creature only? Gifting: lifetime cap, in-room only or also remote, and circle gift cap per recipient?
- Pending bonuses badge list (ONB-008): which bonuses exist and how often each repeats? A per-friend bonus is one candidate, not an automatic payout. Suggestions only, not decided: first circle joined, first trade, first gift.
- Per-pair breeding-request cooldown base duration, decay gap, and decay rate (BRD-005)? Suggestions only, not decided: 30 min base; after 24h with no requests between the pair, drop one doubling step per day until back at base.
- First-friend payout: how does the optional gift creature fit now?
- Reward design for passing encounters. Daily passing-encounter cap? Nearby list cap at school scale?
- Crowds: notification limits per hour? Room mode and room size cap?
- Encounters list window length? Friend list cap? One-tap block on an encounter, as mocked up?
- Releasing: confirm step before release? Descendant count: all descendants, or direct children only?
- Novelty bonus size (BRD-011), tied to rarity and mutation odds? Proposed, confirm: shimmer only when the bonus truly applied, never a fake near-miss (BRD-013).
- Genetics: render approach and gene-slot-to-art mapping (GEN-013)? Rarity odds, mutation rate, and confirm GEN-011?
- Circles: group-size sweet spot, multi-circle activity bonus thresholds, and how spreading creatures across circles should work?
- Circles: last-creature leave grace period or confirm, including whether releasing the last creature removes the player? Does an invite still require an in-person join (CIR-002)?
- Circles: health formulas, weights, visibility, and inactivity decay? Vote-out quorum, cost, rejoin, and abuse safeguards?
