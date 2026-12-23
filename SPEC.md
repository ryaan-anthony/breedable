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
- Encounter: a verified in-person meeting of two players. Unlocks breeding and trading between them.
- Circle: an opt-in group. Details: specs/circles.md.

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
- specs/encounters.md: BLE discovery, showcases, in-person verification
- specs/trading.md: trades and economy
- specs/circles.md: opt-in circles, remote circle trade and breed, gifts
- specs/onboarding.md: first-run journey to the social loop
- specs/hybrids.md: cross-species model and skin generation

## Open questions
- Can players find creatures solo (wild spawns or daily eggs), or only via other players?
- Do encounters with a new player need parent approval?
- Lawyer review of specs/privacy.md before launch.
- Breeding: lifetime limit yes/no?
- Breeding: how strict is the relative rule?
- Breeding: does each player get an offspring?
- Trading: creature-for-creature only in v1?
- Circles: does shared membership replace BRD-006's active encounter for remote breed and trade?
- Circles: grace period, or warn/confirm, before leaving when the last creature leaves a circle?
- Circles: does an invite still require an in-person join?
- Circles: group-size sweet spot?
- Circles: multi-circle activity bonus thresholds?
- Circles: each creature lives in one circle, so multi-circle play means spreading creatures. How should that work?
- Circles: gift lifetime cap per recipient?
- Circles: health formulas and weights?
- Circles: is health visible to members?
- Circles: health decay for inactivity?
- Circles: vote-out quorum, cost, rejoin rules, and abuse safeguards?
- Circles: does releasing the last creature in a circle remove the player?
- Does accepting a circle invite from the friends list (CIR-010) or a new-player invite (ONB-004) automatically make the two players friends?
