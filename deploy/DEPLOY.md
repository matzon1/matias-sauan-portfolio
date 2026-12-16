# Deploying the portfolio

It runs on the same server as FitManager, behind the same Caddy, with the same
rules: Docker Compose, HTTPS from Caddy, no published ports apart from Caddy's
80 and 443, and SSH only over Tailscale.

```
Browser ──HTTPS──► Caddy (automatic certificate)
                      ├──► FitManager API
                      └──► portfolio (nginx, static files, port 8080 inside the Docker network only)
```

## What is in the image

- A static build of the site, served by `nginxinc/nginx-unprivileged`, which
  runs as a non-root user.
- No CV file, no phone number, no source maps, no dotfiles (`.dockerignore`
  keeps everything but the build inputs out).

## Security settings

| Where | Setting |
|---|---|
| Container | Read-only filesystem (`/tmp` is a tmpfs), all Linux capabilities dropped, `no-new-privileges`, memory and process limits, no published port. |
| nginx | `server_tokens off`, dotfiles refused, only files that exist are served. |
| Headers | Strict Content-Security-Policy (scripts, styles and fonts only from the site itself), HSTS, `nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, a strict referrer policy and a Permissions-Policy that turns off camera, microphone and location. |
| Network | Only Caddy is reachable from the internet. The firewall (ufw + provider firewall) needs no change: 80 and 443 are already open for FitManager. |

The CSP was tested against the production build: the page loads with no
blocked resources and no console errors.

## Addresses

| Address | Serves |
|---|---|
| `matiassauan.com` | This portfolio |
| `www.matiassauan.com` | Redirects to `matiassauan.com` |
| `fitmanager.matiassauan.com` | FitManager |

DNS is at Cloudflare: one A record per name, set to **DNS only** (grey cloud)
so Caddy can handle HTTPS itself.

## On the server

| Path | What it is |
|---|---|
| `~/portfolio` | Clone of this repository |
| `~/FitManager` | The compose project. Run every `docker compose` command here. |
| `~/FitManager/docker-compose.override.yml` | Defines the portfolio service (see `compose.portfolio.yml`) and mounts the live Caddyfile |
| `~/caddy/Caddyfile` | The **live** Caddyfile (see `Caddyfile.sites`). The one inside `~/FitManager` is not used. |

## Update the portfolio

Push to GitHub first, then on the server:

```bash
cd ~/portfolio && git pull --ff-only && cd ~/FitManager && docker compose build portfolio && docker compose up -d --no-deps portfolio
```

Name the service and keep `--no-deps`. A plain `docker compose up -d` also
restarts FitManager on whatever image was built last.

## Add a project

1. Add an A record for `project` at Cloudflare, DNS only, with the server's IP.
2. Add its service to the compose project, with no published ports.
3. Add a block to `~/caddy/Caddyfile`. Edit the file in place (`nano`), because
   replacing it breaks the container's mount:

   ```
   project.matiassauan.com {
       encode gzip
       reverse_proxy <service>:<port>
   }
   ```

4. From `~/FitManager`, reload only if the check passes:

   ```bash
   docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```
