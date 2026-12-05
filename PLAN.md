# Property AI Automation Hub — Foundation & Core Lead Slice

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A runnable development build of the Property AI Automation Hub: one Next.js app, PostgreSQL via Docker, Prisma schema + seeded fictional data, an operations shell, and working lead management (list, filter, create, detail, notes, status changes) behind validated route handlers.

**Architecture:** Single Next.js App Router application. Server Components read through feature services; client mutations call Next.js route handlers. Prisma talks to PostgreSQL. Business rules live in `src/features/*`, not in components. No separate Express/Fastify API, no queue, no AI, no MCP in this milestone.

**Tech Stack:** Next.js 16 (App Router, TypeScript, Turbopack), React 19, Tailwind CSS 4, shadcn/ui, Prisma 6.19.3, PostgreSQL 17 (Docker Compose), Zod 4, Vitest, Prettier.

**Spec:** `property-ai-automation-hub-blueprint.md` — sections 3.4, 4, 6.2, 7, 8, 9, 12, 16 (Phases 0–1), 17, 18, and 21.

**Plan location:** Saved as `PLAN.md` at the repository root because the user asked for that path. The writing-plans default is `docs/superpowers/plans/`.

---

## Global Constraints

- **One backend entrypoint.** Next.js route handlers only. No Express, Fastify, tRPC, or GraphQL. The future MCP server is a second entrypoint importing the same services, not a second API.
- **No competing data layer.** Server Components + route handlers. No TanStack Query, no SWR, no server actions for mutations in this milestone.
- **Prisma 6.19.3 is pinned deliberately.** Prisma 7 requires a driver adapter and an ESM-only generated client; that is setup friction with no demo benefit. Revisit when the queue/MCP phases need it.
- **PostgreSQL 17 via Docker Compose.** Dev database `property_ai_hub`, test database `property_ai_hub_test`. UTC in the database.
- **Company-specific values live in `src/config/company.ts`.** Name, currency, timezone, locations, property types. Defaults: `Harborview Property Group`, `USD`, `UTC`, `Riverside`/`Hillcrest`/`Old Town`, `apartment`/`townhouse`/`land`. Env overrides: `COMPANY_NAME`, `DEFAULT_CURRENCY`, `APP_TIMEZONE`.
- **Validate every trust boundary with Zod.** Request bodies, query params, env overrides, and stored extracted JSON before display.
- **Money is `Decimal(12,2)` in PostgreSQL**, converted to `number` only in DTOs for display. Never float arithmetic in SQL.
- **Status changes go through the `ALLOWED` transition table in `src/features/leads/status.ts`.** No ad hoc status updates. Illegal transitions return `422 INVALID_STATUS_TRANSITION`.
- **Error envelope is always** `{ "error": { "code", "message", "details" } }`.
- **Fictional data only.** No real customer or company data. Demo labels stay visible.
- **No secrets in source control.** `.env` is ignored; `.env.example` contains placeholders only.
- **No AI, workflow engine, MCP, appointments, quotations, tasks, or queue in this plan.** Those are later milestones.
- **Every task ends with lint + typecheck + tests + build where applicable, and a commit.**

---

## Review Focus

The blueprint implies these failure modes; each one has a check in the task that owns the code.

1. **Partial contact data.** A lead with email only or phone only must save; a lead with neither must fail with a field-level 400, never a silent empty record. The database allows either column to be null; the API is what enforces “at least one”. (Task 7 schema test, Task 8 integration test.)
2. **Illegal or stale status changes.** `won → new` must be rejected and leave the row unchanged; a valid transition must be recorded in the activity log. (Task 7 unit test, Task 8 integration test.)
3. **Seed re-runs.** Running `npm run db:seed` twice must not duplicate leads, properties, inquiries, or activities. (Task 4 verification step.)
4. **Database unavailable.** `/api/health` must return `503` with `database.ok: false` rather than crash; pages must show an error boundary. (Task 6 unit test, Task 11 manual check.)
5. **Untrusted text.** Search input such as `' OR 1=1 --` must return no rows, not everything; notes containing `<script>` must round-trip as text and be escaped by React. (Task 8 integration test, Task 9 rendering review.)

---

## Current State

- Repository contains only `property-ai-automation-hub-blueprint.md`; no git repo, no `package.json`, no code.
- Node `v26.13.1`, npm `11.20.0`, git `2.56.0`, Docker `29.9.2`, Compose `5.6.1` are installed.
- PostgreSQL client is present; no local PostgreSQL server is running.
- The Docker socket is not accessible to the current user, and `sudo` requires a password. **Task 0 is manual and must be completed by the user.**
- Ports `3000` (Next.js) and `5432` (PostgreSQL) are free.

---

## Scope

**In this plan:** Blueprint Phase 0 + Phase 1. Scaffold, config, database, seed, shell, lead list/detail/create/update/notes/status, property list, dashboard counts, health check, tests, README.

**Out of this plan (later plans):**

| Plan | Blueprint phase | Contents |
| --- | --- | --- |
| 2 | Phase 2 | Inquiry form, raw inquiry storage, deterministic qualification, priority explanation |
| 3 | Phases 3–4 | Workflow engine, six automations, tasks, notifications, execution logs |
| 4 | Phase 5 | AI extraction behind a provider interface + mock fallback |
| 5 | Phase 6 | Appointments, quotations, deterministic pricing, approval |
| 6 | Phase 7 | Queue, retries, simulated integration adapters |
| 7 | Phase 8 | MCP server, read-only then draft-only tools, Agent Actions queue |
| 8 | Phase 9 | Polish, portfolio assets, deployment |

Each later plan gets its own file once this one is running.

---

## Task 0: Prerequisites (manual, no commit)

- [ ] **Step 1: Give the current user access to Docker**

Run:

```bash
sudo usermod -aG docker "$USER"
newgrp docker
docker ps
```

Expected: `docker ps` prints a table with no permission error.

If the group change is not possible, prefix every `docker compose` command in this plan with `sudo`. Prisma and Next.js connect over TCP and do not need Docker permission.

- [ ] **Step 2: Confirm ports are free**

```bash
ss -ltnp | grep -E ':(3000|5432)' || echo "ports free"
```

Expected: `ports free`.

---

## Task 1: Scaffold the Next.js app and tooling

**Files:**

- Create (via CLI): `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`
- Modify: `package.json`, `next.config.ts`, `.gitignore`, `.prettierrc.json`, `.prettierignore`
- Test: build + lint only

**Interfaces:**

- Consumes: nothing.
- Produces: `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run format`; `@/*` alias to `src/*`.

- [ ] **Step 1: Scaffold into a temporary directory, then move into the repo root**

The repo root already contains the blueprint, so `create-next-app` cannot scaffold in place.

```bash
npx create-next-app@latest tmp-scaffold \
  --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-npm --disable-git --skip-install --yes
cp -r tmp-scaffold/. .
rm -rf tmp-scaffold
npm install
```

Expected: `src/app`, `next.config.ts`, `package.json` exist at the repo root; `property-ai-automation-hub-blueprint.md` is untouched.

