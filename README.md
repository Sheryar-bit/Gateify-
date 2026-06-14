# Gateify

**Multi-tenant API infrastructure for modern developers.**

Gateify is a full-stack API SaaS platform where developers sign up, issue secure API keys, call protected endpoints, and monitor usage from a real-time dashboard. It implements the same core primitives that power commercial APIs—authentication, rate limiting, usage logging, and quota alerts—without requiring you to build that layer from scratch.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Solution](#solution)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [End-to-End Flow (From Zero)](#end-to-end-flow-from-zero)
- [Middleware Chain](#middleware-chain)
- [Plan Limits & Quotas](#plan-limits--quotas)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Dashboard](#dashboard)
- [Testing the Middleware Chain](#testing-the-middleware-chain)
- [Scripts](#scripts)
- [Deployment](#deployment)

---

## Problem Statement

Building a production-ready API product involves far more than writing business logic. Every serious API platform must solve the same foundational problems:

| Challenge | Why it matters |
|-----------|----------------|
| **Identity & access** | Who is calling your API, and are they allowed to? |
| **Credential management** | How do developers create, rotate, and revoke keys safely? |
| **Rate limiting** | How do you protect your infrastructure from abuse per customer? |
| **Usage tracking** | How do you know who consumed what, when, and how fast? |
| **Multi-tenancy** | How do you isolate data and limits per customer on shared infra? |
| **Developer experience** | How do customers self-serve keys, metrics, and logs without support tickets? |

Most teams re-implement these concerns for every new API. Gateify provides a working reference implementation you can run, extend, and learn from.

---

## Solution

Gateify combines a **developer portal** and a **protected API layer** in a single Next.js application:

1. **Portal (Clerk session auth)** — Developers sign up, manage API keys, and view analytics.
2. **Programmatic API (API key auth)** — External apps call `/api/v1/*` with an `X-API-Key` header.
3. **Composable middleware** — Every API request passes through auth → rate limit → usage logging before reaching your handler.
4. **Persistent observability** — All requests are logged to PostgreSQL; rate limits and key lookups are cached in Redis.

The result is a production-shaped sandbox: sign up, generate a key, make a request, and see it appear in your dashboard within seconds.

---

## Features

- **Clerk-powered authentication** — Sign up / sign in with a polished auth flow
- **Secure API key generation** — `sk_live_*` keys hashed with SHA-256; raw key shown once
- **Key lifecycle management** — Create, list, preview, and revoke keys from the dashboard
- **Three-layer middleware chain** — `withApiAuth` → `withRateLimit` → `withUsageLogger`
- **Plan-based rate limiting** — Per-tenant limits enforced via Redis (FREE / PRO / ENTERPRISE)
- **Async usage logging** — Non-blocking writes to PostgreSQL after every API call
- **Usage analytics** — Daily charts, filtered log tables, CSV export
- **Quota email alerts** — 80% and 100% monthly usage warnings via Resend
- **Multi-tenant data model** — Tenants, keys, and logs fully isolated by `tenantId`

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | [Next.js 16](https://nextjs.org) (App Router) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4, Radix UI, Lucide icons |
| Dashboard charts | Recharts |
| Auth (portal) | [Clerk](https://clerk.com) |
| Database | PostgreSQL via [Prisma](https://prisma.io) |
| Cache & rate limits | [Upstash Redis](https://upstash.com) |
| Email alerts | [Resend](https://resend.com) |
| Webhook verification | Svix (Clerk webhooks) |

---

## Architecture

```mermaid
flowchart TB
    subgraph Clients
        Browser[Developer Browser]
        External[External App / curl]
    end

    subgraph Gateify["Gateify (Next.js)"]
        Landing[Landing Page]
        Dashboard[Developer Dashboard]
        ClerkMW[Clerk Middleware]
        PortalAPI[Portal API Routes<br>/api/keys · /api/usage]
        V1API["/api/v1/data"]
        Chain["withProtection()<br>Auth → RateLimit → UsageLogger"]
    end

    subgraph Services
        Clerk[Clerk Auth]
        PG[(PostgreSQL)]
        Redis[(Upstash Redis)]
        Email[Resend]
    end

    Browser --> Landing
    Browser --> Dashboard
    Dashboard --> ClerkMW --> Clerk
    Dashboard --> PortalAPI --> PG

    External --> V1API --> Chain
    Chain --> Redis
    Chain --> PG
    Chain --> Email
```

---

## End-to-End Flow (From Zero)

This is the complete journey from a fresh install to a logged API request.

### Phase 1 — Platform setup

```text
1. Clone the repo and install dependencies
2. Configure environment variables (.env)
3. Run Prisma migrations against PostgreSQL
4. Start the dev server (npm run dev)
5. Configure Clerk webhook → POST /api/webhooks/clerk
```

### Phase 2 — Developer onboarding

```text
1. Developer visits http://localhost:3000
2. Clicks "Get Started" → Clerk sign-up
3. Clerk fires user.created webhook
4. Gateify creates a Tenant row (plan: FREE) in PostgreSQL
5. Developer is redirected to /dashboard
```

### Phase 3 — API key issuance

```text
1. Developer opens Dashboard → API Keys
2. Clicks "Generate New Key" → enters label (e.g. "Production App")
3. POST /api/keys/generate:
   - Validates Clerk session
   - Generates sk_live_{64 hex chars}
   - Stores SHA-256 hash in ApiKey table
   - Returns raw key ONCE in the response
4. Developer copies and securely stores the key
5. Dashboard lists the key with a masked preview only
```

### Phase 4 — API request (the core loop)

```text
1. External app sends:
   GET /api/v1/data
   Header: X-API-Key: sk_live_...

2. withApiAuth
   - Hashes the key → checks Redis cache → falls back to Postgres
   - Attaches req.tenant = { tenantId, plan, keyId }

3. withRateLimit
   - Increments Redis counter: ratelimit:{tenantId}:{minute}
   - Returns 429 if over plan limit, else adds X-RateLimit-* headers

4. withUsageLogger
   - Runs the handler, returns response immediately
   - setImmediate() → writes UsageLog row (endpoint, status, latency)

5. Handler returns JSON payload to the client
```

### Phase 5 — Observability

```text
1. Developer opens Dashboard → Overview
   - Sees today's request count, monthly volume, quota usage chart

2. Developer opens Dashboard → Usage Logs
   - Filters by endpoint, status code, date range
   - Exports logs to CSV

3. Background quota check (after each log write)
   - At 80% / 100% of monthly quota → email alert via Resend
```

---

## Middleware Chain

Every request to `/api/v1/*` is wrapped with `withProtection()` from `middleware/compose.ts`:

```typescript
export function withProtection(handler) {
  return withApiAuth(withRateLimit(withUsageLogger(handler)));
}
```

### Step 1 — `withApiAuth`

| Input | Output |
|-------|--------|
| `X-API-Key` header | `req.tenant = { tenantId, plan, keyId }` |

- Missing key → `401 { error: "API key required" }`
- Invalid / revoked key → `401 { error: "Invalid API key" }`
- Valid key cached in Redis for 5 minutes under `apikey:{hash}`

### Step 2 — `withRateLimit`

| Plan | Limit (req/min) |
|------|-----------------|
| FREE | 60 |
| PRO | 500 |
| ENTERPRISE | Unlimited |

- Redis key: `ratelimit:{tenantId}:{minute}`
- Over limit → `429 { error: "Rate limit exceeded", limit, remaining: 0, reset }`
- Always sets `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

### Step 3 — `withUsageLogger`

- Records start time before handler execution
- Returns response to client immediately
- Fire-and-forget `UsageLog` insert via `setImmediate()` — never blocks the response

---

## Plan Limits & Quotas

| Plan | Rate limit (per minute) | Monthly quota (alerts) |
|------|-------------------------|------------------------|
| FREE | 60 requests | 10,000 requests |
| PRO | 500 requests | 100,000 requests |
| ENTERPRISE | Unlimited | Unlimited |

Rate limits are enforced in real time. Monthly quotas trigger email alerts at 80% and 100% usage—they do not hard-block API calls.

---

## Project Structure

```text
my-api-saas/
├── app/
│   ├── api/
│   │   ├── keys/
│   │   │   ├── generate/route.ts   # POST — create API key
│   │   │   ├── list/route.ts       # GET  — list tenant keys
│   │   │   └── revoke/route.ts     # DELETE — soft-revoke key
│   │   ├── usage/route.ts          # GET  — dashboard stats & logs
│   │   ├── v1/
│   │   │   └── data/route.ts       # GET  — protected sample API
│   │   └── webhooks/clerk/route.ts # POST — Clerk user.created
│   ├── dashboard/
│   │   ├── layout.tsx              # Sidebar shell + tenant info
│   │   ├── page.tsx                # Metrics overview + chart
│   │   ├── keys/page.tsx           # Key management UI
│   │   └── usage/page.tsx          # Log viewer + CSV export
│   ├── sign-in/                    # Clerk sign-in
│   ├── sign-up/                    # Clerk sign-up
│   ├── layout.tsx                  # Root layout + ClerkProvider
│   └── page.tsx                    # Landing page
├── lib/
│   ├── api-key.ts                  # generateApiKey(), hashApiKey()
│   ├── auth.ts                     # Tenant sync helpers
│   ├── email.ts                    # Quota alert emails (Resend)
│   ├── prisma.ts                   # Prisma client singleton
│   └── redis.ts                    # Upstash Redis client
├── middleware/
│   ├── withApiAuth.ts              # API key validation
│   ├── withRateLimit.ts            # Per-tenant rate limiting
│   ├── withUsageLogger.ts          # Async usage logging
│   └── compose.ts                  # withProtection() helper
├── middleware.ts                   # Clerk route protection
├── prisma/
│   └── schema.prisma               # Tenant, ApiKey, UsageLog models
└── public/
```

---

## Database Schema

```prisma
model Tenant {
  id        String   @id @default(cuid())
  clerkId   String   @unique
  email     String   @unique
  name      String
  plan      Plan     @default(FREE)   // FREE | PRO | ENTERPRISE
  apiKeys   ApiKey[]
  usageLogs UsageLog[]
}

model ApiKey {
  id        String   @id @default(cuid())
  tenantId  String
  keyHash   String   @unique          // SHA-256 — raw key never stored
  prefix    String                   // Display prefix for logs
  label     String
  isActive  Boolean  @default(true)
  usageLogs UsageLog[]
}

model UsageLog {
  id         String   @id @default(cuid())
  tenantId   String
  keyId      String
  endpoint   String
  statusCode Int
  durationMs Int
  createdAt  DateTime @default(now())
}
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database (local or hosted, e.g. Neon, Supabase)
- [Clerk](https://clerk.com) application
- [Upstash Redis](https://upstash.com) database
- (Optional) [Resend](https://resend.com) account for quota emails

### Installation

```bash
# 1. Clone and enter the project
cd my-api-saas

# 2. Install dependencies
npm install

# 3. Copy environment variables (create .env from the template below)
# 4. Push the database schema
npx prisma db push

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Clerk webhook setup

In the Clerk Dashboard, add a webhook endpoint:

```text
URL:    https://your-domain.com/api/webhooks/clerk
Events: user.created
Secret: → set as CLERK_WEBHOOK_SECRET in .env
```

For local development, use a tunnel (e.g. [ngrok](https://ngrok.com)) or rely on the dashboard layout fallback (`getOrCreateTenant`) which creates the tenant on first visit.

---

## Environment Variables

Create a `.env` file in the project root:

```env
# ── Database ──────────────────────────────────────────
DATABASE_URL="postgresql://user:password@host:5432/gateify"
DIRECT_URL="postgresql://user:password@host:5432/gateify"

# ── Clerk ─────────────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."
CLERK_WEBHOOK_SECRET="whsec_..."

# ── Upstash Redis ─────────────────────────────────────
UPSTASH_REDIS_REST_URL="https://..."
UPSTASH_REDIS_REST_TOKEN="..."

# ── Email (optional) ──────────────────────────────────
RESEND_API_KEY="re_..."

# ── App ───────────────────────────────────────────────
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## API Reference

### Protected API (requires `X-API-Key`)

#### `GET /api/v1/data`

The sample endpoint developers call to verify their integration.

**Request**

```http
GET /api/v1/data
X-API-Key: sk_live_your_key_here
```

**Success — 200**

```json
{
  "success": true,
  "message": "API request successful",
  "tenant": "clx...",
  "timestamp": "2026-06-14T12:00:00.000Z",
  "data": {
    "sample": "This is your API response",
    "requestNumber": 1
  }
}
```

**Response headers**

```http
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 59
X-RateLimit-Reset: 1718367660
```

**Errors**

| Status | Condition | Body |
|--------|-----------|------|
| `401` | No header | `{ "error": "API key required" }` |
| `401` | Invalid / revoked key | `{ "error": "Invalid API key" }` |
| `429` | Rate limit exceeded | `{ "error": "Rate limit exceeded", "limit": 60, "remaining": 0, "reset": 1718367660 }` |

---

### Portal API (requires Clerk session)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/keys/generate` | Create a new API key. Body: `{ "label": "My App" }`. Returns `rawKey` once. |
| `GET` | `/api/keys/list` | List all keys for the current tenant (masked preview only). |
| `DELETE` | `/api/keys/revoke` | Revoke a key. Body: `{ "keyId": "..." }`. Sets `isActive: false` and clears Redis cache. |
| `GET` | `/api/usage` | Dashboard summary + 30-day chart data. |
| `GET` | `/api/usage?logs=true` | Filtered usage logs (supports `endpoint`, `statusCode`, `startDate`, `endDate`). |

---

## Dashboard

| Route | Description |
|-------|-------------|
| `/dashboard` | Metrics overview — requests today, monthly volume, quota %, 30-day traffic chart |
| `/dashboard/keys` | Generate, preview, and revoke API keys |
| `/dashboard/usage` | Searchable request log table with CSV export |

---

## Testing the Middleware Chain

Replace `sk_live_YOUR_KEY_HERE` with a key from **Dashboard → API Keys**.

### Valid request (200)

```bash
curl -X GET http://localhost:3000/api/v1/data \
  -H "X-API-Key: sk_live_YOUR_KEY_HERE"
```

### Missing key (401)

```bash
curl -X GET http://localhost:3000/api/v1/data
```

### Invalid key (401)

```bash
curl -X GET http://localhost:3000/api/v1/data \
  -H "X-API-Key: sk_live_invalid_key"
```

### Rate limit exceeded (429)

Send 61 requests within the same minute on a FREE plan:

```bash
# macOS / Linux
for i in {1..61}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -H "X-API-Key: sk_live_YOUR_KEY_HERE" \
    http://localhost:3000/api/v1/data
done
```

```powershell
# Windows PowerShell
1..61 | ForEach-Object {
  curl.exe -s -o NUL -w "%{http_code}`n" `
    -H "X-API-Key: sk_live_YOUR_KEY_HERE" `
    http://localhost:3000/api/v1/data
}
```

The 61st request should return `429`.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server at `localhost:3000` |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma db push` | Sync schema to database |
| `npx prisma studio` | Open Prisma database GUI |

---

## Deployment

Gateify is optimized for [Vercel](https://vercel.com):

1. Push to GitHub and import the repo in Vercel
2. Add all environment variables from [Environment Variables](#environment-variables)
3. Set `NEXT_PUBLIC_APP_URL` to your production domain
4. Update the Clerk webhook URL to your production `/api/webhooks/clerk` endpoint
5. Run `npx prisma db push` against your production database before first deploy

Ensure Upstash Redis and PostgreSQL are reachable from your deployment region for lowest latency on auth cache and rate-limit checks.

---

## License

Private project — all rights reserved.
