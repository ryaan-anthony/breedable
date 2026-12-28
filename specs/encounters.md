# Encounters and friends
Status: Proposed, except ENC-001–ENC-007, ENC-019, ENC-021, ENC-022, ENC-030–ENC-042 Agreed; ENC-015 not in the product yet. Records: PRV-008. Design friends first. Circles are layered on friends.

- ENC-001 Agreed: The meadow and the other places (ENC-039) are where players meet someone nearby. Residents are there too (RES-001). BLE proximity in the same room brings two players together wherever each of them is. A passing encounter disappears from both within a few hours unless you become friends. Hours TBD. There is no encounters list.
- ENC-039 Agreed: There are a few other places to explore beyond the meadow. Residents linger there. Each is previewed from outside the way a circle is (CIR-038): who is there shows before you go in. Friends can see each other in any place. The places: Glimmer Cave (you see eyes before you see who they belong to), Mirror Lake (reflections show before their owners) and Snowy Hollow (footprints lead to whoever is buried, and a hot spring gathers everyone). Only friends are told which place someone is in, and only while they play.
- ENC-042 Agreed: Day, sunset and night follow the phone's own clock everywhere except the cave, with shorter days in winter. No location is used (PRV-003).
- ENC-002 Agreed: A person in the meadow shows only generated name and creatures. No location or distance.
- ENC-003 Agreed: The only way forward from an encounter is a wave. The other player is notified, and waving back makes them friends. A wave with no answer fades quietly, and nobody is told. Waves happen only out in the meadow and the other places (ENC-039), never at home or in a circle; one that arrives while you're away waits outside. Whoever you waved at is marked until they answer, and a card says who waved back. The same person can't keep waving at someone who doesn't answer.
- ENC-035 Agreed: Tapping any creature brings up what can be done with it. Your follower: take the lead, send home. Your leader: nothing more. A stranger's: wave. A friend's: swap, make an egg, invite to a circle (one they aren't in, or a new one). Holding any creature inspects it, with a ring that fills while you hold. There is no Inspect button.
- ENC-036 Agreed: A player is notified when a friend asks to swap or make an egg. Both must say yes (BRD-006, TRD-003). The notice leaves by itself, and the request stays on the Friends screen.
- ENC-037 Agreed: Discovering people nearby is off until the player chooses it. They start it from the Friends screen, and yes brings up the phone's own Bluetooth prompt. The prompt never appears by itself.
- ENC-034 Agreed: One tap blocks a player from the meadow, a request, or the friends list. It is silent and mutual: neither sees the other, in circles too. Only the player who blocked can undo it, from a blocked list.
- ENC-004 Agreed: Scanning a code makes the two players friends directly, in person, with no Bluetooth needed on either phone. Whoever scans ends up where the other one is, a circle included; there they bring a creature in to join (CIR-006). Scan is on-device; frames are not stored.
- ENC-033 Agreed: No invite codes or links. The first-friend egg (ONB-004) comes with a scan (ENC-004) or a wave (ENC-003).
- ENC-005 Agreed: No physical phone-to-phone NFC tap.
- ENC-006 Agreed: Each player shows a 3-creature showcase. The heirloom starter is first by default.
- ENC-007 Agreed: Passing someone marks the genes on their showcase as spotted in your gene book (COL-011). That is the whole reward. Friendship uses ENC-003 or ENC-004 only.
- ENC-008 MUST: BLE broadcasts and QR payloads use short-lived rotating server-signed tokens, never the player ID. The server resolves tokens.
- ENC-038 Agreed: The meadow grows with the people and circles in it, so everyone keeps the same room, and eases back when they leave. It never shrinks past the player or their circles.
- ENC-009 MUST: People in the meadow are capped at school scale. Cap TBD.
- ENC-014 MUST: Encounters run only while the app is in the foreground.
- ENC-015 Deferred: Background passive passes are an experiment. Not in the product yet.
- ENC-016 MUST: iOS asks once for Bluetooth with a kid-friendly purpose string. Android 12+ asks for Nearby devices, never location.
- ENC-011 MUST: Expiring signed tokens prevent replay farming. Spotting a gene twice gives nothing, so no daily cap is needed.
- ENC-019 Agreed: If Bluetooth permission is declined, QR friendship still works and the app explains how to turn Bluetooth on.

## Friends
- ENC-030 Agreed: A player can unfriend anytime, silently.
- ENC-031 Agreed: Friends can always see each other and each other's creatures, near or apart, including creatures not in any circle. They can start and join circles together, breed (BRD-006) and trade (TRD-003). Becoming friends still happens in person (CIR-002). Everyone sees their own meadow: two people who share a friend but aren't friends themselves don't see each other there, unless all are in the same room (ENC-001). In a circle all three belong to, everyone sees everyone.
- ENC-040 Agreed: Where someone stands or walks is drawn on each phone and means nothing about what they are doing (TEC-013).
- ENC-041 Agreed: Someone who leaves while you are with them stays until you finish, then strolls off. What you asked a friend still reaches them (TRD-006, BRD-009), and so does a wave sent just as a stranger leaves. A block looks the same as leaving.
- ENC-032 Agreed: Invite to a circle is per friend: on the friends list, or by tapping their creature. Circle invites can only be sent to an existing friend. Joining a circle requires an existing friendship with the inviter. The friends list has no vote-out.

## Crowds (e.g. school)
- ENC-021 Agreed: No Confirm All that broadcasts requests to everyone nearby. A wave goes to one person at a time.
- ENC-022 Agreed: Bulk applies only to incoming waves. Wave back to all.
- ENC-023 MUST: No push notification per nearby player. They simply turn up in the meadow.
- ENC-024 MUST: When the meadow is full, who shows first: friends, players with a genus you need, people seen before.