- [ ] **Step 2: Set the package name and scripts**

In `package.json`, set `"name": "property-ai-automation-hub"` and these scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "format": "prettier --write ."
  }
}
```

- [ ] **Step 3: Disable Cache Components and mark Prisma as server-external**

Replace `next.config.ts` with:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```

Keep the `turbopack.rules` block exactly as generated. This Next.js 16 scaffold wires Tailwind 4 through a Turbopack loader; deleting that block fails the build with `Module not found` for `globals.css`. `cacheComponents` is removed because this app reads the database on every request and the default dynamic behavior is simpler.

`serverExternalPackages` keeps Prisma's native engine out of the bundler.

- [ ] **Step 4: Add Prettier**

```bash
npm install -D prettier
```

Create `.prettierrc.json`:

```json
{
  "printWidth": 100
}
```

Create `.prettierignore`:

```text
node_modules
.next
out
build
coverage
package-lock.json
*.md
src/generated
```

- [ ] **Step 5: Allow the env templates through `.gitignore`**

Append to `.gitignore`:

```text
!.env.example
!.env.test
```

- [ ] **Step 6: Initialize git and verify the baseline**

```bash
git init -b main
npm run lint
npm run typecheck
npm run build
```

Expected: all three pass; the build lists `/` as a static route.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with TypeScript, Tailwind, and linting"
```

---

## Task 2: Company configuration module with validation

**Files:**

- Create: `src/config/company.ts`
- Create: `src/config/company.test.ts`
- Create: `vitest.config.ts`
- Modify: `package.json` (add `vitest` dev dependency)
- Test: `src/config/company.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces:
  - `type CompanyConfig = { name: string; currency: string; timezone: string; locations: string[]; propertyTypes: string[] }`
  - `defaultCompanyConfig: CompanyConfig`
  - `loadCompanyConfig(env?: NodeJS.ProcessEnv): CompanyConfig`
  - `company: CompanyConfig` (loaded once from `process.env`)

- [ ] **Step 1: Install Vitest and write the failing test**

```bash
npm install -D vitest
```

Create `src/config/company.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { loadCompanyConfig } from "./company";

describe("loadCompanyConfig", () => {
  it("uses the fictional Harborview defaults", () => {
    const config = loadCompanyConfig({});
    expect(config.name).toBe("Harborview Property Group");
    expect(config.currency).toBe("USD");
    expect(config.timezone).toBe("UTC");
    expect(config.locations).toEqual(["Riverside", "Hillcrest", "Old Town"]);
    expect(config.propertyTypes).toEqual(["apartment", "townhouse", "land"]);
  });

  it("reads environment overrides", () => {
    const config = loadCompanyConfig({
      COMPANY_NAME: "Acme Homes",
      DEFAULT_CURRENCY: "EUR",
      APP_TIMEZONE: "Europe/Berlin",
    });
    expect(config.name).toBe("Acme Homes");
    expect(config.currency).toBe("EUR");
    expect(config.timezone).toBe("Europe/Berlin");
  });

  it("rejects a non-ISO currency code", () => {
    expect(() => loadCompanyConfig({ DEFAULT_CURRENCY: "usd" })).toThrow();
  });

  it("rejects an unknown timezone", () => {
    expect(() => loadCompanyConfig({ APP_TIMEZONE: "Mars/Olympus" })).toThrow();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/config/company.test.ts
```

Expected: FAIL because `./company` does not exist.

- [ ] **Step 3: Implement `src/config/company.ts`**

Use Zod 4. Validate the currency with `/^[A-Z]{3}$/` and the timezone with `Intl.DateTimeFormat` inside a try/catch. Keep locations and property types as code constants; they are not environment-driven.

```ts
import { z } from "zod";

const isValidTimeZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

const companyConfigSchema = z.object({
  name: z.string().trim().min(1),
  currency: z.string().regex(/^[A-Z]{3}$/),
  timezone: z.string().refine(isValidTimeZone, "Unknown IANA timezone"),
  locations: z.array(z.string().min(1)).min(1),
  propertyTypes: z.array(z.string().min(1)).min(1),
});

export type CompanyConfig = z.infer<typeof companyConfigSchema>;

export const defaultCompanyConfig: CompanyConfig = {
  name: "Harborview Property Group",
  currency: "USD",
  timezone: "UTC",
  locations: ["Riverside", "Hillcrest", "Old Town"],
  propertyTypes: ["apartment", "townhouse", "land"],
};

export function loadCompanyConfig(env: NodeJS.ProcessEnv = process.env): CompanyConfig {
  return companyConfigSchema.parse({
    name: env.COMPANY_NAME || defaultCompanyConfig.name,
    currency: env.DEFAULT_CURRENCY || defaultCompanyConfig.currency,
    timezone: env.APP_TIMEZONE || defaultCompanyConfig.timezone,
    locations: defaultCompanyConfig.locations,
    propertyTypes: defaultCompanyConfig.propertyTypes,
  });
}

export const company = loadCompanyConfig();
```

Install Zod:

```bash
npm install zod
```

- [ ] **Step 4: Create `vitest.config.ts`**

Use a manual alias so tests do not need an extra path plugin.

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: ["**/*.int.test.ts", "node_modules/**"],
  },
});
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
npx vitest run src/config/company.test.ts
```

Expected: 4 passing tests.

- [ ] **Step 6: Commit**

```bash
git add src/config vitest.config.ts package.json package-lock.json
git commit -m "feat: add validated company configuration"
```

---

## Task 3: PostgreSQL, Prisma schema, and migration

**Files:**

- Create: `docker-compose.yml`
- Create: `docker/postgres/init.sql`
- Create: `.env.example`, `.env` (ignored)
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`
- Modify: `package.json` (Prisma scripts, `prisma.seed`, `postinstall`)
- Modify: `next.config.ts` (already marks Prisma external)
- Test: migration status + a live SQL query

**Interfaces:**

- Consumes: `DATABASE_URL` from `.env`.
- Produces:
  - `prisma: PrismaClient` singleton from `@/lib/prisma`
  - Prisma models `Lead`, `Inquiry`, `Property`, `LeadActivity`
  - Enums `LeadStatus`, `LeadPriority`, `LeadSource`, `LeadIntent`, `ActivityType`

- [ ] **Step 1: Install Prisma 6**

```bash
npm install @prisma/client@6.19.3
npm install -D prisma@6.19.3 tsx dotenv dotenv-cli
```

- [ ] **Step 2: Create the database service**

`docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:17-alpine
    container_name: piah-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: property_ai_hub
    ports:
      - "5432:5432"
    volumes:
      - piah-db-data:/var/lib/postgresql/data
      - ./docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d property_ai_hub"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  piah-db-data:
```

`docker/postgres/init.sql`:

```sql
CREATE DATABASE property_ai_hub_test;
```

The init script only runs when the volume is first created. If the volume already exists, recreate it with `docker compose down -v`.

- [ ] **Step 3: Create the env files**

`.env.example`:

