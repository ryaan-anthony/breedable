# Odd Acre spec
Index of the product. Details live in specs/. Requirement status: Proposed, Draft, Agreed, Locked or Deferred.

## Pitch
A social mobile game (iOS, Android) where players collect, breed and trade creatures whose traits pass to offspring. The best traits come from players you meet in person.

## Glossary
- Genus: a group of species that can interbreed. No breeding across genera.
- Species: a distinct creature in a genus, with its own anatomy and model.
- Trait: an inheritable characteristic with a rarity tier.
- Heirloom: the one rare gene each new player starts with (GEN-016).
- Offspring or hatchling: a creature made by breeding. Never "baby".
- Genome: a creature's full set of alleles. Expressed alleles are its traits.
- Hybrid: not in the product yet. Cross-species offspring follow GEN-011.
- Encounter: BLE proximity that puts two players in each other's meadow or other places for a few hours.
- Met: two players who have waved with each other (ENC-043). Friend: someone on the friends list. A real friend is another person, scanned in person.
- Match: two creatures whose owners picked each other. Each owner gets an egg (BRD-014).
- Hidden grove: a secret place shared by real friends (specs/circles.md).

## Pillars
1. Every hatch is a surprise. Looks come from genes, so offspring resemble their parents and hidden genes can appear.
2. You need each other. Everyone carries something rare that others want.
3. Easy to read. A child understands a creature by looking at it.
4. Kind by design. No guilt, no pressure, no losing what you love.

## Non-goals
Combat, purchases, chat, ads, streaks, public rankings, a global market, and creatures that suffer when you're away.

## Scope
Initial release goes to a limited invited group, not a public store launch. No parent gate. Meeting a new player does not need parent approval. Care and maintenance are not in the product yet (COL-006).

## Specs (planned)
Order: see ROADMAP.md.
- specs/players.md: who the game is for and how it should make them feel
- specs/tech.md: stack, architecture, data model
- specs/privacy.md: identity, child privacy, data limits
- specs/quality.md: non-functional requirements
- specs/names.md: genus, species, and username naming
- specs/genetics.md: genome, traits, rarity, inheritance, mutation
- specs/creatures.md: how creatures are drawn, genera, species, content scale
- specs/cast.md: every chosen creature, its family, release and build steps
- specs/collection.md: collection grid, creature detail, age, lineage
- specs/breeding.md: matching, nesting and offspring
- specs/encounters.md: meeting in the meadow, waves, QR friendship
- specs/friends.md: who has met, friends, and the friends list
- specs/trading.md: trades, gifts, and economy
- specs/circles.md: hidden groves for real friends
- specs/releasing.md: releasing a creature into the wild
- specs/residents.md: players run by the game, who keep the world alive
- specs/onboarding.md: first-run journey to the social loop
- specs/hybrids.md: cross-species model and skin generation

## Open questions
- Names library (specs/names.md) predates the fictional cast: replace its nature-themed genera and names?
- Topknots and Bigtails: is showing crest and tail genes beside their own top or tail right (CAST-030)?
- Lawyer review of specs/privacy.md and residents before launch. Does Bluetooth move earlier than M4?
- Pending bonuses (ONB-008): which badges exist, and can any repeat? Suggestions only: first grove, first trade, first gift.
- Crowds: notification limits per hour? Room mode and room size cap?
- Friend list cap? Meadow cap (ENC-009)? How many hours does a passing encounter stay (ENC-001)?
- Not built yet though agreed: the new-partner shimmer on an egg (BRD-012). Push (TRD-007, BRD-010).
