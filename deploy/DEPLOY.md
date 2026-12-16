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
| `sauan-fitmanager.duckdns.org` | FitManager at first, then a redirect to the new address |

FitManager needs no code change: its client calls `/api` on whatever address
it was loaded from, and its JWT issuer and audience are not domain names.

## Steps

The order matters: the old address keeps working until the new one is proven.

1. **Buy the domain.** Turn on auto-renew, WHOIS privacy and two-factor login.
   Click the link in the registrar's verification email: an unverified domain
   gets suspended.

2. **DNS.** Delete any parking records the registrar added, then create:

   | Type | Name | Value |
   |---|---|---|
   | A | `@` | `162.243.230.121` |
   | A | `www` | `162.243.230.121` |
   | A | `fitmanager` | `162.243.230.121` |

   On Cloudflare set each one to **DNS only** (grey cloud). Add no AAAA record
   unless the server has IPv6.

3. **Wait until all three names resolve** to that IP. Do not touch Caddy
   before that, or its certificate requests fail.

   ```powershell
   "matiassauan.com","www.matiassauan.com","fitmanager.matiassauan.com" | ForEach-Object { Resolve-DnsName $_ -Type A -Server 1.1.1.1 }
   ```

4. **On the server, back up** the two files, from the compose folder:

   ```bash
   cp Caddyfile Caddyfile.bak && cp docker-compose.yml docker-compose.yml.bak
   ```

5. **Get the code and start the portfolio.** Add the service from
   `compose.portfolio.yml` to the compose file, then:

   ```bash
   git clone https://github.com/matzon1/matias-sauan-portfolio.git portfolio
   docker compose config --quiet && docker compose up -d --build portfolio
   docker compose ps portfolio     # wait for "healthy"
   ```

6. **Edit the Caddyfile** to stage 1 of `Caddyfile.example`. Check it, and
   reload only if the check passes:

   ```bash
   docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile
   docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

   To undo: `cat Caddyfile.bak > Caddyfile` and reload again.

7. **Check every address:**

   ```bash
   for u in matiassauan.com www.matiassauan.com fitmanager.matiassauan.com sauan-fitmanager.duckdns.org; do
     curl -s -o /dev/null -w "$u %{http_code} %{redirect_url}\n" https://$u
   done
   ```

   Expect 200, 301 to the root domain, 200, 200. Log in to FitManager too.

8. **Switch to stage 2**, so the old address redirects. Validate, reload and
   check again. Keep the DuckDNS name: old links depend on it.

9. **Update the links:** `src/content/stops.ts` (then rebuild), the
   FitManager README, the CV, LinkedIn and the GitHub profile.

## Updating

```bash
git -C portfolio pull && docker compose up -d --build portfolio
```
