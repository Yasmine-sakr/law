# PRODUCT REQUIREMENTS DOCUMENT

## Law Firm Website & Legal Courses Platform

**INITIAL FUNCTIONAL PROTOTYPE**

Version 1.0  ·  Status: Draft – For Client Review  ·  Date: 17 December 2026

# Document Control

| **Field** | **Details** |
| --- | --- |
| Project | Law Firm Website & Legal Courses Platform |
| Document | Prototype Product Requirements Document (PRD) |
| Version | 1.0 |
| Status | Initial draft; requires client review and approval |
| Purpose | Define the scope of a demonstrable first prototype, not the complete production system. |

# 1. Project Overview

The project is an initial functional prototype for a law firm website that also introduces a basic legal courses platform. The prototype will demonstrate the visual direction, key user journeys, basic administration workflows, and database-backed functionality to the client before full development.

The prototype is intentionally limited in scope. It is not the final production release and must be clearly presented as a demonstration version.

# 2. Project Objectives

- Present the law firm professionally through a responsive public website.
- Showcase legal services, lawyer profiles, and available courses.
- Provide Arabic and English interfaces with correct RTL/LTR layout.
- Demonstrate student registration and administrator approval.
- Demonstrate basic course, lesson, and student management.
- Demonstrate a simple consultation request workflow.
- Use a technology foundation that can be extended into the complete product.
# 3. Target Users and Roles

## 3.1 Public Visitor

- Browse public pages, services, lawyer profiles, and course catalog.
- View course details, including whether a course is free or paid.
- Contact the firm through WhatsApp or email.
- Submit a consultation request.
- Create a student account.
## 3.2 Student

- Register using the required account details.
- Wait for administrator approval before accessing the student area.
- Log in after approval and account activation.
- View courses in which the student has been manually enrolled.
- Access sample lessons and permitted educational files.
## 3.3 Administrator

- Log in to a protected administration dashboard.
- View basic dashboard counts and pending registrations.
- Create, edit, and delete services, lawyer profiles, courses, and lessons.
- Upload sample video and educational files.
- Approve or reject student accounts and activate/deactivate accounts.
- Manually enroll students in courses.
- Review consultation requests and update their statuses.
# 4. Functional Requirements

## 4.1 Public Website

Required pages:

- Home
- About
- Legal Services
- Lawyers
- Courses Catalog
- Course Details
- Contact
- Consultation Booking
The homepage should include a hero section, firm introduction, featured services, featured lawyers, featured courses, contact details, and footer.

## 4.2 Bilingual Support

- Provide a visible Arabic/English language switcher.
- Arabic pages must use right-to-left (RTL) layout.
- English pages must use left-to-right (LTR) layout.
- Navigation, forms, and key interface elements must remain usable in both languages.
## 4.3 Legal Services and Lawyers

Services should support a title, description, and optional image. Lawyer profiles should support name, professional title, biography, profile image, specialization, experience, and qualifications. All displayed information must be editable by the administrator.

## 4.4 Course Catalog

- Display published courses with title, description, thumbnail, instructor, and duration.
- Identify each course as Free or Paid.
- Display a price for paid courses when provided by the client.
- Allow visitors to view course details and a basic curriculum preview.
- Do not implement online payment in this prototype.
- Paid-course enrollment is handled manually by the administrator after the client agrees on an offline process.
## 4.5 Student Registration and Access

Registration fields: full name, username, email, password, and password confirmation.

| **Account status** | **Meaning** |
| --- | --- |
| Pending | Newly registered; awaiting administrator decision. |
| Approved | Administrator has approved the account. |
| Rejected | Registration has been rejected. |
| Active / Inactive | Administrator-controlled access state. |

Only approved and active students may log in to the student area. Approval alone does not grant access to every course; the student must also have an enrollment in the relevant course.

## 4.6 Student Dashboard

- Show basic student profile information and account status.
- Show courses in which the student is enrolled.
- Provide access to sample course lessons.
- Allow viewing of sample videos and downloading permitted files.
## 4.7 Admin Dashboard

| **Module** | **Prototype capabilities** |
| --- | --- |
| Overview | Basic counts: students, courses, services, pending registrations, consultation requests. |
| Services | Create, view, edit, and delete legal services. |
| Lawyers | Create, view, edit, and delete lawyer profiles. |
| Courses | Create, view, edit, publish/unpublish, and delete courses. |
| Lessons | Add/edit lessons, upload sample video, attach educational files, associate lessons with courses. |
| Students | View/search students, approve/reject, activate/deactivate, and manually enroll. |
| Consultations | View requests, inspect details, and update request status. |

## 4.8 Consultation Booking

The public booking form should collect full name, phone number, email, consultation type, preferred date, preferred time, and a short request description.

