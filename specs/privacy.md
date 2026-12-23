# Privacy and identity
Audience includes children under 13. Design to COPPA. Status: Agreed, except PRV-009 and PRV-010 Deferred.

- PRV-001 MUST: No sign-up. The app generates a random player ID on first launch.
- PRV-002 MUST: Store the ID in Keychain (iOS) and Block Store (Android) so a reinstall restores the player.
- PRV-003 MUST: Collect no personal information: no names, email, phone, photos, voice, contacts or location.
- PRV-004 MUST: Use the player ID only to run the game (auth, saves, fraud prevention). Never for ads, profiling or sharing.
- PRV-005 MUST: No third-party ads, analytics or SDKs that receive the player ID or device identifiers.
- PRV-013 Agreed: No deferred deep links, no install-referrer attribution, no third-party attribution SDKs (Branch, AppsFlyer, etc.), and no fingerprinting.
- PRV-006 MUST: Names are generated server-side as Adjective+Noun from curated, game-themed word lists. Offensive word pairs are blocklisted. Names are unique. A two-digit suffix is added only on collision and must never look like an age or birth year. At signup the player picks 1 of 3 generated options and may reroll a limited number of times. Renaming is an occasional earned reward, never a free setting. Players can never type a name.
- PRV-007 MUST: No free-text chat. Preset emotes only, if any.
- PRV-008 MUST: An encounter record stores two player IDs and a timestamp. Never location or raw BLE data.
- PRV-009 Deferred: Where legally required, read Apple Declared Age Range and Google Play Age Signals and gate features on the result. Needed before any public launch. Not in the product yet.
- PRV-010 Deferred: Parental gate before purchases and external links. Out of scope. Needed only if we add purchases or outside links, or list in a Kids category (Apple requires a parental gate there).
- PRV-011 SHOULD: Delete data for inactive players after a set period (period TBD).
- PRV-012 Deferred: Optional parent account for backup and purchases. Not in the product yet. Requires verifiable parental consent first.
