# nestjs-saas-platform

Production-grade, multi-tenant SaaS backend platform built with NestJS and TypeScript.

## Architecture Overview

```text
┌──────────────┐     ┌────────────────────────────────────────┐
│  API Client  │────▶│ NestJS API Gateway (Controllers)       │
└──────────────┘     └────────────────────────────────────────┘
                               │
                               ▼
                 ┌──────────────────────────────────┐
                 │ Domain Services + Repositories   │
                 │ Auth | Tenants | Billing | RBAC  │
                 │ Users | Notifications | Audit    │
                 └──────────────────────────────────┘
                    │              │               │
                    ▼              ▼               ▼
            PostgreSQL        Redis/BullMQ      MongoDB
            (tenant data)     (cache, queue)    (audit logs)
                    │
                    ▼
                 Stripe
          (subscriptions/webhooks)
```

## Tech Stack

| Layer          | Technology                        |
| -------------- | --------------------------------- |
| Runtime        | Node.js 20+                       |
| Framework      | NestJS                            |
| Language       | TypeScript (strict)               |
| Database       | PostgreSQL 15 + TypeORM           |
| Cache/Queue    | Redis 7 + BullMQ                  |
| Document Store | MongoDB + Mongoose                |
| Auth           | JWT access/refresh, bcrypt        |
| Billing        | Stripe                            |
| Email          | Nodemailer                        |
| Validation     | class-validator/class-transformer |
| API Docs       | Swagger/OpenAPI                   |
| Tests          | Jest + Supertest                  |
| CI/CD          | GitHub Actions                    |
| Containers     | Docker + Compose                  |

## Key Features

- Schema-per-tenant architecture and tenant-aware request context via AsyncLocalStorage
- JWT auth with refresh token rotation and token revocation patterns
- Stripe checkout, billing portal, subscription APIs, and webhook verification
- Redis-backed sliding-window rate limiting and structured request logging
- Consistent API envelope and global exception handling
- Asynchronous audit logging in MongoDB
- In-app and email notifications with BullMQ retries
- Health/readiness/liveness endpoints for container orchestration

## Prerequisites

- Node.js 20+
- npm 10+
- Docker + Docker Compose

## Local Setup

```bash
cp .env.example .env
npm ci
docker compose up -d postgres redis mongodb
npm run build
npm run start:dev
```

## Environment Variables

See `.env.example` for complete reference.

## Running Tests

```bash
npm run test:unit
npm run test:integration
npm run test:cov
```

## API Documentation

Swagger UI is available at `http://localhost:3000/api/docs`.

## Docker Compose

```bash
docker compose up -d
```

## Database Migrations

```bash
npm run typeorm:migration:generate
npm run typeorm:migration:run
```

## Project Structure

- `src/common`: decorators, guards, middleware, filters, interceptors, pipes
- `src/config`: environment configuration loaders
- `src/modules`: bounded contexts by domain
- `src/database`: datasource and migration/seeding scripts
- `test`: unit and integration tests

## Design Decisions

- **Schema-per-tenant** for stronger tenant isolation boundaries
- **Repository pattern** for domain persistence abstraction and testability
- **AsyncLocalStorage context** to propagate tenant and request metadata
- **Redis sliding window** for fairer rate limiting under bursty traffic
- **MongoDB audit logs** to separate write-heavy immutable event storage
