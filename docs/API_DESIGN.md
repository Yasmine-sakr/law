# API Design — REST Endpoints (Prototype)

## 1. Conventions
- **Base URL**: `/api/v1`
- **Content-Type**: `application/json` (except file uploads: `multipart/form-data`).
- **Authentication**: HttpOnly cookie (`access_token`) containing a signed JWT.
- **Validation**: All payloads validated with `zod` before hitting controllers.
- **Standard Responses**:
  - Success: `{ "success": true, "message": "...", "data": ... }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

---

## 2. API Modules & Endpoints

### 2.1 Auth (`/api/v1/auth`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a new student (`fullName`, `username`, `email`, `password`, `confirmPassword`). Sets `role: 'student'`, `approvalStatus: 'pending'`, `isActive: true`. |
| `POST` | `/auth/login` | Public | Authenticate user. Rejects students whose `approvalStatus !== 'approved'` or `isActive === false`. Sets HttpOnly cookie. |
| `POST` | `/auth/logout` | Authenticated | Clears auth cookie. |
| `GET` | `/auth/me` | Authenticated | Returns current user's profile, role, approvalStatus, and isActive. |

### 2.2 Public Website Content (`/api/v1/public`)
Read-only endpoints returning **only published** records.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/public/home` | Public | Aggregated featured services, featured lawyers, and featured courses for the homepage. |
| `GET` | `/public/services` | Public | List all published legal services. |
| `GET` | `/public/lawyers` | Public | List all published lawyer profiles. |
| `GET` | `/public/courses` | Public | List published courses (supports `?pricingType=free\|paid` and `?search=`). |
| `GET` | `/public/courses/:slug` | Public | Course details + basic curriculum preview (lesson titles and order only; **no** protected video/file URLs). |
| `POST` | `/public/consultations` | Public | Submit a consultation booking request (`status` forced to `'pending'`). |

### 2.3 Student Portal (`/api/v1/student`)
Requires `role === 'student'`, `approvalStatus === 'approved'`, and `isActive === true`. All course and lesson endpoints also enforce `course.isPublished === true` and `lesson.isPublished === true`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/student/profile` | Student | View own profile and account status. |
| `GET` | `/student/courses` | Student | List **published** courses where the student has an `active` enrollment. |
| `GET` | `/student/courses/:courseId` | Student (Enrolled) | View enrolled, published course details and its published sample lessons. Verifies active enrollment. |
| `GET` | `/student/lessons/:lessonId/video` | Student (Enrolled) | Stream sample video for a published lesson in a published course if student is actively enrolled (supports HTTP `Range` headers). |
| `GET` | `/student/lessons/:lessonId/files/:fileId` | Student (Enrolled) | Download/view an educational file attachment for a published lesson in a published course if student is actively enrolled. |

### 2.4 Admin — Overview (`/api/v1/admin/dashboard`)
Requires `role === 'admin'` and `isActive === true`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/dashboard/summary` | Admin | Counts of total students, pending registrations, courses, services, lawyers, and pending consultation requests. |

### 2.5 Admin — Services (`/api/v1/admin/services`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/services` | Admin | List all services (published & unpublished). |
| `POST` | `/admin/services` | Admin | Create a service (supports optional image upload). |
| `PATCH` | `/admin/services/:id` | Admin | Update service details / image / publish status. |
| `DELETE` | `/admin/services/:id` | Admin | Delete service and clean up stored image. |

### 2.6 Admin — Lawyers (`/api/v1/admin/lawyers`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/lawyers` | Admin | List all lawyer profiles. |
| `POST` | `/admin/lawyers` | Admin | Create a lawyer profile (supports optional profile image upload). |
| `PATCH` | `/admin/lawyers/:id` | Admin | Update lawyer profile. |
| `DELETE` | `/admin/lawyers/:id` | Admin | Delete lawyer profile and clean up stored image. |

### 2.7 Admin — Courses & Lessons (`/api/v1/admin/courses`, `/api/v1/admin/lessons`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/courses` | Admin | List all courses. |
| `POST` | `/admin/courses` | Admin | Create a course (supports optional thumbnail upload). |
| `PATCH` | `/admin/courses/:id` | Admin | Update course details, pricing, or `isPublished`. |
| `DELETE` | `/admin/courses/:id` | Admin | Prevent deletion (`409 Conflict`) if any `Enrollment` record exists; otherwise delete course, its lessons, and their stored media files. |
| `GET` | `/admin/courses/:courseId/lessons` | Admin | List all lessons for a course ordered by `order`. |
| `POST` | `/admin/courses/:courseId/lessons` | Admin | Create a lesson in a course. |
| `PATCH` | `/admin/lessons/:id` | Admin | Update lesson metadata/order. |
| `DELETE` | `/admin/lessons/:id` | Admin | Delete lesson and its uploaded media files. |
| `POST` | `/admin/lessons/:id/video` | Admin | Upload/replace sample video (`multipart/form-data`). |
| `GET` | `/admin/lessons/:id/video` | Admin | Preview/stream lesson sample video (requires `admin` auth, supports `Range` headers). |
| `POST` | `/admin/lessons/:id/files` | Admin | Upload educational file attachment (`multipart/form-data`). |
| `GET` | `/admin/lessons/:id/files/:fileId` | Admin | Preview/download lesson educational file (requires `admin` auth). |
| `DELETE` | `/admin/lessons/:id/files/:fileId` | Admin | Remove a specific file attachment. |

### 2.8 Admin — Students & Enrollments (`/api/v1/admin/students`, `/api/v1/admin/enrollments`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/students` | Admin | List/search students (filter by `approvalStatus`, `isActive`, `search`). |
| `PATCH` | `/admin/students/:id/approval` | Admin | Approve or reject student (`{ approvalStatus: 'approved' \| 'rejected' }`). |
| `PATCH` | `/admin/students/:id/activation` | Admin | Activate or deactivate student (`{ isActive: boolean }`). |
| `GET` | `/admin/students/:id/enrollments` | Admin | View courses a student is enrolled in. |
| `POST` | `/admin/enrollments` | Admin | Manually enroll a student in a course (`{ studentId, courseId, notes? }`). |
| `PATCH` | `/admin/enrollments/:id` | Admin | Update enrollment status (`'active' \| 'revoked'`). |

### 2.9 Admin — Consultations (`/api/v1/admin/consultations`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/consultations` | Admin | List consultation requests (filter by `status`). |
| `GET` | `/admin/consultations/:id` | Admin | View full consultation request details. |
| `PATCH` | `/admin/consultations/:id` | Admin | Update `status` (`pending \| reviewed \| contacted \| closed`) and `adminNotes`. |

### 2.10 Public Media (`/api/v1/media`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/media/public/:filename` | Public | Serves **only** public assets from `uploads/public/` (service images, lawyer photos, course thumbnails) using strict UUID filename validation. Never serves lesson videos or lesson files. |
