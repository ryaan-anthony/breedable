# Breedable spec
Index of the product. Details live in specs/. Requirement status: Proposed, Draft, Agreed, Locked or Deferred.

## Pitch
A social mobile game (iOS, Android) where players collect, breed and trade creatures whose traits pass to offspring. The best traits come from players you meet in person.

## Glossary
- Genus: a group of species that can interbreed. No breeding across genera.
- Species: a distinct creature in a genus, with its own anatomy and model.
- Trait: an inheritable characteristic with a rarity tier.
- Genome: a creature's full set of traits.
- Hybrid: offspring of two different species in the same genus.
- Encounter: a Bluetooth detection of another player in the same room. Time-limited. Allows a friend request, not breeding.
- Friend: a player you met in person. Remote friends cannot see creatures or breed/trade. Same-room friends can.
- Circle: an opt-in group joined in person. Members breed and trade remotely.

## Pillars
TBD

## Non-goals
TBD

## v1 scope
Controlled beta with a limited invited group. Not a public store launch.

## Specs (planned)
Order: see ROADMAP.md.
- specs/tech.md: stack, architecture, data model
- specs/privacy.md: identity, child privacy, data limits
- specs/quality.md: non-functional requirements
- specs/genetics.md: genome, traits, rarity, inheritance, mutation
- specs/creatures.md: genera, species, content scale, what the game needs from a model
- specs/collection.md: collection grid and creature detail
- specs/breeding.md: pairing rules and offspring
- specs/encounters.md: BLE detections, QR friends, friend requests
- specs/circles.md: opt-in circles, remote breed and trade
- specs/trading.md: trades and economy
- specs/onboarding.md: first-run journey to the social loop
- specs/hybrids.md: cross-species model and skin generation

## Open questions
- Can players find creatures solo (wild spawns or daily eggs), or only via other players?
- Lawyer review of specs/privacy.md before launch.
- Breeding: lifetime limit yes/no?
- Trading: creature-for-creature only in v1?
- Do circle invite accepts auto-add friends?
- Gift: one-way creature transfer rules?
- Pending Bonuses: final badge list?
