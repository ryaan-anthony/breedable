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
- Encounter: BLE proximity that adds a player to a time-limited encounters list.
- Friend: a mutual accepted connection. QR can create friendship directly in person.

## Pillars
TBD

## Non-goals
TBD

## v1 scope
Controlled beta with a limited invited group. Not a public store launch. No parent gate. Meeting a new player does not need parent approval. Care and maintenance are not in v1 (COL-006).

## Specs (planned)
Order: see ROADMAP.md.
- specs/tech.md: stack, architecture, data model
- specs/privacy.md: identity, child privacy, data limits
- specs/quality.md: non-functional requirements
- specs/genetics.md: genome, traits, rarity, inheritance, mutation
- specs/creatures.md: genera, species, content scale, what the game needs from a model
- specs/collection.md: collection grid, creature detail, age, lineage
- specs/breeding.md: pairing rules and offspring
- specs/encounters.md: encounters list, friend requests, QR friendship, friends list
- specs/trading.md: trades, gifts, and economy
- specs/releasing.md: releasing a creature into the wild
- specs/onboarding.md: first-run journey to the social loop
- specs/hybrids.md: cross-species model and skin generation

## Open questions
- How do new players get their first creatures? First-friend eggs (ONB-004) give a generation-0 egg from a starter genome pool. Still open: starter choice (ONB-001, ONB-002), and whether players can find creatures solo (wild spawns or daily eggs) or only via other players.
- Lawyer review of specs/privacy.md before launch.
- Trading: creature-for-creature only in v1?
- Gifting: lifetime cap, and in-room only or also remote?
- Does accepting a circle invite from the friends list (ENC-032) automatically make the two players friends?
- First-friend eggs: does the existing player get this egg for every new player they befriend, and is there a cap?
- Per-pair breeding cooldown duration (BRD-005)?
- Trade and breeding request expiry window (BRD-009, TRD-006)?
- Proposed: Quiet hours for trade/breeding request pushes: night 9 PM–7 AM and school 8 AM–3 PM Mon–Fri, device local time; no push during quiet hours, request still in the in-app inbox; queued pushes deliver when the window ends and the expiry clock starts on delivery. NY SAFE for Kids Act (effective Jan 25, 2027) bars notifications to under-18s 12–6 AM ET without parental consent; the night window covers that. Interacts with crowds notification limits per hour. Conflicts with Agreed expiry clock at creation (BRD-010, TRD-007).
- Push in v1: TEC-011 lists push as Later / maybe, but BRD-010 and TRD-007 imply push if permitted. Which wins?
- First-friend payout: how does the optional gift creature fit now?
- Reward design for passing encounters.
- Daily passing-encounter cap?
- Nearby list cap at school scale?
- Crowds: notification limits per hour?
- Crowds: room mode and room size cap?
- Encounters list window length?
- Friend list cap?
- Releasing: confirm step before release?
- Descendant count: all descendants, or direct children only?
