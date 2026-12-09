# System Architecture — MatrimonialApp

## Overview

MatrimonialApp is organized into four independent applications backed by a shared PostgreSQL database. Each application has clear boundaries and communicates over explicit HTTP/JSON APIs.

```text
+-----------------------+       +-------------------------+
|   Next.js Web App     |       |  Expo Mobile App        |
|  (Public + Admin UI)  |       |  (Android & iOS)        |
+-----------+-----------+       +------------+------------+
            |                                |
            | HTTPS / REST JSON              | HTTPS / REST JSON
            +---------------+----------------+
                            |
                            v
              +-------------+-------------+
              |  ASP.NET Core 8 Web API   |
              |  (Matrimonial.Api)        |
              |  - Clean Architecture     |
              |  - Identity & JWT Auth    |
              +------+-------------+------+
                     |             |
         EF Core 8 / |             | Internal HTTP / REST
         Npgsql      |             | (Private network)
                     v             v
         +-----------+---+   +-----+----------------+
         |  PostgreSQL   |   |  Python FastAPI AI   |
         | matrimonial_db|   |  (matrimonial-ai)    |
         +---------------+   |  - OCR & Extraction  |
                             |  - Matchmaking AI    |
                             +----------------------+
```

## Layer Responsibilities

### 1. Backend (`backend/Matrimonial.sln`)

Follows Clean Architecture with strict dependency rules:

- **`Matrimonial.Domain`**: Core entities, enums, and base classes (`BaseEntity`). Zero dependencies on outer layers.
- **`Matrimonial.Application`**: DTOs, service interfaces, application services, and validators. Depends only on `Domain`.
- **`Matrimonial.Infrastructure`**: `ApplicationDbContext` (EF Core 8 + ASP.NET Core Identity + Npgsql), repositories, and external service clients. Depends on `Application` and `Domain`.
- **`Matrimonial.Api`**: Controllers, global exception middleware, CORS, Swagger, JWT Bearer authentication configuration, and structured logging. Depends on `Application` and `Infrastructure`.

### 2. Web Frontend (`frontend/matrimonial-web`)

- Built with Next.js App Router, TypeScript, and Tailwind CSS.
- Hosts public pages (`/`, `/profiles`, `/about`, `/contact`) and administrator views (`/admin/login`, `/admin/dashboard`).
- Communicates exclusively with `Matrimonial.Api` over configured `WEB_API_URL` (never directly with PostgreSQL or `matrimonial-ai`).

### 3. Mobile Application (`mobile/matrimonial-mobile`)

- Built with React Native, Expo, Expo Router, and TypeScript for Android and iOS.
- Communicates exclusively with `Matrimonial.Api` over HTTPS REST endpoints.

### 4. AI Service (`ai-service/matrimonial-ai`)

- Built with Python and FastAPI.
- Internal service called by `Matrimonial.Api` (not exposed directly to public web/mobile clients) for future OCR, document parsing (PDF/DOCX/image), and AI matchmaking workflows.

## Security Boundaries

- **Credentials & Secrets:** Loaded via environment variables (`.env` locally, secret manager in production). No secrets are committed in `appsettings.json` or source files.
- **CORS:** Configured explicitly from `CORS_ALLOWED_ORIGINS` (no wildcard origins with credentials).
- **Private Storage:** Uploaded biodata documents and photos will be stored outside publicly served static directories and served only via authorized endpoints.
- **Role Isolation:** Public routes never return administrative metadata or unapproved profiles.
