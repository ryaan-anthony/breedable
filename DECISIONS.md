# Decisions
One line each: date, decision, who, why. Newest last.

- 2026-12-23: Docs are AGENTS.md, SPEC.md (index), specs/ (max 40 lines each) and DECISIONS.md. Who: Ryan. Why: Ryan reads everything; agents load only what they need.
- 2026-12-23: Every PR gets an independent fresh-context review for scope, drift, security and tests; the author addresses findings. Who: Ryan. Why: catch drift and security issues before merge.
- 2026-12-23: Agents merge once review passes, except design decisions, which Ryan approves from screenshots. Who: Ryan. Why: keep momentum; Ryan owns the look and feel.
- 2026-12-23: Ryan renders the characters; agents spec only what the game needs from a model. Who: Ryan. Why: Ryan owns the art.
- 2026-12-23: Design for players under 13 (COPPA). Who: Ryan. Why: Ryan expects children to play.
- 2026-12-23: v1 has no login; identity is an anonymous app-generated ID; optional parent account later. Who: Ryan. Why: no personal info means no parental consent needed (COPPA 312.5(c)(7)); Toca Boca World shipped this way.
- 2026-12-23: Generated usernames (pick of 3 with rerolls) instead of typed names. Who: Ryan. Why: child safety.
- 2026-12-23: No aging or growth. Who: Ryan. Why: keeps one render per creature and keeps genomes immutable.
- 2026-12-23: v1 is a controlled beta with a limited invited group, not a public store launch. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Defer Apple Declared Age Range and Google Play Age Signals out of v1, possibly never. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Join a circle only in person via a friend encounter. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Circle members can trade and breed remotely. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Circles have no hard size cap. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Players may join multiple circles; each creature is a citizen of one circle. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: A player with no creature in a circle leaves that circle. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Circle group size curve: each added member adds value until a sweet spot, then benefits level off. Who: Ryan. Why: like social species.
- 2026-12-23: Trade within trusted circles, not a global marketplace. Who: Ryan. Why: a global market turns into gambling and flipping.
- 2026-12-23: Incentivize players to place their best creatures in circles and keep regular activity. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Incentivize inviting new people and selfless play; value a strong community. Who: Ryan. Why: TBD (Ryan).
- 2026-12-23: Discourage vote-outs, but provide a vote-out mechanism. Who: Ryan. Why: bad actors exist at every age.
- 2026-12-23: Every DECISIONS entry carries date, decision, who, and why. Who: Ryan. Why: later requirements can be checked against DECISIONS rationale and SPEC pillars.
- 2026-12-23: A creature's descendant count feeds the circle rarity pool and does not count toward gene diversity. Who: Ryan. Why: prolific founders add value, but descendants aren't new genetic variety.
- 2026-12-23: Gifting is allowed only to friends or fellow circle members, never to anyone else. No gifts to strangers or encounter-list entries. Who: Ryan. Why: gifts follow real relationships, limits pressure and spam toward kids, and supports the community and circle incentives.
- 2026-12-23: Invite to a circle exists only on the friends list, per friend. Who: Ryan. Why: you invite people you already know, so the action lives where they are.
- 2026-12-23: Vote-out exists only on a circle's member list, per member, behind a confirm. Who: Ryan. Why: it's a membership action, so it lives with the members; the confirm keeps it deliberate since vote-out is discouraged.
- 2026-12-23: Invite exists only on the friends list; vote-out exists only on a circle's member list. The member list has no invite. The friends list has no vote-out. Who: Ryan. Why: one clear place per action keeps screens simple for kids and avoids accidental or duplicate actions.
- 2026-12-23: Circle invites can only be sent to an existing friend. Joining a circle requires an existing friendship with the inviter. Who: Ryan. Why: invites come from the friends list, so the invitee is a friend by definition, and friendships start in person, which keeps circles to people kids actually know.