```dotenv
# Application
NODE_ENV=development
APP_URL=http://localhost:3000
COMPANY_NAME=Harborview Property Group
APP_TIMEZONE=UTC
DEFAULT_CURRENCY=USD

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/property_ai_hub
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/property_ai_hub_test

# Redis (optional until the queue phase)
REDIS_URL=redis://localhost:6379

# AI provider (optional; the app must support mock mode)
AI_PROVIDER=mock
AI_API_KEY=
AI_MODEL=

# External integrations (future; never commit real credentials)
EMAIL_PROVIDER=mock
EMAIL_API_KEY=
CALENDAR_PROVIDER=mock
CALENDAR_CLIENT_ID=
CALENDAR_CLIENT_SECRET=
MESSAGING_PROVIDER=mock
MESSAGING_API_KEY=
MESSAGING_SENDER_ID=
```

`.env` (copy, ignored by git):

```bash
cp .env.example .env
```

`.env.test` (committed; local demo credentials only):

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/property_ai_hub_test
```

- [ ] **Step 4: Write the Prisma schema**

`prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum LeadStatus {
  new
  qualified
  contacted
  appointment_pending
  appointment_scheduled
  quotation_pending
  negotiation
  won
  lost
}

enum LeadPriority {
  high
  medium
  low
}

enum LeadSource {
  website
  manual
  referral
  demo_import
}

enum LeadIntent {
  purchase
  rent
  unknown
}

enum ActivityType {
  lead_created
  lead_updated
  note_added
  inquiry_received
}

model Lead {
  id           String       @id @default(cuid())
  name         String
  email        String?
  phone        String?
  source       LeadSource   @default(manual)
  status       LeadStatus   @default(new)
  priority     LeadPriority?
  location     String?
  propertyType String?
  budgetMin    Decimal?     @db.Decimal(12, 2)
  budgetMax    Decimal?     @db.Decimal(12, 2)
  currency     String
  intent       LeadIntent   @default(unknown)
  assignedToId String?
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  inquiries  Inquiry[]
  activities LeadActivity[]

  @@index([status])
  @@index([priority])
  @@index([email])
  @@index([createdAt])
}

model Inquiry {
  id               String     @id @default(cuid())
  leadId           String
  lead             Lead       @relation(fields: [leadId], references: [id], onDelete: Cascade)
  message          String
  source           LeadSource @default(website)
  receivedAt       DateTime   @default(now())
  extractionStatus String     @default("pending")
  extractedData    Json?

  @@index([leadId])
}

model Property {
  id                 String   @id @default(cuid())
  title              String
  referenceCode      String   @unique
  description        String
  type               String
  location           String
  price              Decimal  @db.Decimal(12, 2)
  currency           String
  bedrooms           Int?
  bathrooms          Int?
  availabilityStatus String   @default("available")
  coverImageUrl      String?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}

