# E-Shop Buyer Configuration Guide

Use this reference to configure your E-Shop store after installation.

## Environment Variables (`.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | Set to `production` when serving live traffic. |
| `PORT` | No | HTTP port for the Express server (default `3000`). |
| `APP_URL` | Yes | Full base URL where your store is hosted (e.g., `https://shop.yourdomain.com`). |
| `CANONICAL_URL` | Yes | Canonical public URL used for metadata and receipt links. |
| `STORE_NAME` | No | Default storefront brand title (`E-Shop`). |
| `STORE_CURRENCY` | No | Three-letter currency code (`USD`, `EUR`, `GBP`). |
| `SUPPORT_EMAIL` | No | Customer support address displayed on order receipts. |
| `DATABASE_URL` | Optional | PostgreSQL connection string for external relational persistence. |
| `ADMIN_EMAIL` | Recommended | Administrator login email for production environments. |
| `ADMIN_PASSWORD` | Recommended | Administrator password; overrides any first-run claimed password when set. |
| `STRIPE_PUBLISHABLE_KEY` | Optional | Public key for payment processor client integration. |
| `STRIPE_SECRET_KEY` | Optional | Private server-side key (never prefix with `VITE_`). |

## Security Best Practices

1. **Keep Secrets Server-Side**: Never prefix private credentials (`ADMIN_PASSWORD`, `DATABASE_URL`, `STRIPE_SECRET_KEY`) with `VITE_`. Variables prefixed with `VITE_` are compiled into browser-downloadable JavaScript.
2. **Override First-Run Setup in Production**: For unattended production deployments, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` directly in your hosting provider's secret manager.
3. **Separate Environments**: Maintain distinct credentials and databases across `development`, `preview`, and `production`.
4. **Session Signing**: Set `SESSION_SECRET` in your hosting environment for persistent admin sessions across server restarts. If omitted, the server generates a secure ephemeral 256-bit key in memory at boot.
