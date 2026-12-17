# Database Design — MongoDB & Mongoose (Prototype)

## 1. Design Principles
- **MongoDB + Mongoose** with strict TypeScript interfaces and schema validation.
- **Bilingual Content**: User-facing content fields managed by the admin use `{ ar?: string, en?: string }` subdocuments. At least one language (`ar` or `en`) is required; the other may be temporarily empty, with UI/API fallback to the available language.
- **Referential Integrity & Indexes**: Use `ObjectId` references (`ref`), compound unique indexes where duplicates must be prevented, and query indexes for common filters.
- **No Binary Blobs in MongoDB**: Store only file metadata (`storageKey` as a flat UUID filename, `originalName`, `mimeType`, `size`) in MongoDB; actual files live in local storage (`uploads/public/` or `uploads/lessons/` based on entity context, replaceable with cloud storage later).
- **Extensible for Post-Prototype**: Schema structure leaves clean room for future `Exam`, `ExamAttempt`, `LessonProgress`, `Payment`, and `Notification` collections without breaking existing documents.

---

## 2. Entity-Relationship Overview

```text
+-------------+       1:N       +----------------+       N:1       +-------------+
|    User     |---------------->|   Enrollment   |<----------------|   Course    |
| (student /  |                 | (studentId,    |                 | (free/paid, |
|  admin)     |                 |  courseId)     |                 |  published) |
+-------------+                 +----------------+                 +------+------+
                                                                          |
                                                                         1:N
                                                                          v
+-------------+                 +----------------+                 +-------------+
|   Service   |                 |     Lawyer     |                 |   Lesson    |
| (public)    |                 | (public, opt.  |                 | (video +    |
+-------------+                 |  instructor)   |                 |  files)     |
                                +----------------+                 +-------------+

+-----------------------+
| ConsultationBooking   |
| (public submission,   |
|  admin status mgmt)   |
+-----------------------+
```

---

## 3. Collections & Schemas

### 3.1 `users` (`User`)
Stores both **Students** and **Administrators**.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `fullName` | `String` | Required, trimmed, 2–100 chars |
| `username` | `String` | Required, unique, lowercase, trimmed, 3–30 chars |
| `email` | `String` | Required, unique, lowercase, trimmed, valid email |
| `passwordHash` | `String` | Required, `select: false` by default |
| `role` | `String` | Enum: `'student' \| 'admin'`, default `'student'` |
| `approvalStatus` | `String` | Enum: `'pending' \| 'approved' \| 'rejected'`, default `'pending'` (admins created as `'approved'`) |
| `isActive` | `Boolean` | Default `true` (admin can activate/deactivate) |
| `approvedBy` | `ObjectId` | Ref `'User'`, optional |
| `approvedAt` | `Date` | Optional |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` |

**Indexes**:
- `{ email: 1 }` (unique)
- `{ username: 1 }` (unique)
- `{ role: 1, approvalStatus: 1, isActive: 1 }`

---

### 3.2 `services` (`Service`)
Legal services displayed on the public website and managed by the admin.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `title` | `{ ar: String, en: String }` | Required |
| `description` | `{ ar: String, en: String }` | Required |
| `image` | `{ storageKey, originalName, mimeType, size }` | Optional |
| `isFeatured` | `Boolean` | Default `false` (for homepage) |
| `displayOrder` | `Number` | Default `0` |
| `isPublished` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ isPublished: 1, displayOrder: 1 }`

---

