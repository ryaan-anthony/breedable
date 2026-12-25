# Breeding
Status: Proposed, except BRD-001 Locked and BRD-002–BRD-013 Agreed.

- BRD-001 Locked: Breeding is same genus only.
- BRD-002 Agreed: Cooldown is additive, per creature: 4h after the first breed, +3h each subsequent breed (4, 7, 10, 13, 16...). Not after the guide's egg (ONB-002).
- BRD-003 Agreed: No hard lifetime breed limit. The growing cooldown (BRD-002) is the soft cap. This is not visual aging (COL-003).
- BRD-004 Agreed: Block pairs within two generations: parent-child, grandparent-grandchild, full siblings, and half siblings. Cousins and more distant relatives may breed, with no special penalty.
- BRD-005 Agreed: No global or per-player breeding cap. The per-pair breeding-request cooldown between two specific players doubles: a short first cooldown, then each later request between the same pair doubles the wait. The curve does not reset on a fixed clock. It decays back toward the base duration after a period with no requests between that pair. The first wait is 30 minutes. After 24 hours with no requests, it drops one doubling per day back to 30 minutes.
- BRD-006 Agreed: Cross-player breeding requires the two players to be in the same room as friends (ENC-031), or to share a circle. Both still approve. Creature cooldowns, per-pair cooldown, and relative rules still apply.
- BRD-007 Agreed: Eggs from breeding incubate 5 minutes, then hatch. No maturity period: a hatched creature can breed right away, subject to BRD-002 cooldown and BRD-004. First-friend eggs: ONB-007. The guide's egg hatches at once (ONB-002).
- BRD-008 Agreed: Each breed gives both players an egg. Each egg is rolled independently from the same two parents, with a separate seed. The offspring are full siblings with different genes. Full siblings cannot breed (BRD-004). The guide keeps none (ONB-002).
- BRD-009 Agreed: Each creature can have only one open outgoing request at a time, either one trade or one breeding request. The sender can revoke it anytime before acceptance. Requests expire 24 hours after creation if not accepted.
- BRD-010 Agreed: Notifications fire instantly on creation (push if permitted, plus in-app). No quiet hours or scheduling. The expiry clock starts at creation.
- BRD-011 Agreed: Novelty bonus: when a creature breeds with a partner it has never bred with before, that breeding gets a small bonus to mutation odds. Mutation odds themselves live in specs/genetics.md (GEN-006, GEN-007). The mutation chance is multiplied by 1.5.
- BRD-012 Agreed: Novelty bonus visual: a subtle casino-style shimmer or shake on the egg/hatch screen hints that the new-partner bonus applied.
- BRD-013 Agreed: The cue only fires when the bonus truly applied, never as a fake near-miss tease, since players are kids.
