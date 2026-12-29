# Encounters
Status: Proposed, except ENC-001–ENC-007, ENC-019, ENC-021, ENC-022, ENC-033–ENC-047 Agreed; ENC-015 not in the product yet. Records: PRV-008.

- ENC-001 Agreed: The meadow and the other places (ENC-039) are where players meet someone nearby. Residents are there too (RES-001). BLE proximity in the same room brings two players together wherever each of them is. A passing encounter disappears from both within a few hours unless you become friends. Hours TBD. There is no encounters list.
- ENC-039 Agreed: There are a few other places beyond the meadow: Mirror Lake (reflections show before the owners of those you haven't met), Snowy Hollow (footprints lead to whoever is buried, and a hot spring gathers everyone) and Glimmer Cave (you see eyes before you see who they belong to). They stay hidden until someone brings the player there (ONB-012, ENC-044). Residents linger there, and friends can see each other in any of them. Only friends are told which place someone is in, and only while they play.
- ENC-042 Agreed: Day, sunset and night follow the phone's own clock everywhere except the cave, with shorter days in winter. No location is used (PRV-003).
- ENC-002 Agreed: A person in the meadow shows only generated name and creatures. No location or distance.
- ENC-003 Agreed: The only way forward from an encounter is a wave. The other player is notified, and waving back means they have met (ENC-043). Waves happen only in the meadow, the other places (ENC-039) and a shared grove (CIR-040), never at home. A small hand stays over whoever waved, and over whoever the player waved at until they answer. The same person can't keep waving at someone who doesn't answer.
- ENC-035 Agreed: Tapping any creature brings up what can be done with it. Your follower: take the lead, send home. Your leader: nothing more. A stranger's: wave. Someone you've met: swap, and a friend's: see everyone they have. Holding any creature inspects it, with a ring that fills while you hold. There is no Inspect button.
- ENC-036 Agreed: A player is notified when someone asks to swap. Both must say yes (TRD-003). The request stays on the Friends screen.
- ENC-037 Agreed: Discovering people nearby is off until the player chooses it. They start it from the Friends screen, and yes brings up the phone's own Bluetooth prompt. The prompt never appears by itself.
- ENC-034 Agreed: One tap blocks a player from the meadow, a request, or the friends list. It is silent and mutual: neither sees the other, in circles too. Only the player who blocked can undo it, from a blocked list.
- ENC-004 Agreed: Scanning a code makes the two players friends directly, in person, with no Bluetooth needed on either phone. Whoever scans ends up where the other one is, a grove included (CIR-041). Scan is on-device; frames are not stored.
- ENC-033 Agreed: No invite codes or links. The first-friend egg (ONB-004) comes with a scan (ENC-004) or a first wave with a resident (ENC-043).
- ENC-005 Agreed: No physical phone-to-phone NFC tap.
- ENC-006 Agreed: Each player shows a 3-creature showcase. The heirloom starter is first by default.
- ENC-007 Agreed: Passing someone marks the genes on their showcase as spotted in your gene book (COL-011). That is the whole reward. Friendship uses ENC-003 or ENC-004 only.
- ENC-008 MUST: BLE broadcasts and QR payloads use short-lived rotating server-signed tokens, never the player ID. The server resolves tokens.
- ENC-038 Agreed: The meadow grows with the people in it, so everyone keeps the same room, and eases back when they leave. It never shrinks past the player.
- ENC-009 MUST: People in the meadow are capped at school scale. Cap TBD.
- ENC-014 MUST: Encounters run only while the app is in the foreground.
- ENC-015 Deferred: Background passive passes are an experiment. Not in the product yet.
- ENC-016 MUST: iOS asks once for Bluetooth with a kid-friendly purpose string. Android 12+ asks for Nearby devices, never location.
- ENC-011 MUST: Expiring signed tokens prevent replay farming. Spotting a gene twice gives nothing, so no daily cap is needed.
- ENC-019 Agreed: If Bluetooth permission is declined, QR friendship still works and the app explains how to turn Bluetooth on.

## Meeting
- ENC-046 Agreed: A wave can be ignored. Walk away or wait, and the hand goes down. They don't follow or wave again, and stay around, so the player can wave first whenever they like. This holds for players and residents.
- ENC-047 Agreed: When two groups meet, the camera moves in, everyone stands at true size, and people nearby fade and step back so nobody else is tapped by mistake. It eases out when they part. The game speaks with one short line at the top, often empty, and no pop-up cards.

## Crowds (e.g. school)
- ENC-021 Agreed: No Confirm All that broadcasts requests to everyone nearby. A wave goes to one person at a time.
- ENC-022 Agreed: Bulk applies only to incoming waves. Wave back to all.
- ENC-023 MUST: No push notification per nearby player. They simply turn up in the meadow.
- ENC-024 MUST: When the meadow is full, who shows first: friends, players with a genus you need, people seen before.