### 3.3 `lawyers` (`Lawyer`)
Lawyer profiles displayed on the public website and optionally linked as course instructors.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `name` | `{ ar: String, en: String }` | Required |
| `professionalTitle` | `{ ar: String, en: String }` | Required |
| `bio` | `{ ar: String, en: String }` | Required |
| `specialization` | `{ ar: String, en: String }` | Required |
| `experienceYears` | `Number` | Min `0`, optional |
| `qualifications` | `{ ar: [String], en: [String] }` | Default `{ ar: [], en: [] }` |
| `profileImage` | `{ storageKey, originalName, mimeType, size }` | Optional |
| `isFeatured` | `Boolean` | Default `false` |
| `displayOrder` | `Number` | Default `0` |
| `isPublished` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ isPublished: 1, displayOrder: 1 }`

---

### 3.4 `courses` (`Course`)
Legal courses listed in the catalog.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `title` | `{ ar: String, en: String }` | Required |
| `slug` | `String` | Unique, lowercase, URL-friendly |
| `description` | `{ ar: String, en: String }` | Required |
| `thumbnail` | `{ storageKey, originalName, mimeType, size }` | Optional |
| `instructorId` | `ObjectId` | Ref `'Lawyer'`, optional (or fallback `instructorName: { ar, en }`) |
| `instructorName` | `{ ar: String, en: String }` | Optional display name if instructor is external |
| `duration` | `{ ar: String, en: String }` | e.g., `"6 hours"` / `"6 ساعات"` |
| `pricingType` | `String` | Enum: `'free' \| 'paid'`, required |
| `price` | `Number` | Min `0`, optional (required/shown when `pricingType === 'paid'` and provided) |
| `currency` | `String` | Default `'EGP'` |
| `isPublished` | `Boolean` | Default `false` |
| `isFeatured` | `Boolean` | Default `false` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ slug: 1 }` (unique)
- `{ isPublished: 1, pricingType: 1 }`

---

### 3.5 `lessons` (`Lesson`)
Sample lessons belonging to a course, with optional sample video and educational files.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `courseId` | `ObjectId` | Ref `'Course'`, required |
| `title` | `{ ar: String, en: String }` | Required |
| `description` | `{ ar: String, en: String }` | Optional |
| `order` | `Number` | Required, min `1` |
| `sampleVideo` | `{ storageKey, originalName, mimeType, size }` | Optional |
| `attachments` | `Array<{ _id, title: { ar, en }, storageKey, originalName, mimeType, size }>` | Default `[]` |
| `isPublished` | `Boolean` | Default `true` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ courseId: 1, order: 1 }`

---

### 3.6 `enrollments` (`Enrollment`)
Manual course enrollments linking approved students to courses.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `studentId` | `ObjectId` | Ref `'User'`, required |
| `courseId` | `ObjectId` | Ref `'Course'`, required |
| `status` | `String` | Enum: `'active' \| 'revoked'`, default `'active'` |
| `enrolledBy` | `ObjectId` | Ref `'User'` (admin), required |
| `notes` | `String` | Optional admin note (e.g., offline payment reference) |
| `enrolledAt` | `Date` | Default `Date.now` |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ studentId: 1, courseId: 1 }` (unique — prevents duplicate enrollments for the same student and course)
- `{ courseId: 1, status: 1 }`

---

### 3.7 `consultationbookings` (`ConsultationBooking`)
Public consultation requests submitted by visitors and managed by the admin.

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated |
| `fullName` | `String` | Required, trimmed |
| `phone` | `String` | Required, trimmed |
| `email` | `String` | Required, lowercase, trimmed |
| `consultationType` | `String` | Required (e.g., Corporate, Civil, Criminal, Family, Other) |
| `preferredDate` | `String` | Required (ISO date string `YYYY-MM-DD`) |
| `preferredTime` | `String` | Required (e.g., `"14:00"`) |
| `description` | `String` | Required, max 2000 chars |
| `status` | `String` | Enum: `'pending' \| 'reviewed' \| 'contacted' \| 'closed'`, default `'pending'` |
| `adminNotes` | `String` | Optional internal note |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

**Indexes**:
- `{ status: 1, createdAt: -1 }`

---

## 4. Extensibility Notes (Post-Prototype)
- **Exams & Grading**: Add `exams`, `questions`, and `examAttempts` referencing `Course` and `User`.
- **Progress Tracking**: Add `lessonProgress` referencing `Enrollment` and `Lesson`.
- **Payments**: Add `payments` referencing `User`, `Course`, and `Enrollment` without altering `Enrollment` core keys.