model LeadActivity {
  id          String       @id @default(cuid())
  leadId      String
  lead        Lead         @relation(fields: [leadId], references: [id], onDelete: Cascade)
  type        ActivityType
  description String
  metadata    Json?
  createdById String?
  createdAt   DateTime     @default(now())

  @@index([leadId, createdAt])
}
```

Only the four tables this milestone uses are created. Follow-up tasks, appointments, quotations, workflow tables, notifications, and tool invocations are added by later migrations.

- [ ] **Step 5: Add Prisma scripts to `package.json`**

```json
{
  "scripts": {
    "db:up": "docker compose up -d db",
    "db:down": "docker compose down",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "prisma db seed",
    "db:reset": "prisma migrate reset --force",
    "db:studio": "prisma studio",
    "test:integration": "dotenv -e .env.test -- prisma migrate deploy && dotenv -e .env.test -- vitest run --config vitest.integration.config.ts",
    "postinstall": "prisma generate"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

- [ ] **Step 6: Create the Prisma client singleton**

`src/lib/prisma.ts`:

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

- [ ] **Step 7: Start the database and apply the migration**

```bash
npm run db:up
docker compose ps
npm run db:migrate -- --name init
npx prisma migrate status
npx prisma generate
```

Expected: the container is `healthy`; `migrate status` reports the `init` migration applied; `generate` succeeds.

- [ ] **Step 8: Verify the tables exist**

```bash
docker compose exec -T db psql -U postgres -d property_ai_hub -c '\dt'
```

Expected: `Lead`, `Inquiry`, `Property`, and `LeadActivity` tables are listed.

- [ ] **Step 9: Commit**

```bash
git add docker-compose.yml docker .env.example .env.test prisma src/lib/prisma.ts package.json package-lock.json next.config.ts
git commit -m "feat: add PostgreSQL, Prisma schema, and initial migration"
```

Do not stage `.env`.

---

## Task 4: Idempotent fictional seed data

**Files:**

- Create: `prisma/seed.ts`
- Test: run the seed twice and compare row counts

**Interfaces:**

- Consumes: `prisma` schema from Task 3, `company` config from Task 2.
- Produces: 3 properties, 4 leads, 3 inquiries, seeded activities with stable IDs.

- [ ] **Step 1: Write `prisma/seed.ts`**

Use fixed IDs and `upsert` for properties/leads/inquiries. Delete activities for the seed lead IDs before recreating them, so re-runs replace rather than duplicate. Import `dotenv/config` so `prisma db seed` works regardless of CLI env loading. Use relative imports (`../src/config/company`) because `tsx` does not need the `@` alias here.

Seed content:

- Properties:
  - `seed-prop-apt-rv-001` — `APT-RV-001`, “Riverside Loft”, apartment, Riverside, USD 450,000, 2 bed, 2 bath.
  - `seed-prop-th-hc-002` — `TH-HC-002`, “Hillcrest Townhouse”, townhouse, Hillcrest, USD 620,000, 3 bed, 3 bath.
  - `seed-prop-land-ot-003` — `LAND-OT-003`, “Old Town Plot”, land, Old Town, USD 210,000, no bedrooms.
- Leads:
  - `seed-lead-riverside` — Maya Chen, `maya.chen@example.com`, website, `new`, `high`, purchase, apartment, Riverside, budget 450000, USD. Inquiry contains the blueprint’s sample message. `extractedData` contains the blueprint’s sample structured output.
  - `seed-lead-hillcrest` — Daniel Okafor, `daniel.okafor@example.com`, referral, `contacted`, `medium`, rent, townhouse, Hillcrest, budget 3200, USD.
  - `seed-lead-oldtown` — Priya Nair, `priya.nair@example.com`, website, `new`, `low`, purchase, land, Old Town, no budget.
  - `seed-lead-incomplete` — Sam Rivera, `sam.rivera@example.com`, no phone, manual, `new`, `low`, unknown intent, no location, no budget. The manual-review case: enough to exist, not enough to act on. Its inquiry's `extractedData` carries `requiresHumanReview: true` and `missingInformation: ["budget"]`.
- Activities: one `lead_created` per lead and one `note_added` for the Riverside lead. Timestamps spread over the last few days so the dashboard looks alive.

End the script with a `console.log` of counts and `await prisma.$disconnect()`.

The blueprint asks for “a customer with incomplete contact information who needs manual review”. This seed expresses that as *missing phone and missing budget*, not as *no contact at all*, because the API requires at least one contact method and stored data should obey the same rule the API enforces. An unreachable lead is not a lead.

- [ ] **Step 2: Run the seed**

```bash
npm run db:seed
```

Expected: the script logs the seeded counts and exits 0.

- [ ] **Step 3: Run it again and verify idempotency**

```bash
npm run db:seed
docker compose exec -T db psql -U postgres -d property_ai_hub \
  -c 'select (select count(*) from "Lead") as leads, (select count(*) from "Property") as properties, (select count(*) from "Inquiry") as inquiries, (select count(*) from "LeadActivity") as activities;'
```

Expected: `leads = 4`, `properties = 3`, `inquiries = 3`, `activities = 5` after both runs. Counts must not grow on the second run.

- [ ] **Step 4: Commit**

```bash
git add prisma/seed.ts
git commit -m "feat: add idempotent fictional seed data"
```

---

## Task 5: Application shell, navigation, and placeholder pages

**Files:**

- Create: `src/components/app-shell.tsx`
- Create: `src/components/sidebar-nav.tsx` (client component)
- Create: `src/components/demo-banner.tsx`
- Create: `src/components/page-placeholder.tsx`
- Create: `src/app/(dashboard)/layout.tsx`
- Create: `src/app/(dashboard)/page.tsx`
- Create: `src/app/(dashboard)/leads/page.tsx` (temporary placeholder; replaced in Task 9)
- Create: `src/app/(dashboard)/properties/page.tsx` (temporary placeholder; replaced in Task 10)
- Create: `src/app/(dashboard)/tasks/page.tsx`
- Create: `src/app/(dashboard)/appointments/page.tsx`
- Create: `src/app/(dashboard)/quotations/page.tsx`
- Create: `src/app/(dashboard)/automations/page.tsx`
- Create: `src/app/(dashboard)/execution-logs/page.tsx`
- Create: `src/app/(dashboard)/settings/page.tsx`
- Create: `src/app/error.tsx`
- Create: `src/app/not-found.tsx`
- Modify: `src/app/layout.tsx`, `src/app/globals.css`
- Delete: `src/app/page.tsx` (replaced by the route-group page)
- Test: build + manual navigation

**Interfaces:**

- Consumes: `company` from `@/config/company`.
- Produces: shared `AppShell`, `SidebarNav`, `DemoBanner`, `PagePlaceholder`.

- [ ] **Step 1: Initialize shadcn/ui and add the components this milestone uses**

```bash
npx shadcn@latest init -y -d -b radix
npx shadcn@latest add button badge card separator -y
```

Expected: `components.json`, `src/lib/utils.ts`, and `src/components/ui/*` are created. The CLI may update `src/app/globals.css` and the font setup in `src/app/layout.tsx`; re-apply the company metadata after it runs.

- [ ] **Step 2: Wire the root layout**

`src/app/layout.tsx` keeps the generated font variables and sets:

```ts
export const metadata: Metadata = {
  title: `${company.name} — Lead Operations`,
  description: "Demo property lead operations dashboard.",
};
```

Keep `<html lang="en">` and the generated font classes.

- [ ] **Step 3: Build the shell**

`src/app/(dashboard)/layout.tsx` starts with:

```ts
export const dynamic = "force-dynamic";
```

With Cache Components disabled, a page that awaits Prisma is prerendered at build time by default. That bakes stale rows into the build and makes `npm run build` fail when the database is down. One line on the group layout keeps every dashboard route dynamic.

`AppShell` is a server component that renders:

- A left sidebar (hidden below `md`) with `company.name` and `SidebarNav`.
- A mobile top bar with the company name and the same navigation in a horizontal scroll row.
- A `DemoBanner` above the page content: `DEMO DATA — fictional records and simulated integrations`.
- `<main className="p-6">{children}</main>`.

`SidebarNav` is a client component using `usePathname`. Items, in order:

```ts
const items = [
  { href: "/", label: "Overview" },
  { href: "/leads", label: "Leads" },
  { href: "/properties", label: "Properties" },
  { href: "/tasks", label: "Tasks" },
  { href: "/appointments", label: "Appointments" },
  { href: "/quotations", label: "Quotations" },
  { href: "/automations", label: "Automations" },
  { href: "/execution-logs", label: "Execution Logs" },
  { href: "/settings", label: "Settings" },
];
```

Active state: exact match for `/`, `startsWith` for the rest. Do not add “Agent Actions” yet; it appears only when MCP is enabled (Phase 8).

- [ ] **Step 4: Add placeholder pages**

`PagePlaceholder` takes `{ title, phase, description }` and renders a heading, a muted phase label, and the description.

Use it for `/tasks`, `/appointments`, `/quotations`, `/automations`, `/execution-logs`, `/settings`. Example for tasks:

```tsx
<PagePlaceholder
  title="Tasks"
  phase="Phase 4"
  description="Follow-up tasks and in-app notifications are built with the workflow engine."
/>
```

The temporary `/leads` and `/properties` placeholders say “Built in this milestone” and are replaced by Tasks 9 and 10.

- [ ] **Step 5: Add error and not-found boundaries**

`src/app/error.tsx` must be a client component:

```tsx
"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The page could not load. Check that the database is running, then try again.
      </p>
      <button className="mt-4 rounded-md border px-3 py-2 text-sm" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
```

`src/app/not-found.tsx` renders a simple “Page not found” with a link to `/`.

- [ ] **Step 6: Delete the scaffold home page and verify**

```bash
rm src/app/page.tsx
npm run typecheck
npm run build
```

Expected: build succeeds; `/`, `/leads`, `/properties`, and the placeholder routes are listed.

- [ ] **Step 7: Run the dev server and click every nav item**

```bash
npm run dev
```

Expected: every nav item resolves; no 404; the active item is highlighted; the demo banner is visible.

- [ ] **Step 8: Commit**

```bash
git add src components.json
git commit -m "feat: add dashboard shell, navigation, and placeholder pages"
```

---

## Task 6: API foundation and health check

**Files:**

- Create: `src/lib/errors.ts`
- Create: `src/lib/api.ts`
- Create: `src/lib/db-health.ts`
- Create: `src/lib/db-health.test.ts`
- Create: `src/app/api/health/route.ts`
- Test: `src/lib/db-health.test.ts`, manual `curl`

**Interfaces:**

- Consumes: `prisma` from `@/lib/prisma`, `company` from `@/config/company`.
- Produces:
  - `NotFoundError`, `ValidationError`, `InvalidTransitionError`
  - `ok(data, status?)`, `fail(status, code, message, details?)`, `fromError(error)`
  - `checkDatabase(db?): Promise<{ ok: boolean; latencyMs: number }>`
  - `GET /api/health` → `200` or `503`

- [ ] **Step 1: Write the failing health test**

`src/lib/db-health.test.ts`:

```ts
import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { checkDatabase } from "./db-health";

describe("checkDatabase", () => {
  it("reports ok when the query succeeds", async () => {
    const db = { $queryRaw: async () => [{ "?column?": 1 }] } as unknown as Pick<
      PrismaClient,
      "$queryRaw"
    >;
    await expect(checkDatabase(db)).resolves.toMatchObject({ ok: true });
  });

  it("reports failure when the query throws", async () => {
    const db = {
      $queryRaw: async () => {
        throw new Error("connection refused");
      },
    } as unknown as Pick<PrismaClient, "$queryRaw">;
    await expect(checkDatabase(db)).resolves.toMatchObject({ ok: false });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/lib/db-health.test.ts
```

Expected: FAIL because `./db-health` does not exist.

- [ ] **Step 3: Implement `src/lib/db-health.ts`**

```ts
import type { PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";

export async function checkDatabase(
  db: Pick<PrismaClient, "$queryRaw"> = prisma,
): Promise<{ ok: boolean; latencyMs: number }> {
  const startedAt = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - startedAt };
  } catch {
    return { ok: false, latencyMs: Date.now() - startedAt };
  }
}
```

- [ ] **Step 4: Implement errors and the API envelope**

`src/lib/errors.ts`:

```ts
export class NotFoundError extends Error {}

export class ValidationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export class InvalidTransitionError extends Error {
  constructor(
    public from: string,
    public to: string,
  ) {
    super(`Cannot change status from "${from}" to "${to}".`);
  }
}
```

`src/lib/api.ts` maps `ZodError` → `400 VALIDATION_ERROR`, `NotFoundError` → `404 NOT_FOUND`, `ValidationError` → `400` with its code, `InvalidTransitionError` → `422 INVALID_STATUS_TRANSITION`, everything else → logged `500 INTERNAL_ERROR`. `details` for Zod errors is `issue.path.join(".")` plus the message. Never return a stack trace.

- [ ] **Step 5: Implement `GET /api/health`**

Return:

```json
{
  "status": "ok",
  "database": { "ok": true, "latencyMs": 2 },
  "company": { "name": "Harborview Property Group", "currency": "USD", "timezone": "UTC" },
  "timestamp": "2026-12-05T00:00:00.000Z"
}
```

HTTP `200` when the database is reachable, `503` with `"status": "degraded"` when it is not.

- [ ] **Step 6: Run the test and the health check**

```bash
npx vitest run src/lib/db-health.test.ts
npm run dev
curl -s http://localhost:3000/api/health
```

Expected: 2 passing tests; `curl` prints `"status":"ok"`.

- [ ] **Step 7: Verify the failure path**

```bash
npm run db:down
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/health
npm run db:up
```

Expected: `503` while the database is stopped, then `200` after it restarts.

- [ ] **Step 8: Commit**

```bash
git add src/lib src/app/api/health
git commit -m "feat: add API error envelope and database health check"
```

---

## Task 7: Lead domain — constants, schemas, transitions, and service

**Files:**

- Create: `src/features/leads/constants.ts`
- Create: `src/features/leads/schemas.ts`
- Create: `src/features/leads/schemas.test.ts`
- Create: `src/features/leads/status.ts`
- Create: `src/features/leads/status.test.ts`
- Create: `src/features/leads/service.ts`
- Test: unit tests; integration coverage lands in Task 8

**Interfaces:**

- Consumes: `prisma`, `company`, errors, Prisma enums.
- Produces:
  - `LEAD_STATUSES`, `LEAD_PRIORITIES`, `LEAD_SOURCES`, `LEAD_INTENTS`
  - `type LeadStatus`, `LeadPriority`, `LeadSource`, `LeadIntent`
  - `createLeadSchema`, `updateLeadSchema`, `listLeadsQuerySchema`, `extractedDataSchema`
  - `canTransition(from, to): boolean`, `getAllowedTransitions(from): LeadStatus[]`
  - `createLead(input): Promise<{ id: string }>`
  - `updateLead(id, input): Promise<{ id: string }>`
  - `addNote(id, note): Promise<{ id: string }>`
  - `listLeads(input): Promise<{ items: LeadListItem[]; total: number; page: number; pageSize: number }>`
  - `getLead(id): Promise<LeadDetail | null>`
  - DTO types `LeadListItem`, `LeadDetail` with ISO date strings and numeric budgets

- [ ] **Step 1: Write the failing schema and transition tests**

`src/features/leads/schemas.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createLeadSchema, listLeadsQuerySchema } from "./schemas";

describe("createLeadSchema", () => {
  it("accepts a lead with only an email", () => {
    expect(
      createLeadSchema.safeParse({ name: "Maya Chen", email: "maya@example.com" }).success,
    ).toBe(true);
  });

  it("accepts a lead with only a phone", () => {
    expect(
      createLeadSchema.safeParse({ name: "Sam Rivera", phone: "+1 555 0100" }).success,
    ).toBe(true);
  });

  it("rejects a lead with no email and no phone", () => {
    expect(createLeadSchema.safeParse({ name: "No Contact" }).success).toBe(false);
  });

  it("rejects a budget minimum above the maximum", () => {
    expect(
      createLeadSchema.safeParse({
        name: "Budget Buyer",
        email: "buyer@example.com",
        budgetMin: 500000,
        budgetMax: 400000,
      }).success,
    ).toBe(false);
  });

  it("treats blank strings as missing", () => {
    const parsed = createLeadSchema.parse({
      name: "Maya Chen",
      email: "maya@example.com",
      phone: "   ",
    });
    expect(parsed.phone).toBeUndefined();
  });
});

describe("listLeadsQuerySchema", () => {
  it("applies safe pagination defaults", () => {
    expect(listLeadsQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
  });

  it("rejects a page size above 50", () => {
    expect(listLeadsQuerySchema.safeParse({ pageSize: "500" }).success).toBe(false);
  });
});
```

`src/features/leads/status.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { canTransition, getAllowedTransitions } from "./status";

describe("lead status transitions", () => {
  it("allows new → contacted", () => {
    expect(canTransition("new", "contacted")).toBe(true);
  });

  it("allows contacted → appointment_pending", () => {
    expect(canTransition("contacted", "appointment_pending")).toBe(true);
  });

  it("rejects won → new", () => {
    expect(canTransition("won", "new")).toBe(false);
  });

  it("returns no transitions from a terminal status", () => {
    expect(getAllowedTransitions("lost")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
npx vitest run src/features/leads
```

Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement constants and status rules**

`constants.ts` exports `as const` arrays for statuses, priorities, sources, and intents, plus derived types. Keep the values identical to the Prisma enums.

`status.ts`:

```ts
import type { LeadStatus } from "./constants";

const ALLOWED: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ["qualified", "contacted", "lost"],
  qualified: ["contacted", "appointment_pending", "quotation_pending", "lost"],
  contacted: ["appointment_pending", "quotation_pending", "negotiation", "won", "lost"],
  appointment_pending: ["appointment_scheduled", "contacted", "lost"],
  appointment_scheduled: ["quotation_pending", "negotiation", "won", "lost"],
  quotation_pending: ["negotiation", "won", "lost"],
  negotiation: ["won", "lost"],
  won: [],
  lost: [],
};

export function canTransition(from: LeadStatus, to: LeadStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function getAllowedTransitions(from: LeadStatus): LeadStatus[] {
  return [...ALLOWED[from]];
}
```

- [ ] **Step 4: Implement the Zod schemas**

`schemas.ts`:

- `emptyToUndefined` preprocess for email, phone, budget, and text fields.
- `moneySchema`: accepts a finite, non-negative number up to 1,000,000,000 or a decimal string matching `^\d{1,10}(\.\d{1,2})?$`, and normalizes to a string. There is no float arithmetic anywhere; the string goes straight into a Prisma `Decimal`.
- `leadFieldsSchema`: required trimmed `name` (2–120), optional email, phone, source, intent, location, propertyType, budgetMin, budgetMax. No defaults here; the service applies `manual`/`unknown`.
- `createLeadSchema = leadFieldsSchema.refine(at least one contact).refine(budgetMin ≤ budgetMax when both exist)`.
- `updateLeadSchema`: the same fields but optional, and `nullish` for the clearable ones (`email`, `phone`, `location`, `propertyType`, `budgetMin`, `budgetMax`) so `null` means “clear” and an omitted key means “keep”. Reuse the budget-order refine, skipping it when either side is null. `name` and `status` stay optional but non-null.
- `listLeadsQuerySchema`: `page` (coerce int, min 1, default 1), `pageSize` (coerce int, 1–50, default 20), optional `q`, `status`, `priority`, `source`, `location`. `q` trimmed and max 120.
- `extractedDataSchema`: optional `intent`, `propertyType`, `location`, `budget { min, max, currency }`, `bedrooms`, `preferredContactMethod`, `requestedAction`, `summary`, `missingInformation`, `requiresHumanReview`. Unknown keys are stripped.

- [ ] **Step 5: Implement `service.ts`**

DTO mapping:

```ts
type LeadListItem = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority | null;
  location: string | null;
  propertyType: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: string;
  intent: LeadIntent;
  createdAt: string;
  updatedAt: string;
};
```

Rules:

- `createLead`: in one transaction, create the lead (`currency` from `company.currency`, source default `manual`, intent default `unknown`) and a `lead_created` activity. Return `{ id }`.
- `updateLead`: fetch the existing row; 404 if absent. `undefined` means “leave unchanged”; `null` means “clear”. If `status` is present and different, reject illegal transitions with `InvalidTransitionError`. Compute the merged email/phone; if both are empty, throw `ValidationError("CONTACT_REQUIRED", ...)` before writing anything. Update and write one `lead_updated` activity whose description names the changed fields, not their values.
- `addNote`: 404 if absent; create a `note_added` activity containing the note; return `{ id }` of the activity.
- `listLeads`: build a Prisma `where`; `q` searches `name`, `email`, `phone` with `contains` and `mode: "insensitive"`; filters on status/priority/source/location. `Promise.all` for `findMany` (skip/take, newest first) and `count`. Map to DTOs.
- `getLead`: include `inquiries` (newest first) and `activities` (newest first); map to DTO. Return `null` when absent.
- Use `Number(decimal)` only in DTO mapping; `null` stays `null`.

- [ ] **Step 6: Run the unit tests**

```bash
npx vitest run src/features/leads
```

Expected: all schema and transition tests pass.

- [ ] **Step 7: Typecheck**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add src/features/leads
git commit -m "feat: add lead schemas, status transitions, and domain service"
```

---

## Task 8: Lead REST endpoints and integration tests

**Files:**

- Create: `src/app/api/leads/route.ts`
- Create: `src/app/api/leads/[id]/route.ts`
- Create: `src/app/api/leads/[id]/notes/route.ts`
- Create: `vitest.integration.config.ts`
- Create: `tests/setup.int.ts`
- Create: `src/features/leads/service.int.test.ts`
- Test: `npm run test:integration`

**Interfaces:**

- Consumes: Task 7 service and schemas; Task 6 API helpers and errors.
- Produces:
  - `GET /api/leads` → `{ data: { items, total, page, pageSize } }`
  - `POST /api/leads` → `201 { data: { id } }`
  - `GET /api/leads/:id` → `{ data: LeadDetail }` or `404`
  - `PATCH /api/leads/:id` → `{ data: { id } }`; illegal status → `422`
  - `POST /api/leads/:id/notes` → `201 { data: { id } }`

- [ ] **Step 1: Write the failing integration test**

`src/features/leads/service.int.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { InvalidTransitionError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createLead, listLeads, updateLead } from "./service";

describe("lead service", () => {
  it("persists a lead and its creation activity in one transaction", async () => {
    const { id } = await createLead({
      name: "Test Buyer",
      email: "buyer@example.com",
      source: "manual",
      intent: "purchase",
    });

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { activities: true },
    });

    expect(lead?.name).toBe("Test Buyer");
    expect(lead?.currency).toBe("USD");
    expect(lead?.activities.map((activity) => activity.type)).toContain("lead_created");
  });

  it("rejects clearing the only contact method", async () => {
    const { id } = await createLead({ name: "Phone Only", phone: "+1 555 0100" });

    await expect(updateLead(id, { phone: null })).rejects.toBeInstanceOf(ValidationError);

    const lead = await prisma.lead.findUnique({ where: { id } });
    expect(lead?.phone).toBe("+1 555 0100");
  });

  it("allows clearing a contact method when another remains", async () => {
    const { id } = await createLead({
      name: "Two Contacts",
      email: "two@example.com",
      phone: "+1 555 0111",
    });

    await expect(updateLead(id, { phone: null })).resolves.toEqual({ id });

    const lead = await prisma.lead.findUnique({ where: { id } });
    expect(lead?.phone).toBeNull();
    expect(lead?.email).toBe("two@example.com");
  });

  it("records a legal status change and rejects won → new", async () => {
    const { id } = await createLead({ name: "Status Buyer", email: "status@example.com" });
    await updateLead(id, { status: "contacted" });
    await updateLead(id, { status: "won" });

    await expect(updateLead(id, { status: "new" })).rejects.toBeInstanceOf(
      InvalidTransitionError,
    );

    const lead = await prisma.lead.findUnique({ where: { id } });
    expect(lead?.status).toBe("won");
  });

  it("treats search input as data, not SQL", async () => {
    await createLead({ name: "Riverside Buyer", email: "riverside@example.com" });
    const result = await listLeads({ page: 1, pageSize: 20, q: "' OR 1=1 --" });
    expect(result.items).toHaveLength(0);
  });
});
```

The second test assumes `updateLead` treats `undefined` as “leave unchanged” and `null` as “clear this field”. That is the intended interface: an omitted key means no change, an explicit `null` clears. The service must reject the update if clearing leaves the lead with neither email nor phone, and must not write anything in that case.

- [ ] **Step 2: Add the integration test harness**

`vitest.integration.config.ts`:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.int.test.ts"],
    setupFiles: ["./tests/setup.int.ts"],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
```

