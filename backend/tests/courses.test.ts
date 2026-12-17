import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Course } from '../src/models/Course';
import { Enrollment } from '../src/models/Enrollment';
import { Lawyer } from '../src/models/Lawyer';
import { Lesson } from '../src/models/Lesson';
import { User } from '../src/models/User';
import { storageService } from '../src/services/storage';
import { signAccessToken } from '../src/utils/jwt';
import {
  createCourseSchema,
  updateCourseSchema,
} from '../src/modules/courses/courses.validation';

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

test('createCourseSchema enforces slug format, free/paid pricing, and EGP default', () => {
  const validPaid = createCourseSchema.safeParse({
    title: { en: 'Contract Drafting' },
    slug: 'Contract-Drafting',
    description: { en: 'Practical contract drafting.' },
    pricingType: 'paid',
    price: '2500',
  });
  assert.equal(validPaid.success, true);
  if (validPaid.success) {
    assert.equal(validPaid.data.slug, 'contract-drafting');
    assert.equal(validPaid.data.currency, 'EGP');
    assert.equal(validPaid.data.price, 2500);
  }

  const invalidSlug = createCourseSchema.safeParse({
    title: { en: 'Test' },
    slug: 'invalid slug!',
    description: { en: 'Desc' },
    pricingType: 'free',
  });
  assert.equal(invalidSlug.success, false);

  const freeWithPrice = createCourseSchema.safeParse({
    title: { en: 'Free Course' },
    slug: 'free-course',
    description: { en: 'Desc' },
    pricingType: 'free',
    price: 500,
  });
  assert.equal(freeWithPrice.success, false);

  const extraUpdate = updateCourseSchema.safeParse({
    pricingType: 'free',
    price: 100,
  });
  assert.equal(extraUpdate.success, false);
});

test('Admin courses endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const studentId = new mongoose.Types.ObjectId();
  t.mock.method(User, 'findById', async () => ({
    _id: studentId,
    fullName: 'Student User',
    username: 'student_u',
    email: 'student@example.com',
    role: 'student',
    approvalStatus: 'approved',
    isActive: true,
  }));

  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/admin/courses`);
    assert.equal(unauthRes.status, 401);

    const studentRes = await fetch(`${baseUrl}/api/v1/admin/courses`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(studentRes.status, 403);
  });
});

test('Admin courses CRUD, duplicate slug (409), invalid instructor (400), and enrollment delete guard (409)', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const lawyerId = new mongoose.Types.ObjectId();
  const missingLawyerId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const deletedKeys: string[] = [];

  t.mock.method(User, 'findById', async () => ({
    _id: adminId,
    fullName: 'Admin User',
    username: 'admin_u',
    email: 'admin@example.com',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
  }));

  t.mock.method(Lawyer, 'exists', async (filter: { _id?: string }) =>
    filter._id === lawyerId.toString() ? { _id: lawyerId } : null,
  );

  let saveCount = 0;
  t.mock.method(storageService, 'save', async (file: { originalname: string; mimetype: string; size: number }) => {
    saveCount += 1;
    return {
      storageKey: `22222222-2222-4222-8222-22222222222${saveCount}.png`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  });

  t.mock.method(storageService, 'delete', async (key: string) => {
    deletedKeys.push(key);
  });

  const storedCourse = {
    _id: courseId,
    title: { ar: '', en: 'Commercial Law' },
    slug: 'commercial-law',
    description: { ar: '', en: 'Overview' },
    instructorId: lawyerId,
    pricingType: 'paid' as const,
    price: 1200,
    currency: 'EGP',
    thumbnail: {
      storageKey: '22222222-2222-4222-8222-222222222221.png',
      originalName: 'thumb.png',
      mimeType: 'image/png',
      size: 12,
    },
    isPublished: false,
    isFeatured: false,
    save: async function () {
      return this;
    },
  };

  t.mock.method(Course, 'find', () => ({
    populate: () => ({
      sort: async () => [storedCourse],
    }),
  }));

  t.mock.method(Course, 'findById', (id: string) => {
    if (id !== courseId.toString()) {
      const empty = Promise.resolve(null) as Promise<null> & { populate: () => Promise<null> };
      empty.populate = async () => null;
      return empty;
    }
    const found = Promise.resolve(storedCourse) as Promise<typeof storedCourse> & {
      populate: () => Promise<typeof storedCourse>;
    };
    found.populate = async () => storedCourse;
    return found;
  });

  let createCall = 0;
  t.mock.method(Course, 'create', async (payload: Record<string, unknown>) => {
    createCall += 1;
    if (createCall === 2) {
      const dupErr = new Error('E11000 duplicate key') as Error & { code: number };
      dupErr.code = 11000;
      throw dupErr;
    }
    return { _id: courseId, ...payload };
  });

  let hasEnrollment = true;
  t.mock.method(Enrollment, 'exists', async () => (hasEnrollment ? { _id: new mongoose.Types.ObjectId() } : null));
  t.mock.method(Lesson, 'find', async () => []);
  t.mock.method(Course, 'findByIdAndDelete', async () => storedCourse);

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. List & Get
    const listRes = await fetch(`${baseUrl}/api/v1/admin/courses`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(listRes.status, 200);

    const getRes = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(getRes.status, 200);

    // 2. Invalid instructor rejected (400)
    const badInstrRes = await fetch(`${baseUrl}/api/v1/admin/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        title: { en: 'Test' },
        slug: 'test-course',
        description: { en: 'Desc' },
        instructorId: missingLawyerId.toString(),
        pricingType: 'free',
      }),
    });
    assert.equal(badInstrRes.status, 400);

    // 3. Create with thumbnail
    const form = new FormData();
    form.append('title', JSON.stringify({ en: 'Commercial Law' }));
    form.append('slug', 'commercial-law');
    form.append('description', JSON.stringify({ en: 'Overview' }));
    form.append('instructorId', lawyerId.toString());
    form.append('pricingType', 'paid');
    form.append('price', '1200');
    form.append('thumbnail', new Blob([Buffer.from('png')], { type: 'image/png' }), 'thumb.png');

    const createRes = await fetch(`${baseUrl}/api/v1/admin/courses`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: form,
    });
    assert.equal(createRes.status, 201);

    // 4. Duplicate slug -> 409 Conflict
    const dupRes = await fetch(`${baseUrl}/api/v1/admin/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        title: { en: 'Commercial Law 2' },
        slug: 'commercial-law',
        description: { en: 'Dup' },
        pricingType: 'free',
      }),
    });
    assert.equal(dupRes.status, 409);

    // 5. Update replacing thumbnail -> deletes old thumbnail
    const updateForm = new FormData();
    updateForm.append('isPublished', 'true');
    updateForm.append('thumbnail', new Blob([Buffer.from('png2')], { type: 'image/png' }), 'thumb2.png');

    const updateRes = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}`, {
      method: 'PATCH',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: updateForm,
    });
    assert.equal(updateRes.status, 200);
    assert.ok(deletedKeys.includes('22222222-2222-4222-8222-222222222221.png'));

    // 6. Delete blocked with 409 when enrollments exist
    const blockedDelRes = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(blockedDelRes.status, 409);

    // 7. Delete succeeds when no enrollments exist and cleans up thumbnail
    hasEnrollment = false;
    const okDelRes = await fetch(`${baseUrl}/api/v1/admin/courses/${courseId.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(okDelRes.status, 200);
    assert.ok(deletedKeys.includes('22222222-2222-4222-8222-222222222222.png'));
  });
});
