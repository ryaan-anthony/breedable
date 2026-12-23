# Playable core loop
Hatch, breed, meet, trade and finish a circle quest. Other players are pretend and time is skipped by hand.

- Play: open `index.html`, no build step.
- Test: `node --test prototype/*.test.js`
- `genetics.js` implements specs/genetics.md, including its gene list. The server will own these rolls (TEC-002); here they run locally.
- `render3d.js` sculpts and lights every creature in 3D from its genes (specs/creatures.md). `art.js` holds the species list and draws a flat version for devices without WebGL2.

Not here yet: real players, Bluetooth, QR, 5-minute eggs, gifting, releasing, per-pair cooldown.
