# Production deployment

This directory adds a conservative single-server production baseline while preserving the upstream new-api project and its attribution.

## Recommended first server

- 2 vCPU, 4 GB RAM, 60 GB SSD
- Ubuntu 24.04 LTS
- Hong Kong or Singapore for an initial deployment when a mainland China ICP filing is not available
- Only ports 22, 80, and 443 exposed by the cloud firewall

Use a separate server user with sudo access. Disable password SSH after verifying key-based login. Do not place upstream API keys or real passwords in Git.

## DNS and secrets

1. Add an `A` record for the API subdomain and point it to the server IPv4 address.
2. Copy `.env.example` to `.env`.
3. Replace every placeholder. Generate each secret separately with `openssl rand -hex 32`.
4. If the GHCR package is not public yet, log in once with a read-only GitHub package token before starting the stack.

## Start

```bash
cd deploy/production
cp .env.example .env
nano .env
docker compose -f compose.yml config
docker compose -f compose.yml pull
docker compose -f compose.yml up -d
docker compose -f compose.yml ps
```

Caddy obtains and renews HTTPS certificates automatically after DNS resolves to the server and ports 80/443 are reachable.

## Backup

Run a first manual backup:

```bash
bash backup-postgres.sh
```

Then schedule the same command daily with the server's scheduler. Copy backups to storage outside this server; local-only backups do not protect against disk or account loss.

## Restore drill

Before public launch, restore a backup into a temporary PostgreSQL database and verify that users, channels, tokens, quotas, and logs are readable. A backup is not considered valid until a restore has succeeded.

## Operations policy

- Keep the internal group invite-only and cap its membership at four accounts in application configuration/code.
- Keep external self-registration disabled until email verification, abuse controls, pricing, and terms are configured.
- Start with manual credit allocation or redemption codes. Add online payment only after provider terms, callbacks, refunds, reconciliation, and regulatory obligations are understood.
- Pin `APP_IMAGE` to a tested immutable tag or digest after the first release; do not auto-upgrade production blindly.

