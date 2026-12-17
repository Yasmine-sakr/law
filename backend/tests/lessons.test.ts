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
import {
  createLessonSchema,
  updateLessonSchema,
} from '../src/modules/lessons/lessons.validation';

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

test('createLessonSchema and updateLessonSchema validate ordering and bilingual fields', () => {
  const valid = createLessonSchema.safeParse({
    title: { ar: 'الدرس الأول', en: 'Lesson 1' },
    order: '1',
    isPublished: 'true',
  });
  assert.equal(valid.success, true);

  const badOrder = createLessonSchema.safeParse({
    title: { en: 'Lesson 0' },
    order: 0,
  });
  assert.equal(badOrder.success, false);

  const extraField = updateLessonSchema.safeParse({
    order: 2,
    unknown: 'x',
  });
  assert.equal(extraField.success, false);
});

test('Admin lesson endpoints enforce RBAC (401/403) and parent course check (404)', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();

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
    return {
      _id: studentId,
      fullName: 'Student',
      username: 'student',
      email: 'student@example.com',
      role: 'student',
      approvalStatus: 'approved',
      isActive: true,
    };
  });

  t.mock.method(Course, 'exists', async () => null);

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });
  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}/lessons`);
    assert.equal(unauth.status, 401);

    const asStudent = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}/lessons`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(asStudent.status, 403);

    const missingCourse = await fetch(
      `${baseUrl}/api/v1/admin/courses/${courseId.toString()}/lessons`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ title: { en: 'L1' }, order: 1 }),
      },
    );
    assert.equal(missingCourse.status, 404);
  });
});

test('Admin lesson CRUD, video/attachment upload, replacement, preview, and cleanup', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const lessonId = new mongoose.Types.ObjectId();
  const deletedKeys: string[] = [];

  t.mock.method(User, 'findById', async () => ({
    _id: adminId,
    fullName: 'Admin',
    username: 'admin',
    email: 'admin@example.com',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
  }));

  t.mock.method(Course, 'exists', async () => ({ _id: courseId }));

  const videoBytes = Buffer.from('0123456789abcdef');
  const pdfBytes = Buffer.from('%PDF-1.4 sample');

  let saveCounter = 0;
  t.mock.method(
    storageService,
    'save',
    async (file: { originalname: string; mimetype: string; size: number }) => {
      saveCounter += 1;
      const ext = file.originalname.endsWith('.pdf') ? 'pdf' : 'mp4';
      return {
        storageKey: `33333333-3333-4333-8333-33333333333${saveCounter}.${ext}`,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    },
  );
  t.mock.method(storageService, 'delete', async (key: string) => {
    deletedKeys.push(key);
  });
  t.mock.method(storageService, 'getFileSize', async (key: string) =>
    key.endsWith('.pdf') ? pdfBytes.length : videoBytes.length,
  );
  t.mock.method(
    storageService,
    'getStream',
    (key: string, _folder: string, range?: { start: number; end: number }) => {
      const buf = key.endsWith('.pdf') ? pdfBytes : videoBytes;
      const slice = range ? buf.subarray(range.start, range.end + 1) : buf;
      return Readable.from(slice);
    },
  );

  const storedLesson = {
    _id: lessonId,
    courseId,
    title: { ar: '', en: 'Intro Lesson' },
    order: 1,
    sampleVideo: undefined as undefined | {
      storageKey: string;
      originalName: string;
      mimeType: string;
      size: number;
    },
    attachments: [] as Array<{
      _id: mongoose.Types.ObjectId;
      storageKey: string;
      originalName: string;
      mimeType: string;
      size: number;
    }>,
    isPublished: true,
    save: async function () {
      return this;
    },
  };

  t.mock.method(Lesson, 'find', () => ({
    sort: async () => [storedLesson],
  }));
  t.mock.method(Lesson, 'create', async (payload: Record<string, unknown>) => ({
    _id: lessonId,
    ...payload,
  }));
  t.mock.method(Lesson, 'findById', async () => storedLesson);
  t.mock.method(Lesson, 'findByIdAndDelete', async () => storedLesson);

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. Create lesson & list lessons
    const createRes = await fetch(
      `${baseUrl}/api/v1/admin/courses/${courseId.toString()}/lessons`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ title: { en: 'Intro Lesson' }, order: 1 }),
      },
    );
    assert.equal(createRes.status, 201);

    const listRes = await fetch(
      `${baseUrl}/api/v1/admin/courses/${courseId.toString()}/lessons`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(listRes.status, 200);

    // 2. Upload sample video + replace it -> old video deleted
    const vidForm1 = new FormData();
    vidForm1.append('video', new Blob([videoBytes], { type: 'video/mp4' }), 'sample1.mp4');
    const vidRes1 = await fetch(`${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/video`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: vidForm1,
    });
    assert.equal(vidRes1.status, 200);

    const vidForm2 = new FormData();
    vidForm2.append('video', new Blob([videoBytes], { type: 'video/mp4' }), 'sample2.mp4');
    const vidRes2 = await fetch(`${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/video`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: vidForm2,
    });
    assert.equal(vidRes2.status, 200);
    assert.ok(deletedKeys.includes('33333333-3333-4333-8333-333333333331.mp4'));

    // 3. Reject invalid video MIME/extension
    const badVid = new FormData();
    badVid.append('video', new Blob([Buffer.from('bad')], { type: 'text/plain' }), 'notes.txt');
    const badVidRes = await fetch(`${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/video`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: badVid,
    });
    assert.equal(badVidRes.status, 400);

    // 4. Admin video preview with Range header (206 Partial Content)
    const previewVidRes = await fetch(
      `${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/video`,
      {
        headers: {
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
          Range: 'bytes=0-3',
        },
      },
    );
    assert.equal(previewVidRes.status, 206);
    assert.equal(await previewVidRes.text(), '0123');

    // 5. Upload PDF attachment & preview it
    const fileForm = new FormData();
    fileForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'slides.pdf');
    const fileRes = await fetch(`${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/files`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: fileForm,
    });
    assert.equal(fileRes.status, 200);
    const fileId = storedLesson.attachments[0]!._id.toString();

    const previewFileRes = await fetch(
      `${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}/files/${fileId}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(previewFileRes.status, 200);
    assert.equal(previewFileRes.headers.get('content-type'), 'application/pdf');

    // 6. Delete lesson cleans up remaining video + attachment
    const delLessonRes = await fetch(`${baseUrl}/api/v1/admin/lessons/${lessonId.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(delLessonRes.status, 200);
    assert.ok(deletedKeys.includes('33333333-3333-4333-8333-333333333332.mp4'));
    assert.ok(deletedKeys.includes('33333333-3333-4333-8333-333333333333.pdf'));
  });
});

