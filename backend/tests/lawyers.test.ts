import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Lawyer } from '../src/models/Lawyer';
import { User } from '../src/models/User';
import { storageService } from '../src/services/storage';
import { signAccessToken } from '../src/utils/jwt';
import {
  createLawyerSchema,
  updateLawyerSchema,
} from '../src/modules/lawyers/lawyers.validation';
import * as lawyersService from '../src/modules/lawyers/lawyers.service';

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

test('createLawyerSchema validates bilingual fields, qualifications, and rejects extra fields', () => {
  const valid = createLawyerSchema.safeParse({
    name: '{"ar":"أحمد حسن","en":"Ahmed Hassan"}',
    professionalTitle: { ar: 'شريك مؤسس' },
    bio: { en: '15 years in corporate litigation.' },
    specialization: { ar: 'قانون الشركات' },
    experienceYears: '15',
    qualifications: JSON.stringify({ ar: ['ماجستير القانون'], en: ['LL.M.'] }),
    isFeatured: 'true',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.experienceYears, 15);
    assert.equal(valid.data.isFeatured, true);
    assert.deepEqual(valid.data.qualifications.en, ['LL.M.']);
  }

  const emptyBio = createLawyerSchema.safeParse({
    name: { en: 'Ahmed' },
    professionalTitle: { en: 'Partner' },
    bio: { ar: ' ', en: '' },
    specialization: { en: 'Civil' },
  });
  assert.equal(emptyBio.success, false);

  const extraUpdateField = updateLawyerSchema.safeParse({
    name: { en: 'Updated' },
    hack: true,
  });
  assert.equal(extraUpdateField.success, false);
});

test('Admin lawyers endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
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
    const unauthRes = await fetch(`${baseUrl}/api/v1/admin/lawyers`);
    assert.equal(unauthRes.status, 401);

    const studentRes = await fetch(`${baseUrl}/api/v1/admin/lawyers`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(studentRes.status, 403);
  });
});

test('Admin lawyers CRUD (list, get by ID, create, update, delete) + profileImage lifecycle', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const lawyerId = new mongoose.Types.ObjectId();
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

  let saveCount = 0;
  t.mock.method(storageService, 'save', async (file: { originalname: string; mimetype: string; size: number }) => {
    saveCount += 1;
    return {
      storageKey: `11111111-1111-4111-8111-11111111111${saveCount}.jpg`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  });

  t.mock.method(storageService, 'delete', async (key: string) => {
    deletedKeys.push(key);
  });

  const storedLawyer = {
    _id: lawyerId,
    name: { ar: '', en: 'Tarek Mansour' },
    professionalTitle: { ar: '', en: 'Senior Partner' },
    bio: { ar: '', en: 'Corporate law specialist.' },
    specialization: { ar: '', en: 'Corporate Law' },
    qualifications: { ar: [], en: ['LL.B.'] },
    profileImage: {
      storageKey: '11111111-1111-4111-8111-111111111111.jpg',
      originalName: 'avatar.jpg',
      mimeType: 'image/jpeg',
      size: 10,
    },
    isFeatured: false,
    displayOrder: 0,
    isPublished: true,
    save: async function () {
      return this;
    },
  };

  t.mock.method(Lawyer, 'find', () => ({
    sort: async () => [storedLawyer],
  }));
  t.mock.method(Lawyer, 'create', async (payload: Record<string, unknown>) => ({
    _id: lawyerId,
    ...payload,
  }));
  t.mock.method(Lawyer, 'findById', async (id: string) =>
    id === lawyerId.toString() ? storedLawyer : null,
  );
  t.mock.method(Lawyer, 'findByIdAndDelete', async (id: string) =>
    id === lawyerId.toString() ? storedLawyer : null,
  );

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. List lawyers
    const listRes = await fetch(`${baseUrl}/api/v1/admin/lawyers`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as { data: { lawyers: unknown[] } };
    assert.equal(listJson.data.lawyers.length, 1);

    // 2. Get lawyer by ID + 404 for missing ID
    const getRes = await fetch(`${baseUrl}/api/v1/admin/lawyers/${lawyerId.toString()}`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(getRes.status, 200);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await fetch(`${baseUrl}/api/v1/admin/lawyers/${missingId}`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(notFoundRes.status, 404);

    // 3. Create with profileImage upload
    const form = new FormData();
    form.append('name', JSON.stringify({ en: 'Tarek Mansour' }));
    form.append('professionalTitle', JSON.stringify({ en: 'Senior Partner' }));
    form.append('bio', JSON.stringify({ en: 'Corporate law specialist.' }));
    form.append('specialization', JSON.stringify({ en: 'Corporate Law' }));
    form.append(
      'profileImage',
      new Blob([Buffer.from('fake-jpg')], { type: 'image/jpeg' }),
      'avatar.jpg',
    );

    const createRes = await fetch(`${baseUrl}/api/v1/admin/lawyers`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: form,
    });
    assert.equal(createRes.status, 201);
    const createJson = (await createRes.json()) as {
      data: { lawyer: { profileImage?: { storageKey: string } } };
    };
    assert.equal(
      createJson.data.lawyer.profileImage?.storageKey,
      '11111111-1111-4111-8111-111111111111.jpg',
    );

    // 4. Update replacing profileImage -> deletes old image
    const updateForm = new FormData();
    updateForm.append('experienceYears', '20');
    updateForm.append(
      'profileImage',
      new Blob([Buffer.from('new-jpg')], { type: 'image/jpeg' }),
      'new.jpg',
    );
    const updateRes = await fetch(`${baseUrl}/api/v1/admin/lawyers/${lawyerId.toString()}`, {
      method: 'PATCH',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: updateForm,
    });
    assert.equal(updateRes.status, 200);
    assert.ok(deletedKeys.includes('11111111-1111-4111-8111-111111111111.jpg'));

    // 5. Delete lawyer -> cleans up current profileImage
    const delRes = await fetch(`${baseUrl}/api/v1/admin/lawyers/${lawyerId.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(delRes.status, 200);
    assert.ok(deletedKeys.includes('11111111-1111-4111-8111-111111111112.jpg'));
  });

  // 6. Invalid ObjectId rejected
  await assert.rejects(
    () => lawyersService.getAdminLawyerById('bad-id'),
    (err: unknown) => (err as { statusCode?: number }).statusCode === 400,
  );
});
