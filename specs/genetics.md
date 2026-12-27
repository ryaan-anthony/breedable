# Genetics
Status: Agreed. Server authority: TEC-002. Genome fixed after hatch: COL-003. Same genus: BRD-001. Tests: QLT-009.

- GEN-001 Agreed: Every genus has the same eight gene slots: color, pattern, pattern color, eyes, crest, tail, size, aura. All genera start from the gene list below.
- GEN-002 Agreed: Each slot holds two alleles (diploid). An allele belongs to one slot. Genes never cross genera (BRD-001).
- GEN-003 Agreed: Visible variants per species MUST be at least 200,000. The starting gene list gives about 4.3 million.
- GEN-004 Agreed: For each slot, each parent passes one of its two alleles at random (50/50).
- GEN-005 Agreed: Color is codominant: two different colors both show. Every other slot is dominant/recessive with alleles ranked, commoner over rarer. So rare looks can be carried hidden and appear in a later offspring.
- GEN-006 Agreed: After inheritance, each offspring slot has a 2.5% chance to replace one inherited allele with one rolled from that slot's pool. New-partner bonus: BRD-011.
- GEN-007 Agreed: A mutation rolls a tier first, by weight: Common 50, Uncommon 30, Rare 14, Epic 5, Legendary 1. Tiers the slot lacks are skipped.
- GEN-008 Agreed: Each allele has a tier: Common, Uncommon, Rare, Epic, or Legendary.
- GEN-009 Agreed: A creature is as rare as the rarest gene you can see on it.
- GEN-010 Agreed: Same-species parents produce that species.
- GEN-011 Agreed: Cross-species parents (same genus, BRD-001) produce an offspring of one parent's species, chosen 50/50. Hybrids deferred to specs/hybrids.md.
- GEN-012 Agreed: Offspring genome = f(parent genomes, seed, algorithm version, new-partner bonus on or off, circle boost). Store seed, version, bonus flag and boost on the offspring. Same inputs reproduce the same genome.
- GEN-013 Agreed: Every visible gene has a visible effect. Drawing rules: specs/creatures.md.
- GEN-014 Agreed: Unit tests and statistical tests cover inheritance ratios and mutation rates (QLT-009, QLT-010).
- GEN-015 Agreed: A creature's hidden gene shows as "?" to players until an offspring shows it. The hatch screen shows which parent each look came from and marks hidden genes and mutations.
- GEN-016 Agreed: Each new player gets one heirloom: a Rare or Epic gene in pattern, eyes, crest, tail or aura. Their starter has two copies, so it shows and every offspring inherits a copy unless it mutates.
- GEN-017 Agreed: Starter-pool and first-friend eggs hold only Common and Uncommon genes. Rare and better come from heirlooms and mutation. Legendary comes only from mutation.
- GEN-019 Agreed: A player's first egg is random: every Common and Uncommon look has the same chance to show, except auras, which stay less common. The heirloom comes on top (GEN-016). The guide's creature shares no shape, body color, pattern, crest or tail with it.
- GEN-020 Agreed: An offspring should never pass for a copy of a parent. If a roll does, the server rolls again, a few times at most. A second roll can't add a mutation or change which Rare or better genes it shows or carries. The egg with the guide is held to more: it doesn't have a parent's shape and body color together.
- GEN-018 Agreed: Before breeding, players see sample offspring drawn only from genes they know about. No odds are shown.

## Gene list
Most to least dominant. C Common, U Uncommon, R Rare, E Epic, L Legendary.
- Color (codominant): Clay C, Fern C, Sky C, Honey C, Plum U, Coral U, Frost R, Midnight E, Sunrise L
- Pattern: Plain C, Spots C, Stripes U, Patches U, Swirls R, Rings R, Stars E
- Pattern color: Cream C, Cocoa C, Berry U, Mint U, Gold R, Glow E
- Eyes: Hazel C, Blue C, Violet U, Green R, Silver E
- Crest: Tuft C, Nubs C, Feelers U, Curls U, Antlers R, Spire E, Plumes L
- Tail: Stub C, Puff C, Fan U, Ribbon R, Lantern E
- Size: Medium C, Little C, Large U
- Aura: None C, Sparks U, Bubbles R, Fireflies E, Aurora L