Requests are stored with an initial Pending status. The administrator can review and update the status. Submission does not mean that an appointment is confirmed.

## 4.9 Video and File Upload

- Provide an administrator workflow to attach a sample video and educational files to a lesson.
- For local demonstration only, small test files may be stored using local development storage.
- Store file metadata and storage references in MongoDB; do not store large binary video files directly in MongoDB.
- Validate file types and file sizes.
- Keep storage behind a replaceable service so cloud storage can be added later.
# 5. Technology Requirements

| **Layer** | **Technology** | **Purpose** |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript | Public website, student area, admin dashboard. |
| Backend | Node.js, Express.js, TypeScript | REST APIs and business logic. |
| Database | MongoDB, Mongoose | Application data and relationships. |
| Styling | Tailwind CSS | Responsive interface and reusable styling. |
| Authentication | Secure password hashing and role-based authorization | Account security and access control. |
| Initial file storage | Local development storage | Prototype-only sample uploads; designed for later cloud migration. |

# 6. Initial Database Collections

| **Collection** | **Purpose** |
| --- | --- |
| Users | Student and administrator accounts, role, approval and activation status. |
| Lawyers | Lawyer profile information. |
| Services | Legal service information. |
| Courses | Course details, type, price, publication status. |
| Lessons | Lesson metadata, course reference, video/file references, ordering. |
| Enrollments | Relationship between students and courses. |
| ConsultationBookings | Public consultation requests and their statuses. |

Use appropriate Mongoose references, validation rules, and indexes. Keep the design extensible for later additions such as exams, exam attempts, progress tracking, notifications, and payments.

# 7. Non-Functional Requirements

- Responsive layout for desktop, tablet, and mobile.
- Consistent visual design and reusable UI components.
- Clear loading, success, error, and empty states.
- Maintainable separation of frontend, backend, and database logic.
- Backend-side validation for all important operations.
- Reasonable performance for the limited prototype dataset.
# 8. Security and Privacy Requirements

- Hash passwords securely; never store plain-text passwords.
- Protect administrator routes and operations on the backend.
- Enforce student approval and active-account checks on the backend.
- Verify course enrollment before returning protected lesson content or files.
- Do not trust roles or permissions supplied by the frontend.
- Validate uploaded file types and sizes.
- Protect student information and consultation request details from unauthorized access.
- Keep secrets and database credentials in environment variables.
- Use HTTPS and production-grade storage/security before public production launch.
# 9. Out of Scope for This Prototype

- Online payment gateway and payment processing.
- Full examination system, including MCQ, true/false, and essay workflows.
- Automatic grading or manual essay grading interface.
- Certificates.
- Advanced lesson progress tracking.
- Student notifications and email automation.
- Advanced reports and analytics.
- Subscription management.
- Live classes and calendar integration.
- Production-grade video streaming protection.
- Complex appointment scheduling or automatic confirmation.
# 10. Prototype Acceptance Criteria

1. Public website pages are accessible and navigable.
1. Arabic/English switching works and RTL/LTR layouts are correct.
1. The interface is responsive on common screen sizes.
1. Administrators can create and edit services and lawyer profiles.
1. Administrators can create and manage courses and sample lessons.
1. Visitors can register as students.
1. New student accounts remain pending until administrator approval.
1. Approved and active students can log in.
1. Administrators can manually enroll students in courses.
1. Only enrolled students can access the relevant sample lessons.
1. Administrators can upload and manage sample learning content.
1. Visitors can submit consultation requests.
1. Administrators can review requests and update their statuses.
1. Core data is persisted in MongoDB.
1. Unauthorized users cannot access protected admin, student, or course data.
# 11. Future Development After Prototype Approval

- Complete learning management system and lesson progress tracking.
- Full examination system with MCQ, true/false, and essay questions.
- Automatic grading for objective questions and manual essay grading.
- Student results and exam history.
- Cloud video and file storage.
- Payment gateway, if approved by the client.
- Notifications and email integrations.
- Certificates and advanced reporting.
- Production deployment, monitoring, backups, and security hardening.
# 12. Assumptions and Client Decisions to Confirm

- Official firm name, logo, brand identity, and approved website copy.
- Final Arabic and English content and translation responsibility.
- Lawyer details, credentials, specializations, and approved photos.
- Legal services list and descriptions.
- Course list, prices, instructors, and sample learning materials.
- Exact offline process for paid-course enrollment.
- Student approval and rejection process.
- Consultation request handling process and office contact details.
- File size limits and the eventual cloud storage/video provider.
- Privacy policy and terms of use content.
# 13. Prototype Delivery Notes

This document defines the intended scope for the first client demonstration. Any feature not listed as in scope must be treated as a future enhancement or separately approved change. Before public launch, the system requires a production-readiness review covering security, privacy, storage, backups, hosting, and operational support.
