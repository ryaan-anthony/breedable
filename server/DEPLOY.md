# Putting the server on a machine
The server is two containers, the game and its residents, beside a Postgres container on one instance, made with the op-works console. A Cloudflare tunnel on the same instance gives it a public address, so no port is open to the internet.

## 1. In the console
1. **Tenant**: create `breedable`, posture **Public** (web access out is built in; nothing comes in).
2. **Request instance**: tenant and name `breedable`, 2 vCPU, 4 GB memory, 40 GB disk. Add a volume `data`, 20 GB.
3. **Docker**: leave on the system disk.
4. **PostgreSQL**:
   - First save a new password in Settings, Service secrets, named `BREEDABLE_DB_PASSWORD`. Letters and numbers only (`openssl rand -hex 24`). Keep it for part 2.
   - Application user `breedable`, database `breedable_production`, password `BREEDABLE_DB_PASSWORD` (the name, not the password).
   - Kamal network `kamal`, subnet `172.30.11.0/24`. Without these two the server can't find the database.
   - Data directory on `data`. This can't be changed later.
   - Backups: pg_dump, daily, database `breedable_production`. Needs the Backup bucket integration. Later, in the PostgreSQL tab's backup settings, count the tables `players, creatures`.
5. **Access** tab of the tenant: outbound to the alias `Cloudflare`, port 7844, once for TCP and once for UDP. Apply before the tunnel.
6. **Cloudflare Tunnel** on the instance, name `breedable`. Add a route: a hostname, instance `breedable`, port `80`, origin **HTTP**.
   The hostname can't be `breedable`: the instance already has that DNS record. Use `breedable-api`, for example.
   Don't put Cloudflare Access in front of it: phones can't sign in there.

## 2. From your computer
Needs Ruby, `gem install kamal -v 2.13.0`, and a GitHub token (classic) with only `read:packages`. Your computer must reach the instance by SSH; Kamal follows `~/.ssh/config`, a `ProxyJump` included.
1. `server/bin/deploy` makes `~/.config/breedable/deploy.env` and stops.
2. Fill in `DEPLOY_HOST` (the instance's full DNS name), `APP_HOST` (the tunnel's hostname), `DATABASE_PASSWORD` and `KAMAL_REGISTRY_PASSWORD` (the token).
3. `server/bin/deploy` again. It runs the newest commit of main that passed GitHub's `server` checks.
4. Check: `https://<APP_HOST>/up` shows a green page.

To go back, give an older commit: `server/bin/deploy <commit>`. Database changes aren't undone. A commit from before residents won't start them: use the `deploy.yml` of that commit too.

## Residents
The players run by the game (../residents) start with the server and need no setup. `bin/deploy` makes their key the first time.
- Replace the key any time: `server/bin/deploy --new-residents-key`. It deploys the newest build too, unless you add a commit. The residents stay the same people.
- Watch them: `docker logs` on the `breedable-residents` container. Once an hour it writes totals, never names.
- Stop them: `docker stop` that container. Their creatures, friends and circles stay.

This repository is public, so its GitHub workflows never get a runner on the home network.

## The app
The app plays on this server once it is built with its address. The address is in every copy of the app, so it isn't a secret.
- Builds on GitHub: repo Settings → Secrets and variables → Actions → Variables → `SERVER_URL` = `https://` and your APP_HOST. The next build uses it.
- Builds on a Mac: `cd app && SERVER_URL=https://your.host npm run sync`, then run it in Xcode.
- Without an address the app is the self-contained game with pretend people. Creatures from there don't carry over.
