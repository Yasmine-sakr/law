import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Course } from '../src/models/Course';
import { Enrollment } from '../src/models/Enrollment';
import { Lesson } from '../src/models/Lesson';
import { User } from '../src/models/User';
import { signAccessToken } from '../src/utils/jwt';
import {
  createEnrollmentSchema,
  listEnrollmentsQuerySchema,
  updateEnrollmentSchema,
} from '../src/modules/enrollments/enrollments.validation';

async function withTestServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

test('Enrollment Zod schemas validate IDs, filters, and status updates', () => {
  const validId = new mongoose.Types.ObjectId().toString();
  assert.equal(
    createEnrollmentSchema.safeParse({ studentId: validId, courseId: validId, notes: 'Paid cash' })
      .success,
    true,
  );
  assert.equal(
    createEnrollmentSchema.safeParse({ studentId: 'bad', courseId: validId }).success,
    false,
  );
  assert.equal(
    listEnrollmentsQuerySchema.safeParse({ status: 'active', search: 'ahmed' }).success,
    true,
  );
  assert.equal(updateEnrollmentSchema.safeParse({ status: 'revoked' }).success, true);
  assert.equal(updateEnrollmentSchema.safeParse({}).success, false);
});

test('Admin enrollments endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const studentId = new mongoose.Types.ObjectId();
  t.mock.method(User, 'findById', async () => ({
    _id: studentId,
    fullName: 'Student',
    username: 'student_u',
    email: 'student@example.com',
    role: 'student',
    approvalStatus: 'approved',
    isActive: true,
  }));

  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/v1/admin/enrollments`);
    assert.equal(unauth.status, 401);

    const forbidden = await fetch(`${baseUrl}/api/v1/admin/enrollments`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(forbidden.status, 403);
  });
});

test('Manual enrollment lifecycle: enroll, duplicate guard (409), filter/search, details, revoke, and revoked media block (403)', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const approvedStudentId = new mongoose.Types.ObjectId();
  const pendingStudentId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const lessonId = new mongoose.Types.ObjectId();
  const enrollmentId = new mongoose.Types.ObjectId();

  t.mock.method(User, 'findById', async (id: string) => {
    if (id === adminId.toString()) {
      return {
        _id: adminId,
        fullName: 'Admin',
        username: 'admin',
        email: 'admin@example.com',
        role: 'admin',
        approvalStatus: 'approved',
        isActive: true,
      };
    }
    if (id === approvedStudentId.toString()) {
      return {
        _id: approvedStudentId,
        fullName: 'Approved Student',
        username: 'approved_s',
        email: 'approved@example.com',
        role: 'student',
        approvalStatus: 'approved',
        isActive: true,
      };
    }
    return null;
  });

  t.mock.method(User, 'findOne', async (filter: { _id?: string; role?: string }) => {
    if (filter._id === approvedStudentId.toString() && filter.role === 'student') {
      return {
        _id: approvedStudentId,
        fullName: 'Approved Student',
        username: 'approved_s',
        email: 'approved@example.com',
        role: 'student',
        approvalStatus: 'approved',
        isActive: true,
      };
    }
    if (filter._id === pendingStudentId.toString() && filter.role === 'student') {
      return {
        _id: pendingStudentId,
        fullName: 'Pending Student',
        username: 'pending_s',
        email: 'pending@example.com',
        role: 'student',
        approvalStatus: 'pending',
        isActive: true,
      };
    }
    return null;
  });

  t.mock.method(User, 'exists', async (filter: { _id?: string }) =>
    filter._id === approvedStudentId.toString() ? { _id: approvedStudentId } : null,
  );

  t.mock.method(Course, 'exists', async (filter: { _id?: string }) =>
    filter._id === courseId.toString() ? { _id: courseId } : null,
  );

  let enrollmentDoc: {
    _id: mongoose.Types.ObjectId;
    studentId: unknown;
    courseId: unknown;
    status: 'active' | 'revoked';
    enrolledBy: unknown;
    notes?: string;
    enrolledAt: Date;
    save: () => Promise<unknown>;
  } | null = null;

  t.mock.method(Enrollment, 'findOne', async (filter: { studentId?: string; courseId?: string }) => {
    if (
      enrollmentDoc &&
      filter.studentId === approvedStudentId.toString() &&
      filter.courseId === courseId.toString()
    ) {
      return enrollmentDoc;
    }
    return null;
  });

  t.mock.method(Enrollment, 'create', async (payload: Record<string, unknown>) => {
    enrollmentDoc = {
      _id: enrollmentId,
      studentId: payload.studentId,
      courseId: payload.courseId,
      status: 'active',
      enrolledBy: payload.enrolledBy,
      notes: payload.notes as string | undefined,
      enrolledAt: new Date(),
      save: async function () {
        return this;
      },
    };
    return enrollmentDoc;
  });

  const populatedEnrollment = () => ({
    _id: enrollmentId,
    studentId: {
      _id: approvedStudentId,
      fullName: 'Approved Student',
      username: 'approved_s',
      email: 'approved@example.com',
      approvalStatus: 'approved',
      isActive: true,
    },
    courseId: {
      _id: courseId,
      title: { ar: 'القانون التجاري', en: 'Commercial Law' },
      slug: 'commercial-law',
      pricingType: 'paid',
      isPublished: true,
    },
    status: enrollmentDoc?.status ?? 'active',
    enrolledBy: { _id: adminId, fullName: 'Admin', username: 'admin' },
    notes: enrollmentDoc?.notes,
    enrolledAt: new Date(),
  });

  t.mock.method(Enrollment, 'find', () => ({
    populate: () => ({
      populate: () => ({
        populate: () => ({
          sort: async () => (enrollmentDoc ? [populatedEnrollment()] : []),
        }),
        sort: async () => (enrollmentDoc ? [populatedEnrollment()] : []),
      }),
    }),
  }));

  t.mock.method(Enrollment, 'findById', (id: string) => {
    const valid = enrollmentDoc && id === enrollmentId.toString();
    const docPromise = Promise.resolve(valid ? enrollmentDoc : null) as Promise<typeof enrollmentDoc> & {
      populate: () => {
        populate: () => {
          populate: () => Promise<ReturnType<typeof populatedEnrollment> | null>;
        };
      };
    };
    docPromise.populate = () => ({
      populate: () => ({
        populate: async () => (valid ? populatedEnrollment() : null),
      }),
    });
    return docPromise;
  });

  // For revoked-student protected media check
  t.mock.method(Lesson, 'findById', async () => ({
    _id: lessonId,
    courseId,
    isPublished: true,
    sampleVideo: {
      storageKey: '44444444-4444-4444-8444-444444444444.mp4',
      originalName: 'lesson.mp4',
      mimeType: 'video/mp4',
      size: 8,
    },
    attachments: [],
  }));
  t.mock.method(Course, 'findById', () => ({
    select: async () => ({ _id: courseId, isPublished: true }),
  }));
  t.mock.method(Enrollment, 'exists', async (filter: { status?: string }) => {
    if (enrollmentDoc && enrollmentDoc.status === filter.status) {
      return { _id: enrollmentId };
    }
    return null;
  });

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });
  const studentToken = signAccessToken({ sub: approvedStudentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    // 1. Reject enrolling pending student (400)
    const pendingRes = await fetch(`${baseUrl}/api/v1/admin/enrollments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        studentId: pendingStudentId.toString(),
        courseId: courseId.toString(),
      }),
    });
    assert.equal(pendingRes.status, 400);

    // 2. Reject missing course (404)
    const missingCourseRes = await fetch(`${baseUrl}/api/v1/admin/enrollments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        studentId: approvedStudentId.toString(),
        courseId: new mongoose.Types.ObjectId().toString(),
      }),
    });
    assert.equal(missingCourseRes.status, 404);

    // 3. Enroll approved active student -> 201
    const enrollRes = await fetch(`${baseUrl}/api/v1/admin/enrollments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        studentId: approvedStudentId.toString(),
        courseId: courseId.toString(),
        notes: 'Offline bank transfer #101',
      }),
    });
    assert.equal(enrollRes.status, 201);

    // 4. Duplicate active enrollment -> 409 Conflict
    const dupRes = await fetch(`${baseUrl}/api/v1/admin/enrollments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        studentId: approvedStudentId.toString(),
        courseId: courseId.toString(),
      }),
    });
    assert.equal(dupRes.status, 409);

    // 5. List with search + student enrollments + get details
    const listRes = await fetch(
      `${baseUrl}/api/v1/admin/enrollments?status=active&search=Commercial`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as { data: { enrollments: unknown[] } };
    assert.equal(listJson.data.enrollments.length, 1);

    const byStudentRes = await fetch(
      `${baseUrl}/api/v1/admin/students/${approvedStudentId.toString()}/enrollments`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(byStudentRes.status, 200);

    const detailRes = await fetch(
      `${baseUrl}/api/v1/admin/enrollments/${enrollmentId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(detailRes.status, 200);

    // 6. Invalid enrollment ID -> 400
    const badIdRes = await fetch(`${baseUrl}/api/v1/admin/enrollments/bad-id`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(badIdRes.status, 400);

    // 7. Revoke enrollment -> 200
    const revokeRes = await fetch(
      `${baseUrl}/api/v1/admin/enrollments/${enrollmentId.toString()}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ status: 'revoked' }),
      },
    );
    assert.equal(revokeRes.status, 200);
    assert.equal(enrollmentDoc?.status, 'revoked');

    // 8. Revoked student cannot access protected lesson video -> 403
    const mediaRes = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(mediaRes.status, 403);
  });
});
