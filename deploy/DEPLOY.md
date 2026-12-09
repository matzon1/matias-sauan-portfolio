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

## Steps

1. **Domain.** Create a DuckDNS subdomain (for example `sauan-portfolio`) and
   point it at the server's public IP, the same IP as `sauan-fitmanager`.

2. **Copy the project to the server** over Tailscale. From this folder:

   ```powershell
   tar -czf portfolio.tgz --exclude=node_modules --exclude=dist --exclude=.impeccable --exclude=.claude Dockerfile .dockerignore deploy index.html package.json package-lock.json public src tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts
   scp portfolio.tgz <user>@fitmanager:~/
   ```

   On the server, unpack it next to the FitManager compose file:

   ```bash
   mkdir -p <compose-dir>/portfolio && tar -xzf ~/portfolio.tgz -C <compose-dir>/portfolio && rm ~/portfolio.tgz
   ```

3. **Add the service** from `deploy/compose.portfolio.yml` to the existing
   compose file (same file as the API and Caddy, so it joins their network).

4. **Add the site to the Caddyfile:**

   ```
   sauan-portfolio.duckdns.org {
       encode zstd gzip
       reverse_proxy portfolio:8080
   }
   ```

5. **Build and start**, then reload Caddy:

   ```bash
   docker compose build portfolio
   docker compose up -d portfolio
   docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

6. **Check:**

   ```bash
   docker compose ps                       # portfolio is "healthy", no ports listed
   curl -sI https://sauan-portfolio.duckdns.org | grep -i -E "strict-transport|content-security|x-frame"
   ```

## Updating

Copy the new files the same way, then `docker compose build portfolio && docker compose up -d portfolio`.
