# Odd Acre server
Rails and Postgres. Owns every creature, egg, trade, friendship and grove. Rules: ../specs.

- `app/game/play.rb`: everything a player can do. `genetics.rb`: the gene engine. `deck.rb`: matching cards. `view.rb`: what a player may see.
- Run: `bin/rails db:prepare && bin/rails server`. Test: `bin/rails test`.
- Production needs `DATABASE_URL` and `SECRET_KEY_BASE`. `bin/start` sets up the database and serves.
- Residents, the players run by the game: ../residents. They need `RESIDENTS_KEY` here and there.
- Putting it on a machine: DEPLOY.md.
- `test/fixtures/genetics.json` holds results from ../prototype/genetics.js. If the gene rules change, change both engines and regenerate it.
