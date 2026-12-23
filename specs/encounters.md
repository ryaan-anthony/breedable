# Encounters
Status: Proposed, except ENC-002 Agreed, ENC-003 Agreed, ENC-019 Agreed, ENC-021 Agreed, ENC-022 Agreed, ENC-026 Agreed and ENC-015 Later. Records: PRV-008.

- ENC-001 MUST: Two kinds: friend encounter and passing encounter.
- ENC-002 Agreed: A friend encounter is made by either BLE proximity at close range (signal-strength threshold ~arm's length, value TBD) plus both players tap Confirm in-app, or a QR code scan. Both apps open. The two methods are equal. QR scan is on-device; frames are not stored.
- ENC-003 Agreed: BLE and QR are both first-class friend-encounter methods. No physical phone-to-phone NFC tap.
- ENC-004 MUST: Only friend encounters unlock breeding and trading. A friend encounter is time-limited. Duration TBD.
- ENC-005 MUST: Each player shows a 3-creature showcase.
- ENC-006 MUST: Passing encounter: strangers pass with no acceptance. One-way reward only: a glimpse of their showcase creature in a Passed by log, plus a small item that nudges future egg odds.
- ENC-007 MUST: Never breed, trade or message with strangers. Friendship after a pass uses Encounter history (ENC-026).
- ENC-008 MUST: Passes are revealed later in batches with coarse time. Never distance, direction or location.
- ENC-009 MUST: BLE broadcasts and QR payloads use short-lived rotating server-signed tokens, never the player ID. The server resolves tokens.
- ENC-011 MUST: The same stranger counts once per day. Daily pass cap TBD.
- ENC-012 MUST: Expiring signed tokens prevent replay farming, including QR.
- ENC-013 MUST: Nearby list is capped at school scale. Cap TBD. Default sort is recency; crowd filters are ENC-024.
- ENC-014 MUST: Beta: encounters only while the app is in the foreground.
- ENC-015 Later: Background passive passes are an experiment (iOS and Android background BLE limits, especially cross-platform).
- ENC-016 MUST: iOS asks once for Bluetooth (`NSBluetoothAlwaysUsageDescription`) with a kid-friendly purpose string.
- ENC-017 MUST: Android 12+ asks for Nearby devices: `BLUETOOTH_SCAN` with `neverForLocation`, `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT`. Never location.
- ENC-018 MUST: Show a friendly explainer screen before the system prompt.
- ENC-019 Agreed: If Bluetooth permission is declined, QR friend encounters still work and Nearby explains how to turn Bluetooth on.
- ENC-020 MUST: While the app is open, BLE shows a Nearby player list.

## Crowds (e.g. school)
- ENC-021 Agreed: No Confirm All that broadcasts requests to everyone nearby. Sending an encounter request is always one person at a time.
- ENC-022 Agreed: Bulk applies only to incoming requests. If several people have already sent encounter requests, the player can Accept all pending.
- ENC-023 MUST: No push notification per nearby player. One quiet in-app Nearby list, collapsed into a count (example: 12 nearby). Passes arrive as a batched digest.
- ENC-024 MUST: Nearby filters and sort: circle members first, players with a genus you need, friends seen before.

## Encounter history
- ENC-026 Agreed: Encounter history lists everyone detected near the player over a recent period. During that window either player can send a friend request remotely and the other can accept. Accepted means friends.
- ENC-027 MUST: The friend-request window is about 24h after the pass. Duration TBD.
- ENC-028 MUST: History shows only generated name, showcase creature, and coarse time. No location or distance.
- ENC-029 MUST: Declines are silent to the sender. One-tap block. Requests count toward daily caps. One pending request per pair.
