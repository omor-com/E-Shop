# E-Shop Deployment Instructions

E-Shop separates the **Official Live Demo** (`https://e-commerce.asf.run`) from the **Customer ZIP Release** (`E-Shop-Customer-v<version>.zip`). Follow the instructions below for your target hosting environment.

## Option A: Vercel (Connected Git Integration)

1. Import the private repository into your Vercel workspace.
2. Set the **Production Branch** (e.g., `main`) and configure **Preview Deployments** for pull requests and feature branches.
3. Enable **Vercel Deployment Protection** (Standard Protection or Password Protection) on preview deployments so non-production branches are not publicly accessible.
4. Configure build settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add environment variables separately for **Production** and **Preview**:
   - `APP_URL`, `CANONICAL_URL`, `STORE_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATABASE_URL`
6. Connect your custom domain (for the official demo: `e-commerce.asf.run`):
   - Open **Project Settings → Domains** and add `e-commerce.asf.run`.
   - Verify the exact DNS records requested by Vercel (`CNAME` or `A` record) at your DNS registrar before altering any existing records.
   - Wait for TLS/HTTPS certificate issuance and confirm `https://e-commerce.asf.run` resolves with HTTP 200.

## Option B: Self-Hosted Node.js / VPS (Behind Nginx or Caddy)

1. Upload and extract `E-Shop-Customer-v1.0.0.zip`.
2. Run `npm ci --omit=dev` and configure `.env`.
3. Start the Node server under a process manager (`pm2` or `systemd`):
   ```bash
   NODE_ENV=production PORT=3000 npm start
   ```
4. Place a TLS-terminating reverse proxy (Caddy or Nginx + Certbot) in front of `127.0.0.1:3000` so all traffic uses HTTPS.
5. Ensure `./data` and `.env` are excluded from web root exposure.

## GitHub Actions Secrets Required

For the automated release and demo deployment workflows:

- **Customer Release Workflow** (`.github/workflows/build-release.yml`): Uses built-in `GITHUB_TOKEN` (no extra secrets required unless publishing to external storage).
- **Official Demo Deployment Workflow** (`.github/workflows/deploy-demo.yml`):
  - `VERCEL_TOKEN`
  - `VERCEL_ORG_ID`
  - `VERCEL_PROJECT_ID`
