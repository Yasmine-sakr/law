# Implementation Plan — Phased Roadmap (Prototype)

Each phase is self-contained, testable, and requires **developer approval** before moving to the next phase.

---

## Phase 1: Project Scaffolding, Environment & Core Backend Setup
**Objectives**: Initialize `backend/` and `frontend/` TypeScript projects, environment configuration, MongoDB connection, and health check.
- **Backend**: Express + TypeScript + `zod` env validation + Mongoose connection + `helmet`, `cors`, `cookie-parser`, centralized error handler, `/api/v1/health`.
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS + bilingual `[locale]` (`ar` RTL / `en` LTR) layout shell + `LanguageSwitcher`.
- **Verification**: Both apps build and start cleanly; `/api/v1/health` returns 200; `/ar` renders RTL and `/en` renders LTR.

---

## Phase 2: Database Models, Seed Script & Authentication / RBAC
**Objectives**: Implement core Mongoose models and secure authentication + role/status enforcement.
- **Models**: `User`, `Service`, `Lawyer`, `Course`, `Lesson`, `Enrollment`, `ConsultationBooking`.
- **Auth Module**: `POST /auth/register` (student pending), `POST /auth/login` (checks `approvalStatus === 'approved'` & `isActive === true`), `POST /auth/logout`, `GET /auth/me`.
- **Middlewares**: `requireAuth`, `requireRole`, `requireActiveStudent`.
- **Admin Seed Script**: CLI script (`npm run seed:admin`) reading credentials from `.env` to create an initial admin account.
- **Verification**: Register student -> login blocked while pending -> admin seed login succeeds -> `/auth/me` returns role.

---

## Phase 3: Storage Service & Admin Content Management (Services, Lawyers, Courses, Lessons)
**Objectives**: Build `LocalStorageService`, upload validation, and admin CRUD APIs for public & course content.
- **Storage**: `StorageService` interface + `LocalStorageService` + `multer` validation (MIME, extension, size).
- **Admin APIs**: Services CRUD, Lawyers CRUD, Courses CRUD (free/paid, `EGP` default, publish/unpublish, `409 Conflict` delete guard if enrollments exist), Lessons CRUD + sample video & educational file upload/preview/delete.
- **Public Media Route**: `/api/v1/media/public/:filename` for service/lawyer/course images with strict UUID filename validation (lesson files are never exposed via `express.static`).
- **Verification**: Admin can create/edit/delete services, lawyers, courses, and upload sample video/PDF to a lesson.

---

## Phase 4: Admin Student Management, Manual Enrollment & Consultations APIs
**Objectives**: Complete remaining admin workflows and public consultation submission.
- **Admin Dashboard**: `GET /admin/dashboard/summary` (counts).
- **Students & Enrollments**: List/search students, approve/reject, activate/deactivate, manually enroll in courses, revoke enrollment.
- **Consultations**: Public `POST /public/consultations` + Admin list/detail/status update.
- **Verification**: Admin approves student -> student can now log in; admin enrolls student in course; visitor submits consultation -> admin updates status.

---

## Phase 5: Public Website APIs & Student Portal APIs
**Objectives**: Expose public read-only endpoints and enrollment-protected student endpoints.
- **Public APIs**: `/public/home`, `/public/services`, `/public/lawyers`, `/public/courses`, `/public/courses/:slug`.
- **Student APIs**: `/student/profile`, `/student/courses`, `/student/courses/:courseId`, protected video streaming (`Range` support) and file download endpoints — all enforcing `course.isPublished === true`, `lesson.isPublished === true`, and `active` enrollment.
- **Verification**: Unenrolled student gets `403 Forbidden` on lesson video/files; enrolled student streams video and downloads file.

---

## Phase 6: Frontend — Public Website (Bilingual AR/EN, RTL/LTR)
**Objectives**: Build the responsive public-facing law firm website.
- **Pages**: Home (Hero, Intro, Featured Services, Featured Lawyers, Featured Courses, Contact/WhatsApp, Footer), About, Legal Services, Lawyers, Courses Catalog, Course Details (with curriculum preview & Free/Paid badge), Contact, Consultation Booking form.
- **Verification**: All pages responsive on desktop/tablet/mobile; AR/EN switcher updates text and RTL/LTR layout cleanly; consultation form persists to MongoDB.

---

## Phase 7: Frontend — Auth, Student Dashboard & Admin Dashboard
**Objectives**: Build the authenticated portals and connect them to the backend.
- **Auth Pages**: Student Registration (with pending approval notice) & Login.
- **Student Dashboard**: Profile & status card, enrolled courses list, course viewer with sample video player & downloadable files.
- **Admin Dashboard**: Overview counts, Services manager, Lawyers manager, Courses & Lessons manager (with file uploads), Students manager (approve/reject/activate/enroll), Consultations manager.
- **Verification**: End-to-end walkthrough of every acceptance criterion in Section 10 of the PRD.

---

## Phase 8: Testing, Polish & Client Demo Readiness
**Objectives**: Verify security, edge cases, UI states, and documentation.
- **Checks**: Automated backend API tests (auth, RBAC, enrollment gate, consultation validation), TypeScript type-checks, production build checks (`next build`, `tsc`), loading/empty/error states review.
- **Demo Data**: Optional seed script for sample Arabic/English services, lawyers, and a sample course so the client demo looks complete.
