# System Architecture — Law Firm Website & Legal Courses Platform (Prototype)

## 1. Architectural Goals & Principles
This document defines the technical architecture for the **initial functional prototype** of the Law Firm Website & Legal Courses Platform.

Key guiding principles:
- **Prototype Scope First**: Implement only what is required for client demonstration (public site, bilingual RTL/LTR, student registration + admin approval, manual course enrollment, sample video/file delivery, consultation booking, and admin CRUD).
- **Clean Separation of Concerns**: Decouple the Next.js frontend, Express.js REST API, MongoDB persistence layer, and file storage behind clear module boundaries.
- **Extensibility Without Over-Engineering**: Use a modular monolith on the backend and feature-organized folders on the frontend so future features (exams, progress tracking, payments, cloud storage) can be added without rewriting the core.
- **Security by Default**: All authentication, role checks, account-status checks, and course-enrollment checks are enforced on the backend.

---

## 2. High-Level System Overview

```text
+-----------------------------------+
|         Client Browser            |
|  Next.js (React + TypeScript)     |
|  Tailwind CSS (RTL/LTR)           |
|  - Public Pages (/ar, /en)        |
|  - Student Portal (/student)      |
|  - Admin Dashboard (/admin)       |
+-----------------+-----------------+
                  |
                  | HTTPS / HTTP (REST JSON + Multipart Uploads)
                  | Auth via HttpOnly Cookie (JWT)
                  v
+-----------------------------------+
|     Backend API (Node.js)         |
|     Express.js + TypeScript       |
|  - Auth & RBAC Middleware         |
|  - Validation (Zod)               |
|  - Controllers -> Services        |
|  - StorageService Abstraction     |
+--------+-----------------+--------+
         |                 |
         v                 v
+----------------+  +---------------------+
|    MongoDB     |  |  Local File Storage |
|   (Mongoose)   |  |  ./uploads/         |
|                |  |  (videos, docs,     |
|                |  |   images)           |
+----------------+  +---------------------+
```

---

## 3. Repository Structure (Monorepo-Style Workspace)

A simple two-app workspace inside the repository root keeps frontend and backend independent while sharing clear conventions:

```text
final/
├── docs/                       # Project documentation (PRD + technical docs)
├── backend/                    # Express.js + TypeScript REST API
│   ├── src/
│   │   ├── config/             # Env validation, DB connection, CORS
│   │   ├── constants/          # Roles, statuses, allowed file types/sizes
│   │   ├── middlewares/        # auth, rbac, errorHandler, upload, validate
│   │   ├── models/             # Mongoose schemas & models
│   │   ├── modules/            # Feature modules (auth, users, services, lawyers, courses, lessons, enrollments, consultations, dashboard)
│   │   │   └── <module>/
│   │   │       ├── *.routes.ts
│   │   │       ├── *.controller.ts
│   │   │       ├── *.service.ts
│   │   │       └── *.validation.ts
│   │   ├── services/
│   │   │   └── storage/        # StorageService interface + LocalStorageService
│   │   ├── utils/              # AppError, asyncHandler, jwt, password helpers
│   │   ├── app.ts              # Express app setup
│   │   └── server.ts           # Entry point
│   ├── uploads/                # Local dev storage (gitignored)
│   ├── package.json
│   └── tsconfig.json
└── frontend/                   # Next.js (App Router) + TypeScript + Tailwind CSS
    ├── src/
    │   ├── app/
    │   │   ├── [locale]/       # 'ar' (RTL) and 'en' (LTR)
    │   │   │   ├── (public)/   # Home, About, Services, Lawyers, Courses, Contact, Consultation
    │   │   │   ├── (auth)/     # Login, Student Register
    │   │   │   ├── student/    # Protected Student Dashboard & Course Viewer
    │   │   │   └── admin/      # Protected Admin Dashboard
    │   │   └── layout.tsx
    │   ├── components/
    │   │   ├── ui/             # Reusable buttons, inputs, cards, modals, badges, alerts
    │   │   ├── layout/         # Navbar, Footer, LanguageSwitcher, Sidebar
    │   │   └── features/       # Domain-specific components
    │   ├── i18n/               # Translation dictionaries (ar.json, en.json) & helpers
    │   ├── lib/                # API client (fetch wrapper), auth helpers, formatters
    │   ├── types/              # Shared TypeScript interfaces matching API responses
    │   └── middleware.ts       # Locale detection/routing
    ├── package.json
    └── tsconfig.json
```

