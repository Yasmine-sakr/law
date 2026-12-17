import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Service } from '../src/models/Service';
import { User } from '../src/models/User';
import { storageService } from '../src/services/storage';
import { signAccessToken } from '../src/utils/jwt';
import {
  createServiceSchema,
  updateServiceSchema,
} from '../src/modules/services/services.validation';
import * as servicesService from '../src/modules/services/services.service';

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

test('createServiceSchema supports single-language fallback and multipart JSON strings', () => {
  const arOnly = createServiceSchema.safeParse({
    title: '{"ar":"الاستشارات القانونية"}',
    description: { ar: 'وصف الخدمة' },
    isFeatured: 'true',
    displayOrder: '2',
  });
  assert.equal(arOnly.success, true);
  if (arOnly.success) {
    assert.equal(arOnly.data.title.ar, 'الاستشارات القانونية');
    assert.equal(arOnly.data.isFeatured, true);
    assert.equal(arOnly.data.displayOrder, 2);
  }

  const emptyBoth = createServiceSchema.safeParse({
    title: { ar: ' ', en: '' },
    description: { en: 'Valid description' },
  });
  assert.equal(emptyBoth.success, false);

  const extraField = updateServiceSchema.safeParse({
    title: { en: 'Updated' },
    unknownField: 'rejected',
  });
  assert.equal(extraField.success, false);
});

test('Admin services endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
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
    const unauthRes = await fetch(`${baseUrl}/api/v1/admin/services`);
    assert.equal(unauthRes.status, 401);

    const studentRes = await fetch(`${baseUrl}/api/v1/admin/services`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(studentRes.status, 403);
  });
});

test('Admin services CRUD + image upload, replacement, and deletion', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const serviceId = new mongoose.Types.ObjectId();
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
      storageKey: `00000000-0000-4000-8000-00000000000${saveCount}.png`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  });

  t.mock.method(storageService, 'delete', async (key: string) => {
    deletedKeys.push(key);
  });

  const storedDoc = {
    _id: serviceId,
    title: { ar: '', en: 'Corporate Law' },
    description: { ar: '', en: 'Business advisory' },
    image: {
      storageKey: '00000000-0000-4000-8000-000000000001.png',
      originalName: 'icon.png',
      mimeType: 'image/png',
      size: 12,
    },
    isFeatured: false,
    displayOrder: 0,
    isPublished: true,
    save: async function () {
      return this;
    },
  };

  t.mock.method(Service, 'create', async (payload: Record<string, unknown>) => ({
    _id: serviceId,
    ...payload,
  }));
  t.mock.method(Service, 'findById', async () => storedDoc);
  t.mock.method(Service, 'findByIdAndDelete', async () => storedDoc);

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. Create with valid PNG image via multipart/form-data
    const form = new FormData();
    form.append('title', JSON.stringify({ en: 'Corporate Law' }));
    form.append('description', JSON.stringify({ en: 'Business advisory' }));
    form.append('image', new Blob([Buffer.from('fake-png-bytes')], { type: 'image/png' }), 'icon.png');

    const createRes = await fetch(`${baseUrl}/api/v1/admin/services`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: form,
    });
    assert.equal(createRes.status, 201);
    const createJson = (await createRes.json()) as {
      success: boolean;
      data: { service: { image?: { storageKey: string } } };
    };
    assert.equal(createJson.success, true);
    assert.equal(
      createJson.data.service.image?.storageKey,
      '00000000-0000-4000-8000-000000000001.png',
    );

    // 2. Reject invalid upload file type (.exe)
    const badForm = new FormData();
    badForm.append('title', JSON.stringify({ en: 'Bad Upload' }));
    badForm.append('description', JSON.stringify({ en: 'Should fail' }));
    badForm.append(
      'image',
      new Blob([Buffer.from('MZ')], { type: 'application/x-msdownload' }),
      'malware.exe',
    );
    const badRes = await fetch(`${baseUrl}/api/v1/admin/services`, {
      method: 'POST',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: badForm,
    });
    assert.equal(badRes.status, 400);

    // 3. Update replacing existing image -> deletes old image
    const updateForm = new FormData();
    updateForm.append('title', JSON.stringify({ en: 'Corporate Law Updated' }));
    updateForm.append('image', new Blob([Buffer.from('new-png')], { type: 'image/png' }), 'new.png');

    const updateRes = await fetch(`${baseUrl}/api/v1/admin/services/${serviceId.toString()}`, {
      method: 'PATCH',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
      body: updateForm,
    });
    assert.equal(updateRes.status, 200);
    assert.ok(deletedKeys.includes('00000000-0000-4000-8000-000000000001.png'));

    // 4. Delete service -> deletes current image
    const delRes = await fetch(`${baseUrl}/api/v1/admin/services/${serviceId.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(delRes.status, 200);
    assert.ok(deletedKeys.includes('00000000-0000-4000-8000-000000000002.png'));
  });

  // 5. Invalid ObjectId rejected
  await assert.rejects(
    () => servicesService.deleteService('not-a-valid-id'),
    (err: unknown) => (err as { statusCode?: number }).statusCode === 400,
  );
});
