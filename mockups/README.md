# Breedable mockups

Low-fidelity clickable wireframes. Fake local data only. No build step.

## Open

From the repo root:

```bash
python3 -m http.server 8765 --directory mockups
```

Then open [http://localhost:8765/](http://localhost:8765/). You can also open `mockups/index.html` directly in a browser.

On a desktop the app sits in a ~390×844 phone frame. On a narrow phone viewport it goes full-screen.

Use **Reset first launch** in the desktop sidebar to replay onboarding. Hash links such as `#/collection` jump to a screen.

These are design mockups for Ryan’s review. They are not the game client.

Social screens: Friends (invite-to-circle on each friend row), QR meet, first-friend sibling eggs (ONB-004), Encounters, Incoming requests, remote and together-now friend, Gift, circle invite accept/decline, Circles, circle detail, members (vote-out only here), pool, move creature, leave.

Pending Bonuses: merit-badge grid from Collection or More. Each badge is a short task that awards an egg. List is not final. ONB-006.

Not wireframed here: ONB-005 first-breeder credit (mentioned as TBD on the breed result).

## Behind the specs

Drawn before the current specs. Where they differ, SPEC.md and specs/ win. Known differences:

- Requirement IDs on screens use older ENC, CIR and ONB numbering. Pending Bonuses is now ONB-008.
- Bred eggs hatch after 5 minutes (BRD-007) and first-friend eggs hatch immediately (ONB-007). The mockup shows a placeholder timer for both.
- Creature cooldown is additive (BRD-002), with no fertility drop (BRD-003) and no daily pair cap (BRD-005).
- The encounters list shows a showcase creature (ENC-002). The mockup shows only the name.
- Circle invites go only to existing friends (CIR-010), so "auto-friend" no longer applies.