`tests/setup.int.ts`:

```ts
import { afterAll, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";

beforeEach(async () => {
  await prisma.leadActivity.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.lead.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

The `.env.test` database must exist. If the volume predates `init.sql`, run `docker compose down -v && npm run db:up`.

- [ ] **Step 3: Run the tests to verify they fail**

```bash
npm run test:integration
```

Expected: FAIL because the service rules or the endpoints are incomplete. (The service exists from Task 7; the tests should expose any gap in the merge/transition logic.)

- [ ] **Step 4: Implement the route handlers**

Keep them thin: parse, validate, call the service, return the envelope, map errors with `fromError`.

`src/app/api/leads/route.ts`:

```ts
import { NextRequest } from "next/server";
import { fromError, ok } from "@/lib/api";
import { createLeadSchema, listLeadsQuerySchema } from "@/features/leads/schemas";
import { createLead, listLeads } from "@/features/leads/service";

export async function GET(request: NextRequest) {
  try {
    const parsed = listLeadsQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    return ok(await listLeads(parsed));
  } catch (error) {
    return fromError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createLeadSchema.parse(body);
    return ok(await createLead(parsed), 201);
  } catch (error) {
    return fromError(error);
  }
}
```

`src/app/api/leads/[id]/route.ts` uses the Next 16 async params signature:

```ts
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) return fail(404, "NOT_FOUND", "Lead not found.");
  return ok(lead);
}
```

`PATCH` parses `updateLeadSchema` and calls `updateLead`.

`notes/route.ts` accepts `{ note: string }`, trims it, rejects empty with 400, then calls `addNote`.

- [ ] **Step 5: Run the integration tests**

```bash
npm run test:integration
```

Expected: all integration tests pass.

- [ ] **Step 6: Smoke-test the endpoints**

```bash
npm run dev
curl -s http://localhost:3000/api/leads
curl -s -X POST http://localhost:3000/api/leads \
  -H 'content-type: application/json' \
  -d '{"name":"Curl Buyer","email":"curl@example.com"}'
