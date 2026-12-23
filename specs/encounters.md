# Encounters
Status: Proposed, except ENC-003 Agreed and ENC-015 Later. Records: PRV-008.

- ENC-001 MUST: Two kinds: friend encounter and passing encounter.
- ENC-002 MUST: Friend encounter: both apps open; BLE proximity at close range (signal-strength threshold ~arm's length, value TBD); both players tap Confirm in-app. QR code scan is the fallback.
- ENC-003 Agreed: Encounter transport is Bluetooth (BLE). No physical phone-to-phone NFC tap.
- ENC-004 MUST: Only friend encounters unlock breeding and trading. A friend encounter is time-limited. Duration TBD.
- ENC-005 MUST: Each player shows a 3-creature showcase.
- ENC-006 MUST: Passing encounter: strangers pass with no acceptance. One-way reward only: a glimpse of their showcase creature in a Passed by log, plus a small item that nudges future egg odds.
- ENC-007 MUST: Never breed, trade or message with strangers. A passing encounter never upgrades to friend without the in-person mutual confirm.
- ENC-008 MUST: Passes are revealed later in batches with coarse time. Never distance, direction or location.
- ENC-009 MUST: BLE broadcasts short-lived rotating server-signed tokens, never the player ID. The server resolves tokens.
- ENC-010 MUST: Parent off switch for passing encounters.
- ENC-011 MUST: The same stranger counts once per day. Daily pass cap TBD.
- ENC-012 MUST: Expiring signed tokens prevent replay farming.
- ENC-013 MUST: Nearby list is capped and sorted by recency at school scale. Cap TBD.
- ENC-014 MUST: Beta: encounters only while the app is in the foreground.
- ENC-015 Later: Background passive passes are an experiment (iOS and Android background BLE limits, especially cross-platform).
- ENC-016 MUST: iOS asks once for Bluetooth (`NSBluetoothAlwaysUsageDescription`) with a kid-friendly purpose string.
- ENC-017 MUST: Android 12+ asks for Nearby devices: `BLUETOOTH_SCAN` with `neverForLocation`, `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT`. Never location.
- ENC-018 MUST: Show a friendly explainer screen before the system prompt.
- ENC-019 MUST: If Bluetooth permission is declined, QR fallback still works and Nearby explains how to turn it on.
- ENC-020 MUST: While the app is open, BLE shows a Nearby player list.
