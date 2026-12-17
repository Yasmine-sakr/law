import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Course } from '../src/models/Course';
import { Enrollment } from '../src/models/Enrollment';
import { Lesson } from '../src/models/Lesson';
import { User } from '../src/models/User';
import { storageService } from '../src/services/storage';
import { signAccessToken } from '../src/utils/jwt';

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

test('Student portal enforces requireAuth and requireActiveStudent (401/403)', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const pendingStudentId = new mongoose.Types.ObjectId();
  const inactiveStudentId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  t.mock.method(User, 'findById', async (id: string) => {
    if (id === pendingStudentId.toString()) {
      return {
        _id: pendingStudentId,
        fullName: 'Pending',
        username: 'pending_s',
        email: 'pending@example.com',
        role: 'student',
        approvalStatus: 'pending',
        isActive: true,
      };
    }
    if (id === inactiveStudentId.toString()) {
      return {
        _id: inactiveStudentId,
        fullName: 'Inactive',
        username: 'inactive_s',
        email: 'inactive@example.com',
        role: 'student',
        approvalStatus: 'approved',
        isActive: false,
      };
    }
    return {
      _id: adminId,
      fullName: 'Admin',
      username: 'admin_u',
      email: 'admin@example.com',
      role: 'admin',
      approvalStatus: 'approved',
      isActive: true,
    };
  });

  const pendingToken = signAccessToken({ sub: pendingStudentId.toString(), role: 'student' });
  const inactiveToken = signAccessToken({ sub: inactiveStudentId.toString(), role: 'student' });
  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/v1/student/profile`);
    assert.equal(unauth.status, 401);

    const pendingRes = await fetch(`${baseUrl}/api/v1/student/courses`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${pendingToken}` },
    });
    assert.equal(pendingRes.status, 403);

    const inactiveRes = await fetch(`${baseUrl}/api/v1/student/profile`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${inactiveToken}` },
    });
    assert.equal(inactiveRes.status, 403);

    const adminRes = await fetch(`${baseUrl}/api/v1/student/profile`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(adminRes.status, 403);
  });
});

test('Student portal profile, enrolled courses, course curriculum, lesson details, and protected media access', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const studentId = new mongoose.Types.ObjectId();
  const enrolledCourseId = new mongoose.Types.ObjectId();
  const unenrolledCourseId = new mongoose.Types.ObjectId();
  const lessonId = new mongoose.Types.ObjectId();
  const fileId = new mongoose.Types.ObjectId();

  t.mock.method(User, 'findById', async () => ({
    _id: studentId,
    fullName: 'Nour Hassan',
    username: 'nour_h',
    email: 'nour@example.com',
    role: 'student',
    approvalStatus: 'approved',
    isActive: true,
  }));

  t.mock.method(User, 'findOne', () => ({
    select: async () => ({
      _id: studentId,
      fullName: 'Nour Hassan',
      username: 'nour_h',
      email: 'nour@example.com',
      role: 'student',
      approvalStatus: 'approved',
      isActive: true,
    }),
  }));

  // 2 enrollments: one published course, one unpublished (courseId: null after match)
  t.mock.method(Enrollment, 'find', () => ({
    populate: () => ({
      sort: async () => [
        {
          _id: new mongoose.Types.ObjectId(),
          status: 'active',
          enrolledAt: new Date(),
          courseId: {
            _id: enrolledCourseId,
            title: { en: 'Civil Procedure' },
            slug: 'civil-procedure',
            pricingType: 'paid',
            isPublished: true,
          },
        },
        {
          _id: new mongoose.Types.ObjectId(),
          status: 'active',
          enrolledAt: new Date(),
          courseId: null,
        },
      ],
    }),
  }));

  t.mock.method(Course, 'findOne', (filter: { _id?: string; isPublished?: boolean }) => ({
    select: () => ({
      populate: async () =>
        filter._id === enrolledCourseId.toString() || filter._id === unenrolledCourseId.toString()
          ? {
              _id: filter._id,
              title: { en: 'Civil Procedure' },
              slug: 'civil-procedure',
              isPublished: true,
            }
          : null,
    }),
  }));

  t.mock.method(Enrollment, 'findOne', (filter: { courseId?: string }) => ({
    select: async () =>
      filter.courseId === enrolledCourseId.toString()
        ? { status: 'active', enrolledAt: new Date() }
        : null,
  }));

  t.mock.method(Lesson, 'find', () => ({
    select: () => ({
      sort: async () => [
        {
          _id: lessonId,
          title: { en: 'Lesson 1' },
          description: { en: 'Intro' },
          order: 1,
          sampleVideo: {
            storageKey: '66666666-6666-4666-8666-666666666666.mp4',
            originalName: 'intro.mp4',
            mimeType: 'video/mp4',
            size: 8,
          },
          attachments: [
            {
              _id: fileId,
              storageKey: '77777777-7777-4777-8777-777777777777.pdf',
              originalName: 'slides.pdf',
              mimeType: 'application/pdf',
              size: 12,
            },
          ],
        },
      ],
    }),
  }));

  // Used by getAuthorizedStudentLesson (lesson detail + media endpoints)
  let enrolledForLesson = true;
  t.mock.method(Lesson, 'findById', async () => ({
    _id: lessonId,
    courseId: enrolledCourseId,
    title: { en: 'Lesson 1' },
    order: 1,
    isPublished: true,
    sampleVideo: {
      storageKey: '66666666-6666-4666-8666-666666666666.mp4',
      originalName: 'intro.mp4',
      mimeType: 'video/mp4',
      size: 8,
    },
    attachments: [
      {
        _id: fileId,
        storageKey: '77777777-7777-4777-8777-777777777777.pdf',
        originalName: 'slides.pdf',
        mimeType: 'application/pdf',
        size: 12,
      },
    ],
  }));
  t.mock.method(Course, 'findById', () => ({
    select: async () => ({ _id: enrolledCourseId, isPublished: true }),
  }));
  t.mock.method(Enrollment, 'exists', async () =>
    enrolledForLesson ? { _id: new mongoose.Types.ObjectId() } : null,
  );
  t.mock.method(storageService, 'getFileSize', async () => 8);
  t.mock.method(storageService, 'getStream', () => Readable.from(Buffer.from('12345678')));

  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    // 1. Profile
    const profileRes = await fetch(`${baseUrl}/api/v1/student/profile`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(profileRes.status, 200);
    const profileJson = (await profileRes.json()) as {
      data: { student: { username: string; passwordHash?: string } };
    };
    assert.equal(profileJson.data.student.username, 'nour_h');
    assert.equal(profileJson.data.student.passwordHash, undefined);

    // 2. Enrolled courses list filters out unpublished courses
    const coursesRes = await fetch(`${baseUrl}/api/v1/student/courses`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(coursesRes.status, 200);
    const coursesJson = (await coursesRes.json()) as { data: { courses: unknown[] } };
    assert.equal(coursesJson.data.courses.length, 1);

    // 3. Course details: 400 bad ID, 403 unenrolled, 200 enrolled (no storageKey leaked)
    const badIdRes = await fetch(`${baseUrl}/api/v1/student/courses/bad-id`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(badIdRes.status, 400);

    const unenrolledRes = await fetch(
      `${baseUrl}/api/v1/student/courses/${unenrolledCourseId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(unenrolledRes.status, 403);

    const courseDetailRes = await fetch(
      `${baseUrl}/api/v1/student/courses/${enrolledCourseId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(courseDetailRes.status, 200);
    const courseDetailJson = (await courseDetailRes.json()) as {
      data: { lessons: Array<{ hasVideo: boolean; storageKey?: string }> };
    };
    assert.equal(courseDetailJson.data.lessons.length, 1);
    assert.equal(courseDetailJson.data.lessons[0]?.hasVideo, true);
    assert.equal(courseDetailJson.data.lessons[0]?.storageKey, undefined);

    // 4. Lesson details: 200 when enrolled, 403 when not enrolled
    const lessonDetailRes = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(lessonDetailRes.status, 200);
    const lessonDetailJson = (await lessonDetailRes.json()) as {
      data: { lesson: { sampleVideo?: { storageKey?: string } } };
    };
    assert.equal(lessonDetailJson.data.lesson.sampleVideo?.storageKey, undefined);

    // 5. Protected video & attachment access
    const videoRes = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(videoRes.status, 200);

    const fileRes = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/files/${fileId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(fileRes.status, 200);

    enrolledForLesson = false;
    const revokedLessonRes = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(revokedLessonRes.status, 403);
  });
});
