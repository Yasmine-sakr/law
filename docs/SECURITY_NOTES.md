# Security & Privacy Notes (Prototype)

## 1. Authentication & Password Security
- **Password Hashing**: Hash all passwords using `bcrypt` (cost factor 12) or `argon2id`. Never store or log plain-text passwords.
- **JWT in HttpOnly Cookies (No `localStorage`)**:
  - Sign JWTs with a strong `JWT_SECRET` from environment variables.
  - Store in an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie. **Never** store authentication tokens in `localStorage` or `sessionStorage` (mitigates XSS token theft).
  - Keep token payload minimal (`sub` = userId, `role`). Always re-verify `approvalStatus` and `isActive` against MongoDB on protected requests so deactivated/rejected students are blocked immediately.
- **CSRF Protection Approach**:
  - `SameSite=Lax` prevents browsers from sending the auth cookie on cross-site `POST`/`PATCH`/`DELETE` requests.
  - Combine with a strict `CORS` `Origin` allowlist (`FRONTEND_URL` only, `credentials: true`) and JSON-only mutation endpoints (`Content-Type: application/json`, except authenticated `multipart/form-data` uploads).
  - If frontend and backend are later deployed on different root domains requiring `SameSite=None; Secure`, route API calls through Next.js same-origin rewrites or add a double-submit CSRF token.

---

## 2. Authorization & Access Control (RBAC + Ownership)
- **Never Trust Frontend Roles**: Role (`admin` vs `student`) is read from the verified server-side user record, never from request body or headers.
- **Admin Routes**: Protected by `requireAuth` + `requireRole('admin')` + `requireActiveUser`.
- **Student Login & Portal Gate**:
  - A student can log in **only** if `approvalStatus === 'approved'` AND `isActive === true`.
  - Pending or rejected students receive clear, non-leaky error messages explaining their account is awaiting approval or unavailable.
- **Course Enrollment & Publish Enforcement**:
  - Even an approved, active student cannot access a course's lessons, sample video, or files unless `course.isPublished === true`, `lesson.isPublished === true`, AND an `Enrollment` record exists with `status === 'active'` for `(studentId, courseId)`.
- **Admin Media Preview**:
  - Admin preview endpoints (`/api/v1/admin/lessons/:id/video` and `/api/v1/admin/lessons/:id/files/:fileId`) require `requireAuth` + `requireRole('admin')` + `requireActiveUser`.

---

## 3. File Upload & Media Delivery Security
- **Strict File Validation**:
  - Validate both MIME type and file extension against an explicit allowlist:
    - Images (services, lawyers, thumbnails): `.jpg`, `.jpeg`, `.png`, `.webp` (`image/jpeg`, `image/png`, `image/webp`), max 5 MB.
    - Sample Videos: `.mp4`, `.webm` (`video/mp4`, `video/webm`), max 50 MB (prototype limit, configurable via env).
    - Educational Files: `.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx` (safe document types), max 15 MB.
  - Reject executable/script types (`.exe`, `.sh`, `.js`, `.html`, `.svg` for untrusted uploads).
- **Safe Storage Paths & Path Traversal Prevention**:
  - Generate flat UUID filenames (`<uuid>.<ext>`); never use user-supplied filenames on disk (prevents path traversal `../` and filename collisions).
  - Separate public images (`uploads/public/`) from protected lesson content (`uploads/lessons/`).
  - On `/api/v1/media/public/:filename`, validate `:filename` against a strict UUID + image-extension regex (`^[0-9a-f-]+\\.(jpg|jpeg|png|webp)$`), apply `path.basename`, and verify the resolved path stays inside `uploads/public/`.
- **Protected Streaming**:
  - **Never** expose `uploads/lessons/` via `express.static`.
  - Stream lesson videos and files only through `/api/v1/student/lessons/:lessonId/...` (enrollment + publish checked) or `/api/v1/admin/lessons/:id/...` (admin auth checked).

---

## 4. Input Validation, Rate Limiting & Data Privacy
- **Schema Validation**: Validate all incoming JSON bodies, query params, and route ObjectIds with `zod` + Mongoose `Types.ObjectId.isValid`.
- **NoSQL Injection Prevention**: Use `zod` strict schemas (stripping unknown keys) and avoid passing raw `req.body` directly into Mongoose queries.
- **Rate Limiting**: Apply `express-rate-limit` on `/auth/login`, `/auth/register`, and `/public/consultations` to prevent brute-force and spam.
- **Security Headers & CORS**: Use `helmet` for HTTP security headers and configure `cors` with an explicit `FRONTEND_URL` allowlist and `credentials: true`.
- **PII Protection**:
  - Never return `passwordHash` in any API response.
  - Consultation requests and student lists are accessible **only** to authenticated administrators.
- **Secrets Management**:
  - Store `MONGODB_URI`, `JWT_SECRET`, `ADMIN_SEED_*`, and upload limits in `.env` (never committed to git; provide `.env.example`).

---

## 5. Pre-Production Checklist (Out of Prototype Scope, Required Before Launch)
- Enforce HTTPS / TLS everywhere (`Secure` cookies).
- Migrate local file storage to cloud object storage (e.g., S3 / GCS) with signed, short-lived URLs.
- Set up automated MongoDB backups, centralized logging, and monitoring.
- Add email verification and password reset flows.
