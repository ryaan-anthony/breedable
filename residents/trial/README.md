# The residents' trial

Weeks of play in an hour or so, on the real server with a clock that can be moved. Residents play as they always do, next to pretend people: friendly, eager, shy, ones who say no, block, end friendships, go away for a week, start late, trade, or ask too much. It then says pass or FAIL on whether residents were fair, polite and reliable (RES-002, RES-011, RES-015, RES-017, RES-018).

On the way the residents' program restarts and forgets everything, the server is unreachable for two hours, the residents' key is replaced, and the residents are off for a whole day.

Use a throwaway database: everything in it is made up.

1. From `server/`, with `DATABASE_URL` and `RAILS_ENV=test`: `bin/rails db:schema:load`, then `bundle exec puma -b tcp://127.0.0.1:3998 -t 8:8 ../residents/trial/config.ru`
2. From the repo: `TRIAL_URL=http://127.0.0.1:3998 TRIAL_DB=<database> DAYS=14 EACH=2 node residents/trial/trial.js` (`EACH` is how many of each kind of person, `CALM=1` leaves out the failures, `OUT` is where the details go)

`full.js` is the other half: 2,000 residents at real speed, all back at once after a restart, while people play. It measures how long people wait. It needs a throwaway server run as in production, its `SERVER_URL` and its `RESIDENTS_KEY`.
