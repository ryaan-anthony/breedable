# Putting the server on a machine
The server is two containers, the game and its residents, beside a Postgres container on one instance, made with the op-works console. A Cloudflare tunnel gives it a public address, so no port is open to the internet.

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
5. **Cloudflare Tunnel**, either:
   - on an instance of another tenant that already has one: add the route there (a hostname, instance `breedable`, port `80`, origin **HTTP**). Then let it in: on the breedable instance's **Network** card, expose port 80 as `http`. On the breedable tenant's **Access** tab, add an inbound rule from that tenant to it. Without the rule the address answers 502. This stretch is plain HTTP inside the home network, so encrypt it or use the other way before the game is public.
   - or on the breedable instance: on the tenant's **Access** tab allow outbound to the alias `Cloudflare`, port 7844, for TCP and for UDP. Then install the tunnel and add the same route.

   The hostname can't be `breedable`: the instance already has that DNS record. Use `breedable-api`, for example.
   Don't put Cloudflare Access in front of it: phones can't sign in there.

## 2. From GitHub
Every commit of main whose `server` checks passed goes to the server by itself (`.github/workflows/deploy.yml`), on a self-hosted runner that can reach the instance.

This repository is public, so first keep strangers' code off that runner. In the repo's Settings:
1. **Actions → General**: "Require approval for all external contributors". Never approve a run that changes a workflow without reading it.
2. **Environments → New**: `production`. Deployment branches: **Selected branches**, only `main`.
3. In the console, install **GitHub Actions runner**, one repository, `ryaan-anthony/odd-acre`, label `breedable-deploy`, on a runner instance with Docker. Give it a plain name, since the logs show it. It needs the internet and SSH (22) to the breedable instance, nothing else at home.

Then the `production` environment's **secrets**. They are secrets even where they needn't be, because anyone can read this repository's logs:

| Secret | What |
|---|---|
| `DEPLOY_HOST` | The instance's full private name |
| `DEPLOY_KNOWN_HOSTS` | All that `ssh-keyscan <that name>` prints: lines like `<that name> ssh-ed25519 AAAA...`. Not a fingerprint |
| `DEPLOY_SSH_KEY` | A new private key, only for this: `ssh-keygen -t ed25519 -N '' -f breedable-deploy`. Its `.pub` line goes in the instance's `~/.ssh/authorized_keys` |
| `DATABASE_PASSWORD` | From part 1 |
| `SECRET_KEY_BASE` | `openssl rand -hex 64` |
| `RESIDENTS_KEY` | `openssl rand -hex 32` |

And for the whole repository (Secrets and variables → Actions → **Variables**): `SERVER_URL` = `https://` and the tunnel's hostname. The server answers to that name only, and the apps are built with it. After changing it, deploy and build the apps again.

The user on the instance is `engineer`. For another, add a variable `DEPLOY_USER`.

Then Actions → deploy → Run workflow, on main. Check: `<SERVER_URL>/up` shows a green page. When that works, add a **variable** `DEPLOY` = `on` for the repository (Secrets and variables → Actions), and from then on it deploys by itself.

To go back, set `DEPLOY` to `off`, or the next commit undoes it, then run it by hand with an older full commit. Database changes aren't undone, and a commit from before residents won't start them.

If a run was cut off, the next one may say the deploy is locked. Run `kamal lock release` from your computer, or on the instance delete the folder `.kamal/lock-breedable`.

### Or from your computer
Needs Ruby, `gem install kamal -v 2.13.0`, a GitHub token (classic) with only `read:packages`, and SSH to the instance. `server/bin/deploy` makes `~/.config/breedable/deploy.env` and stops. Fill it in with the same values as above, and `APP_HOST`, the hostname in `SERVER_URL`, then run it again. `server/bin/deploy <commit>` goes back. Use one way or the other: the two don't share settings.

## Residents
The players run by the game (../residents) start with the server and need no more setup.
- Replace the key any time: change the secret `RESIDENTS_KEY`, then run the deploy (from your computer: `server/bin/deploy --new-residents-key`). The residents stay the same people.
- Watch them: `docker logs` on the `breedable-residents` container. Once an hour it writes totals, never names.
- Stop them: `docker stop` that container. Their creatures, friends and circles stay.

## The app
The app plays on this server once it is built with its address. The address is in every copy of the app, so it isn't a secret.
- Builds on GitHub use the variable `SERVER_URL` (part 2).
- Android updates that keep your creatures need every build signed with one key. Make it once on a Mac, and save what it copies as the repository **secret** `ANDROID_TEST_KEY`:
  ```
  cd ~ && openssl req -x509 -newkey rsa:2048 -nodes -keyout k.pem -out c.pem -days 10000 -subj "/CN=Breedable test" &&
  openssl pkcs12 -export -inkey k.pem -in c.pem -name breedable -passout pass:breedable -out breedable-test.p12 &&
  base64 -i breedable-test.p12 | tr -d '\n' | pbcopy; rm -f k.pem c.pem
  ```
  Keep `breedable-test.p12` (in your home folder) to yourself. It is for test builds only, never for the store. An app installed from before the key has to be removed once.
- Builds on a Mac: `cd app && SERVER_URL=https://your.host npm run sync`, then run it in Xcode.
- Without an address the app is the self-contained game with pretend people. Creatures from there don't carry over.