**Why separate `frontend/` and `backend/` instead of Next.js API routes?**
- Matches the approved stack (Next.js frontend + Express.js backend).
- Allows independent scaling, cleaner separation of business logic, and straightforward deployment of the Express API + MongoDB + file streaming.

---

## 4. Frontend Architecture (Next.js + Tailwind CSS)

### 4.1 Routing & Bilingual Support (RTL / LTR)
- **Locale-prefixed routing**: `/[locale]/...` where `locale` is `ar` or `en` (e.g., `/ar/courses`, `/en/courses`).
- **Directionality**: Root layout sets `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>` dynamically.
- **Tailwind CSS RTL/LTR**: Use Tailwind logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) rather than physical `ml-*`/`mr-*` so layouts mirror automatically between Arabic and English.
- **Bilingual Content Strategy**:
  - Static UI labels live in lightweight JSON dictionaries (`src/i18n/ar.json`, `src/i18n/en.json`).
  - Dynamic database entities (Services, Lawyers, Courses, Lessons) store bilingual fields (`title: { ar?, en? }`, `description: { ar?, en? }`, etc.). At least one language is required so content creation is never blocked by a missing translation; the frontend falls back to the available language when the active locale is empty.

### 4.2 Rendering & Data Fetching Strategy
- **Public pages** (Home, About, Services, Lawyers, Courses Catalog, Course Details): Can fetch public REST endpoints cleanly with loading/error/empty states.
- **Protected areas** (`/student/*`, `/admin/*`): Client-side authenticated fetches (with credentials/cookies) + route guards that verify `/api/v1/auth/me` on load and redirect unauthorized users to login.
- **API Client (`src/lib/api.ts`)**: Centralized `fetch` wrapper with `credentials: 'include'`, typed responses, and uniform error normalization.

---

## 5. Backend Architecture (Node.js + Express.js + TypeScript)

### 5.1 Layered Module Pattern
Each domain module follows a 4-part structure:
1. **Routes (`*.routes.ts`)**: Maps HTTP paths, applies auth/RBAC/upload middlewares.
2. **Validation (`*.validation.ts`)**: Validates `req.body`, `req.params`, and `req.query` using `zod`.
3. **Controller (`*.controller.ts`)**: Extracts validated input, calls service, formats standard JSON response.
4. **Service (`*.service.ts`)**: Contains business logic, Mongoose queries, and authorization checks (e.g., enrollment verification).

### 5.2 Standard API Response Envelope
Every endpoint returns a predictable JSON shape:
- **Success**: `{ "success": true, "message": "...", "data": { ... }, "meta": { ... } }`
- **Error**: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`

### 5.3 File Storage Abstraction
A `StorageService` interface decouples business logic from local disk storage:
```ts
export interface StoredFile {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface StorageService {
  save(file: Express.Multer.File, folder: string): Promise<StoredFile>;
  delete(storageKey: string): Promise<void>;
  getStream(storageKey: string): NodeJS.ReadableStream;
}
```
- **Prototype**: `LocalStorageService` saves files under `backend/uploads/<folder>/` with UUID filenames and streams them through protected Express endpoints.
- **Future Production**: Swap in `S3StorageService` or `GCSStorageService` implementing the same interface without changing controllers or database schemas.

---

## 6. Approved Technical Decisions

1. **HttpOnly Cookie JWT (No `localStorage`)**: Store the signed JWT in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production) to protect tokens from XSS. CSRF is mitigated via `SameSite=Lax` + strict `CORS` `Origin` allowlist (or Next.js same-origin rewrites if deployed cross-site).
2. **Bilingual DB Fields (`{ ar?, en? }` with Fallback)**: Require at least one language on Services, Lawyers, Courses, and Lessons; allow the second language to be temporarily empty and fall back to the available language.
3. **Validation Library (`zod`)**: Lightweight, TypeScript-first schema validation for both request payloads and environment variables.
4. **Protected Media Streaming & Admin Preview**: Lesson videos and educational files are **never** exposed via `express.static`. Students stream/download only through enrollment- and publish-checked `/api/v1/student/lessons/:lessonId/...` routes, while admins preview via `/api/v1/admin/lessons/:lessonId/...` routes. Public images are served via `/api/v1/media/public/:filename` with strict UUID filename validation.
