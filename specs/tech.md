# Tech
Status: Proposed. Identity and data limits: specs/privacy.md.

- TEC-001 MUST: One codebase for iOS and Android, with small native BLE modules. Beta minSdk 31 (Android 12+) so Nearby devices does not require a location prompt.
- TEC-002 MUST: Authoritative game server API owns genomes, seeded breeding rolls, encounters and atomic trades. Rails suggested.
- TEC-003 MUST: Postgres stores players, creatures, lineage, encounters and trades.
- TEC-004 MUST: WebSockets carry two-player flows: breed approval and trade lock-and-confirm.
- TEC-005 MUST: Server genetics engine maps a genome to traits and rarity. Statistical tests cover spec'd rates.
- TEC-006 MUST: Server generates display names (PRV-006).
- TEC-007 MUST: Creature models and art by Ryan, served via CDN.
- TEC-008 Deferred: Client applies PRV-010. Out of v1.
- TEC-009 MUST: Host on AWS. Small internal admin tool for support and data deletion.
- TEC-010 MUST: Crash reporting is privacy-safe only.
- TEC-011 Later: AI hybrid pipeline, optional parent account (PRV-012). Trade and breeding request push: BRD-010, TRD-007.
