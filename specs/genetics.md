# Genetics
Status: Proposed. Server authority: TEC-002. Genome fixed after hatch: COL-003. Same genus: BRD-001. Tests: QLT-009.

- GEN-001 MUST: A genus has a fixed set of gene slots shared by its species. v1 slots: base color, pattern, pattern color, eyes, horns/crest, tail, size, special/aura. Per-genus list TBD.
- GEN-002 MUST: Each slot holds two alleles (diploid). An allele belongs to one slot and one genus.
- GEN-003 MUST: Visible variants per species equal the product of distinct expressed outcomes per slot, and MUST be at least 200,000. Example counts TBD: 8×6×6×5×5×5×4×4 = 576,000 if each slot expresses one allele. Codominant slots add more outcomes.
- GEN-004 MUST: For each slot, each parent passes one of its two alleles at random (50/50).
- GEN-005 MUST: Each slot is dominant/recessive or codominant. Dominant/recessive: alleles are ranked; the higher-ranked allele is expressed. Codominant: two different alleles both express. A recessive allele can be carried hidden and appear in a later offspring.
- GEN-006 MUST: After inheritance, each offspring slot has a chance (TBD) to replace one inherited allele with an allele rolled from that slot's pool.
- GEN-007 MUST: The chance to roll a rarer-tier allele by mutation is lower. Per-tier rates TBD.
- GEN-008 MUST: Each allele has a tier: Common, Uncommon, Rare, Epic, or Legendary.
- GEN-009 MUST: Creature rarity is derived from its expressed traits. Derivation rule and example odds TBD.
- GEN-010 MUST: Same-species parents produce that species.
- GEN-011 MUST: Cross-species parents (same genus, BRD-001) produce an offspring of one parent's species, chosen 50/50. Hybrids deferred to specs/hybrids.md.
- GEN-012 MUST: Offspring genome = f(parent genomes, seed, algorithm version). Store seed and algorithm version on the offspring. Same inputs reproduce the same genome.
- GEN-013 MUST: Each expressed slot maps to a render layer, part, or parameter (for example color or pattern). Ryan supplies parts; the game composes them. Mapping TBD.
- GEN-014 MUST: Unit tests and statistical tests cover inheritance ratios and mutation rates (QLT-009, QLT-010).
