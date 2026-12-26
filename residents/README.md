# Residents
Players run by the game (../specs/residents.md). A program of its own that plays through the same API as the app. It uses rules and chance, not an AI model, and keeps nothing: who a resident is comes from its number, and the rest is on the server.

- `persona.js`: who each one is: waking hours, pace, favorites. `mind.js`: what it would like, from what any player can see. `resident.js`: one turn. `run.js`: all of them.
- Test: `node --test residents/*.test.js`.
- Run: `SERVER_URL=http://localhost:3000 RESIDENTS_KEY=<32 letters or more, same as the server's> node residents/run.js`. `SPEED=60` lives an hour a minute, but the server's own waits stay real.
- `MOST` is the most residents, 2000 unless set.