test('Protected student lesson media enforces auth, published status, and active enrollment', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const studentId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const lessonId = new mongoose.Types.ObjectId();
  const fileId = new mongoose.Types.ObjectId();

  t.mock.method(User, 'findById', async () => ({
    _id: studentId,
    fullName: 'Approved Student',
    username: 'student_ok',
    email: 'student@example.com',
    role: 'student',
    approvalStatus: 'approved',
    isActive: true,
  }));

  const lessonState = {
    _id: lessonId,
    courseId,
    isPublished: true,
    sampleVideo: {
      storageKey: '44444444-4444-4444-8444-444444444444.mp4',
      originalName: 'lesson.mp4',
      mimeType: 'video/mp4',
      size: 8,
    },
    attachments: [
      {
        _id: fileId,
        storageKey: '55555555-5555-4555-8555-555555555555.pdf',
        originalName: 'handout.pdf',
        mimeType: 'application/pdf',
        size: 8,
      },
    ],
  };

  let coursePublished = true;
  let enrolled = false;

  t.mock.method(Lesson, 'findById', async () => lessonState);
  t.mock.method(Course, 'findById', () => ({
    select: async () => ({ _id: courseId, isPublished: coursePublished }),
  }));
  t.mock.method(Enrollment, 'exists', async () =>
    enrolled ? { _id: new mongoose.Types.ObjectId() } : null,
  );
  t.mock.method(storageService, 'getFileSize', async () => 8);
  t.mock.method(storageService, 'getStream', () => Readable.from(Buffer.from('12345678')));

  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    // 1. Unauthenticated -> 401
    const unauth = await fetch(`${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`);
    assert.equal(unauth.status, 401);

    // 2. Approved student NOT enrolled -> 403
    const notEnrolled = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(notEnrolled.status, 403);

    // 3. Enrolled student but course unpublished -> 404
    enrolled = true;
    coursePublished = false;
    const unpubCourse = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(unpubCourse.status, 404);

    // 4. Enrolled student & published course + lesson -> 200
    coursePublished = true;
    const okVideo = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/video`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(okVideo.status, 200);

    const okFile = await fetch(
      `${baseUrl}/api/v1/student/lessons/${lessonId.toString()}/files/${fileId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` } },
    );
    assert.equal(okFile.status, 200);
    assert.equal(okFile.headers.get('content-type'), 'application/pdf');
  });
});
