# MatrimonialApp

A production-oriented Indian Matrimonial Management and Matchmaking Platform built with a multi-platform architecture.

> **Stage 1 Notice:** This repository currently implements the **Stage 1 Foundation** (architecture, project scaffolding, health checks, UI placeholders, configuration, and documentation). Business modules, admin authentication, OCR/AI extraction, and database business tables are scheduled for Stage 2+.

---

## Project Overview

- **Application Type:** Public matrimonial profile discovery platform
- **Access Model (Initial Release):**
  - Open public profile discovery (no public registration or login)
  - Single administrator account (no employee accounts)
  - 100% free application (no payment or subscription modules)
- **Platforms:**
  - Public Web Application (`frontend/matrimonial-web`)
  - Android & iOS Mobile Application (`mobile/matrimonial-mobile`)
  - Administrator Dashboard (hosted within the web app)
  - Backend REST API (`backend/`)
  - AI & OCR Service (`ai-service/matrimonial-ai`)

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Backend API** | C#, ASP.NET Core 8 Web API, Entity Framework Core 8, ASP.NET Core Identity, Swagger / OpenAPI |
| **Database** | PostgreSQL with `Npgsql.EntityFrameworkCore.PostgreSQL` |
| **Web Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS |
| **Mobile App** | React Native, Expo, Expo Router, TypeScript |
| **AI Service** | Python, FastAPI, Uvicorn, Pydantic, PyMuPDF, python-docx, Pillow, OpenCV, pytesseract |

> **Production Planning Warning (.NET 8 Support Lifecycle):**
> This project targets **.NET 8 (LTS)** per Stage 1 architectural requirements. .NET 8 reached its scheduled LTS end-of-support date on **November 10, 2026**. Before production deployment, plan a controlled upgrade to a supported .NET LTS release (such as .NET 10 LTS) and verify all NuGet package compatibility. Do not silently change target frameworks without architectural sign-off.

---

## Project Structure

```text
MatrimonialApp/
├── backend/
│   ├── Matrimonial.sln
│   ├── Matrimonial.Api/
│   ├── Matrimonial.Application/
│   ├── Matrimonial.Domain/
│   └── Matrimonial.Infrastructure/
├── frontend/
│   └── matrimonial-web/
├── mobile/
│   └── matrimonial-mobile/
├── ai-service/
│   └── matrimonial-ai/
│       ├── app/
│       ├── tests/
│       ├── requirements.txt
│       └── main.py
├── documentation/
│   ├── architecture/
│   ├── database/
│   ├── api/
│   └── setup/
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **OS:** Windows 10 / 11 with PowerShell
- **.NET SDK:** 8.0.x (`dotnet --list-sdks`)
- **PostgreSQL:** 16+ / 18+ running locally (`postgresql-x64-*` service)
- **Node.js & npm:** Node 20+ / 24+
- **Python:** Python 3.12 (recommended for prebuilt AI/OCR wheels)
- **Tesseract OCR (Windows):** Required for future OCR stages — see [Windows Tesseract Setup](documentation/setup/windows-tesseract-setup.md)

---

## Environment Setup

Copy `.env.example` to `.env` in `MatrimonialApp/` and populate your local credentials:

```powershell
Copy-Item .env.example .env
```

Never commit `.env`, database passwords, or JWT secrets to source control.

---

## Setup & Development Commands

### 1. Backend (`backend/`)

```powershell
cd backend
dotnet restore
dotnet build Matrimonial.sln
dotnet run --project Matrimonial.Api --launch-profile https
```

- Health Endpoint: `GET https://localhost:7155/api/v1/health` (or `http://localhost:5015/api/v1/health`)
- Swagger UI: `https://localhost:7155/swagger`

### 2. Database (`PostgreSQL`)

See [Database Setup Guide](documentation/database/database-setup.md) for creating `matrimonial_db`, configuring environment variables, and running EF Core migrations.

### 3. Web Frontend (`frontend/matrimonial-web/`)

```powershell
cd frontend\matrimonial-web
npm install
npm run dev
```

- Web URL: `http://localhost:3000`
- Type check: `npx tsc --noEmit`
- Lint: `npm run lint`

### 4. Mobile App (`mobile/matrimonial-mobile/`)

```powershell
cd mobile\matrimonial-mobile
npm install
npx expo start
```

- Type check: `npx tsc --noEmit`
- Press `a` for Android emulator, `i` for iOS simulator (macOS), or scan QR with Expo Go.

### 5. AI Service (`ai-service/matrimonial-ai/`)

```powershell
cd ai-service\matrimonial-ai
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- Health Endpoint: `GET http://localhost:8000/health`
- Tests: `.\venv\Scripts\python.exe -m pytest`

---

## Documentation

- [System Architecture](documentation/architecture/system-architecture.md)
- [Database Setup](documentation/database/database-setup.md)
- [API Overview](documentation/api/api-overview.md)
- [Windows Tesseract OCR Setup](documentation/setup/windows-tesseract-setup.md)

---

## Troubleshooting

- **HTTPS dev certificate warning on Windows:** Run `dotnet dev-certs https --trust` once for local HTTPS development.
- **`psql` command not recognized:** Add `C:\Program Files\PostgreSQL\18\bin` to your user `PATH` or invoke `& "C:\Program Files\PostgreSQL\18\bin\psql.exe"`.
- **PowerShell script execution blocked for Python venv:** Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or invoke `.\venv\Scripts\python.exe` directly without activating.
- **TesseractNotFoundError (future OCR stages):** Install Tesseract OCR for Windows and configure `TESSERACT_CMD` in `.env`.
