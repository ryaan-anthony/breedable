# Playable core loop
Hatch, breed, meet, trade and finish a circle quest. Other players are pretend and time is skipped by hand.

- Play: serve the folder (`python3 -m http.server`) and open it. Opening the file directly blocks the creature photos.
- Test: `node --test prototype/*.test.js`
- `genetics.js` implements specs/genetics.md and `circles.js` implements specs/circles.md. The server will own these rolls (TEC-002); here they run locally.
- `art.js` colors and stacks the photos in `creatures/` from a genome (specs/creatures.md). `figures/sprites.py` on `explore/creature-casting` takes the photos.

Not here yet: real players, Bluetooth, camera scanning, 5-minute eggs, releasing, per-pair cooldown, real vote-outs.
