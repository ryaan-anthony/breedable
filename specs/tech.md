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
- TEC-009 MUST: Host on AWS. Small internal admin tool for support and data deletion.
- TEC-010 MUST: Crash reporting is privacy-safe only.
- TEC-011 Agreed: Push notifications ship in the product.
- TEC-012 Deferred: AI hybrid pipeline and optional parent account (PRV-012) are not in the product yet.