curl -s http://localhost:3000/api/leads/<returned-id>
```

Expected: list envelope, `201` with an id, then the lead detail with a `lead_created` activity.

- [ ] **Step 7: Commit**

```bash
git add src/app/api/leads src/features/leads/service.int.test.ts vitest.integration.config.ts tests
git commit -m "feat: add lead REST endpoints with integration tests"
```

---

## Task 9: Lead UI — list, filters, create, detail, notes, status

**Files:**

- Create: `src/features/leads/components/create-lead-form.tsx`
- Create: `src/features/leads/components/status-form.tsx`
- Create: `src/features/leads/components/note-form.tsx`
- Create: `src/features/leads/components/lead-filters.tsx`
- Create: `src/features/leads/query.ts` (URL builder)
- Create: `src/lib/format.ts`
- Modify: `src/app/(dashboard)/leads/page.tsx`
- Create: `src/app/(dashboard)/leads/new/page.tsx`
- Create: `src/app/(dashboard)/leads/[id]/page.tsx`
- Test: unit schema coverage already exists; manual flow + build

**Interfaces:**

- Consumes: `listLeads`, `getLead`, `createLead`, `updateLead`, `addNote`, DTOs, `getAllowedTransitions`, `company`.
- Produces: working `/leads`, `/leads/new`, `/leads/:id`.

- [ ] **Step 1: Add formatting helpers**

`src/lib/format.ts`:

- `formatMoney(value: number, currency: string)` → `Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 })`.
- `formatDate(iso: string)` → `Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: company.timezone })`.
- `formatDateTime(iso: string)` → same with `dateStyle` and `timeStyle: "short"`.

- [ ] **Step 2: Build the lead list page**

`src/app/(dashboard)/leads/page.tsx` is a server component. Read `searchParams` (a Promise in Next 16), parse with `listLeadsQuerySchema.safeParse`, fall back to `{ page: 1, pageSize: 20 }` on failure, call `listLeads`, and render:

- Heading “Leads” + “New lead” button linking to `/leads/new`.
- `LeadFilters` (a server-rendered `<form method="get">`) with text search, status, priority, source, and location selects populated from constants/company config.
- A table: name, contact, location, budget, status badge, priority badge, created date. Each row links to `/leads/:id`.
- Empty state: “No leads match these filters.”
- Pagination: previous/next links using `buildLeadsHref`.

`src/features/leads/query.ts`:

```ts
export function buildLeadsHref(
  current: { page: number; pageSize: number } & Record<string, unknown>,
  overrides: Record<string, unknown>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...current, ...overrides })) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  return `/leads?${params.toString()}`;
}
```

- [ ] **Step 3: Build the create form**

`src/app/(dashboard)/leads/new/page.tsx` is a server component that passes `company.locations` and `company.propertyTypes` to `CreateLeadForm`. The form is a client component:

- Fields: name, email, phone, source, intent, location, property type, budget min, budget max.
- Build the payload by omitting blank strings.
- `POST /api/leads`; on `201`, `router.push(`/leads/${id}`)` and `router.refresh()`.
- On `400`, display the general message and field errors under the matching inputs.
- Disable the submit button while pending; show a visible error state.

Add `input`, `label`, and `textarea` via shadcn in this task:

```bash
npx shadcn@latest add input label textarea -y
```

Use native `<select>` elements styled with Tailwind for source/intent/location/property type. This avoids pulling the Radix Select markup into three forms for no benefit.

- [ ] **Step 4: Build the lead detail page**

`src/app/(dashboard)/leads/[id]/page.tsx` is a server component. `params` is a Promise in Next 16. Call `getLead`; call `notFound()` when missing.

Sections:

- Header: name, status badge, priority badge, source, “added” date.
- Contact card: email, phone, intent, location, property type, budget range, currency.
- Raw inquiry: each inquiry message in a bordered block, with received date and source. If none, “No inquiry recorded (manual lead).”
- Extracted information: for each inquiry, `extractedDataSchema.safeParse(inquiry.extractedData)`; if valid, show intent, property type, location, budget, bedrooms, requested action, summary, and a `PENDING HUMAN REVIEW` badge when requested. If invalid or absent, “No validated extracted data.”
- Qualification: “Deterministic qualification arrives in Phase 2.” Do not fake a score.
- Activity timeline: type, description, timestamp, newest first.
- `NoteForm` and `StatusForm` side by side or stacked.

- [ ] **Step 5: Build the note and status forms**

`NoteForm` (client): textarea, `POST /api/leads/:id/notes`, refresh, clear on success, show errors.

`StatusForm` (client): receives `current` and `allowed` (from `getAllowedTransitions`). If `allowed` is empty, render “No further status changes.” Otherwise a native select + submit; `PATCH /api/leads/:id` with `{ status }`; on `422`, show the server message; on success, refresh.

Never offer statuses outside the allowed list in the UI.

- [ ] **Step 6: Verify the flow manually**

```bash
npm run dev
```

Check, in order:

1. `/leads` shows the four seeded leads; filters narrow the list.
2. Create a lead with only an email → succeeds and redirects to its detail page.
3. Create a lead with no email and no phone → form shows a field error; no lead is created.
4. Add a note → it appears in the timeline after refresh.
5. Change `new → contacted` → succeeds; the timeline records it.
6. Try an illegal transition by API (`won → new`) → `422`; the UI never offers it.

- [ ] **Step 7: Verify and commit**

```bash
npm run lint
npm run typecheck
npm run build
git add src/features/leads src/app/\(dashboard\)/leads src/lib/format.ts components.json
git commit -m "feat: add lead list, create, detail, notes, and status UI"
```

---

## Task 10: Property list and dashboard counts

**Files:**

- Create: `src/features/properties/service.ts`
- Create: `src/features/dashboard/service.ts`
- Create: `src/features/dashboard/service.test.ts` (only if the aggregation logic is non-trivial; otherwise skip)
- Create: `src/app/api/properties/route.ts`
- Create: `src/app/api/dashboard/summary/route.ts`
- Modify: `src/app/(dashboard)/properties/page.tsx`
- Modify: `src/app/(dashboard)/page.tsx`
- Test: manual + build

**Interfaces:**

- Consumes: `prisma`, `company`.
- Produces:
  - `listProperties(): Promise<PropertyDto[]>`
  - `getDashboardSummary(): Promise<DashboardSummary>`
  - `GET /api/properties` → `{ data: { items } }`
  - `GET /api/dashboard/summary` → `{ data: DashboardSummary }`

- [ ] **Step 1: Implement the property service and page**

`PropertyDto` fields: id, title, referenceCode, description, type, location, price (number), currency, bedrooms, bathrooms, availabilityStatus. Map `Decimal` to `number`; order by `createdAt` ascending.

The page renders cards or a table with a `DEMO DATA` badge, formatted price, type, location, bedrooms/bathrooms, and availability. Empty state: “No properties seeded. Run `npm run db:seed`.”

- [ ] **Step 2: Implement the dashboard service**

`DashboardSummary`:

```ts
type DashboardSummary = {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  highPriorityLeads: number;
  totalProperties: number;
  recentActivities: {
    id: string;
    type: string;
    description: string;
    createdAt: string;
    lead: { id: string; name: string };
  }[];
};
```

Use `Promise.all` with `prisma.lead.count` (total, status `new`, status `qualified`, priority `high`), `prisma.property.count`, and `prisma.leadActivity.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { lead: ... } })`. Counts come from the database, never hardcoded.

- [ ] **Step 3: Build the overview page**

Cards for total leads, new leads, qualified leads, high priority, and properties. Below, “Recent activity” with the eight latest entries, each linking to its lead. Empty state when there is no activity.

- [ ] **Step 4: Add the read-only endpoints**

Both call the service and return `ok(...)`, using `fromError`.

- [ ] **Step 5: Verify**

```bash
npm run dev
curl -s http://localhost:3000/api/properties
curl -s http://localhost:3000/api/dashboard/summary
```

Expected: seeded properties and counts matching the database. Change a lead status in the UI and confirm the overview counts update after refresh.

- [ ] **Step 6: Commit**

```bash
git add src/features/properties src/features/dashboard src/app/api/properties src/app/api/dashboard src/app/\(dashboard\)/properties src/app/\(dashboard\)/page.tsx
git commit -m "feat: add property list and database-backed dashboard"
```

---

## Task 11: README, final verification, and handoff

**Files:**

- Modify: `README.md`
- Modify: `PLAN.md` (tick completed checkboxes only if you are executing the plan)
- Test: full gate + manual acceptance

- [ ] **Step 1: Write the README**

Include:

- One-paragraph description and the portfolio disclaimer.
- Stack summary.
- Prerequisites: Node 20+, npm, Docker with Compose; Docker group note.
- Setup, in order:

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

- URLs: app `http://localhost:3000`, health `http://localhost:3000/api/health`.
- Scripts table: `dev`, `build`, `lint`, `typecheck`, `test`, `test:integration`, `format`, `db:up`, `db:down`, `db:migrate`, `db:seed`, `db:reset`, `db:studio`.
- Data model summary for the four current entities.
- Status transition table (copy from `status.ts`).
- What is implemented now (Phase 0–1) and what is explicitly not (Phases 2–9, MCP, AI, workflow engine, auth, queue).
- Testing instructions, including the test database and the `down -v` caveat.
- A short architecture note: route handlers → feature services → Prisma; no second API.
- The Prisma 6 pin rationale.
- Demo data disclosure and “no real customer data.”
- Known limitations: no auth, no pagination beyond 50 per page, no inquiry form yet, no qualification yet.

