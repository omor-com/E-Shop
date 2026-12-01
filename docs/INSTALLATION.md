# E-Shop Installation Guide

This guide walks buyers through installing and running the E-Shop application in a clean self-hosted or cloud Node.js environment.

## Prerequisites

- **Node.js**: v20.18+ or v22+ (recommended)
- **npm**: v10+
- **Database** *(optional for production scale)*: PostgreSQL 15+ (if `DATABASE_URL` is omitted, E-Shop runs with a local file-backed persistence store in `./data`)

## 1. Extract & Inspect the Package

Unzip the customer release archive into your deployment directory:

```bash
unzip E-Shop-Customer-v1.0.0.zip -d e-shop
cd e-shop
```

Verify `MANIFEST.json`, `.env.example`, `migrations/`, `docs/`, `dist/`, and `server.ts` are present.

## 2. Install Dependencies

Install production and runtime dependencies:

```bash
npm ci --omit=dev
```

*(If rebuilding the frontend bundle locally, run `npm install` instead.)*

## 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your environment-specific values:

```bash
cp .env.example .env
```

Never commit `.env` to version control or share it publicly.

## 4. Run Database Migrations (PostgreSQL)

If deploying with PostgreSQL, apply the SQL migrations in order:

```bash
psql "$DATABASE_URL" -f migrations/001_initial_schema.sql
psql "$DATABASE_URL" -f migrations/002_seed_catalog.sql
```

## 5. Start the Server

Start the production Express server:

```bash
NODE_ENV=production npm start
```

The server listens on `PORT` (default `3000`) and serves both the `/api/*` endpoints and the compiled storefront in `dist/`.

## 6. Complete First-Run Buyer Setup

The Store Admin panel is hidden from public storefront navigation and accessed directly at **`/admin`** (for example, `https://yourdomain.com/admin`).

If `ADMIN_PASSWORD` was not pre-configured in `.env`, open `https://yourdomain.com/admin` in your browser. You will be prompted by the one-time **First-Run Setup Wizard** to configure:

1. Store Name, Currency (`BDT`, `USD`, `EUR`), & Canonical Domain
2. Delivery Zone Rates & Support Email
3. Initial Administrator Email & Password (hashed server-side with `scrypt`)

Once completed, the setup endpoint automatically locks itself against repeat registration.
