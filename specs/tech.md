# Tech
Status: Proposed. Identity and data limits: specs/privacy.md.

- TEC-001 MUST: One codebase for iOS and Android, with small native BLE modules. minSdk 31 (Android 12+) so Nearby devices does not require a location prompt.
- TEC-002 MUST: Authoritative game server API owns genomes, seeded breeding rolls, encounters and atomic trades. Rails suggested.
- TEC-003 MUST: Postgres stores players, creatures, lineage, encounters and trades.
- TEC-004 MUST: WebSockets carry two-player flows: breed approval and trade lock-and-confirm.
- TEC-005 MUST: Server genetics engine maps a genome to traits and rarity. Statistical tests cover spec'd rates.
- TEC-006 MUST: Server generates display names (PRV-006).
- TEC-007 MUST: The client draws creatures from the genome (CRE-001). The server never stores or sends creature images.
- TEC-008 Deferred: Client applies PRV-010. Out of scope.
- TEC-009 MUST: Host on AWS for launch; until then on Ryan's own server (server/DEPLOY.md). Small internal admin tool for support and data deletion.
- TEC-010 MUST: Crash reporting is privacy-safe only.
- TEC-011 Agreed: Push notifications ship in the product.
- TEC-012 Deferred: AI hybrid pipeline and optional parent account (PRV-012) are not in the product yet.

## Staying light with many players
- TEC-013 Proposed: Wandering is drawn on each phone and never sent. Creatures and people roam locally, so two phones in the same place may show them in different spots.
- TEC-014 Proposed: The server sends only what matters: who is here, and what people do together (wave, offer, swap, egg, gift). Two players doing something together get it at once (TEC-004). Everyone else in a circle gets one small update every few seconds, however much happened.
- TEC-015 Proposed: Home needs no live connection. It loads once, then only changes.
- TEC-016 Proposed: A phone loads a neighborhood of a big circle, a few dozen members at a time, not the whole circle. The place still looks its full size.
- TEC-017 Proposed: A creature is sent as its genes, a few dozen bytes. Species art ships with the app or a CDN, never from the game server.
- TEC-018 Proposed: Counts such as egg luck, liveliness and descendants are updated in the background as things happen, never recounted when someone looks.
- TEC-019 Proposed: Circle members never cause a push notification to everyone. Push goes only to the player asked or answered.