- [ ] **Step 2: Run the full verification gate**

```bash
npm run lint
npm run typecheck
npm run test
npm run test:integration
npm run build
```

Expected: all pass. Record the actual output in the final report; do not claim a pass without seeing it.

- [ ] **Step 3: Run the manual acceptance checklist**

With `npm run dev` and the database up:

- [ ] `/` shows counts from the database.
- [ ] `/properties` shows 3 seeded properties with demo labels.
- [ ] `/leads` shows 4 seeded leads; search and each filter work.
- [ ] Create a lead with email only → persists after a server restart.
- [ ] Create a lead with phone only → persists.
- [ ] Create a lead with neither → 400 field error; no new row.
- [ ] Lead detail shows raw inquiry and extracted data separately for the Riverside lead.
- [ ] Add a note → appears in the timeline.
- [ ] Change status via the allowed list → activity recorded.
- [ ] `won → new` via `curl` → 422; status unchanged.
- [ ] Stop the database → `/api/health` returns 503; the app shows the error boundary, not a crash.
- [ ] Restart the database → health returns 200.
- [ ] Re-run the seed → counts unchanged.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: document setup, architecture, and milestone scope"
```

---

## Definition of Done for This Plan

- The app runs locally with one command after setup, against a seeded PostgreSQL database.
- The shell and every nav route render without 404s.
- Lead list, search, filters, pagination, create, detail, notes, and legal status changes work through validated API routes.
- Illegal status transitions and missing contact details are rejected with correct status codes and messages.
- Dashboard counts and property data come from the database, not hardcoded values.
- Seed re-runs are idempotent.
- Health check reports database state.
- `lint`, `typecheck`, unit tests, integration tests, and `build` pass.
- README accurately describes implemented vs planned work.
- No AI, workflow engine, MCP, appointments, quotations, tasks, or queue code exists yet.

---

## Execution Handoff

Plan complete and saved to `PLAN.md`.

Recommended: **subagent-driven** — the tasks have explicit interfaces, and a fresh reviewer per task is cheap insurance for the schema, transition, and validation rules. Native execution is faster but defers all review to the end.

Please review the plan and confirm:

1. Does the scope (Phase 0 + Phase 1, ending with working lead management) match what you meant by “init stack → ready to use”?
2. Which execution approach: subagent-driven or native?