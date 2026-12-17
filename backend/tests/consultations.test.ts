import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { ConsultationBooking, type ConsultationStatus } from '../src/models/ConsultationBooking';
import { User } from '../src/models/User';
import { signAccessToken } from '../src/utils/jwt';
import {
  createPublicConsultationSchema,
  listConsultationsQuerySchema,
  updateConsultationSchema,
} from '../src/modules/consultations/consultations.validation';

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

test('Consultation Zod schemas validate public submission, query filters, and admin updates', () => {
  const validPublic = createPublicConsultationSchema.safeParse({
    fullName: '  Karim Adel  ',
    phone: '+201001234567',
    email: 'KARIM@Example.COM',
    consultationType: 'Corporate',
    preferredDate: '2026-12-25',
    preferredTime: '14:30',
    description: 'Need review of a commercial partnership contract.',
  });
  assert.equal(validPublic.success, true);
  if (validPublic.success) {
    assert.equal(validPublic.data.email, 'karim@example.com');
  }

  // Rejects injected status field on public submission
  const injectedStatus = createPublicConsultationSchema.safeParse({
    fullName: 'Karim Adel',
    phone: '+201001234567',
    email: 'karim@example.com',
    consultationType: 'Corporate',
    preferredDate: '2026-12-25',
    preferredTime: '14:30',
    description: 'Contract review.',
    status: 'closed',
  });
  assert.equal(injectedStatus.success, false);

  // Rejects invalid date/time format
  const badDate = createPublicConsultationSchema.safeParse({
    fullName: 'Karim Adel',
    phone: '+201001234567',
    email: 'karim@example.com',
    consultationType: 'Corporate',
    preferredDate: '25-12-2026',
    preferredTime: '2:30 PM',
    description: 'Contract review.',
  });
  assert.equal(badDate.success, false);

  assert.equal(
    listConsultationsQuerySchema.safeParse({ status: 'pending', page: '2', limit: '10' }).success,
    true,
  );
  assert.equal(updateConsultationSchema.safeParse({ status: 'reviewed' }).success, true);
  assert.equal(updateConsultationSchema.safeParse({}).success, false);
});

test('Admin consultations endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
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
    const unauth = await fetch(`${baseUrl}/api/v1/admin/consultations`);
    assert.equal(unauth.status, 401);

    const forbidden = await fetch(`${baseUrl}/api/v1/admin/consultations`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(forbidden.status, 403);
  });
});

test('Public consultation submission + Admin list, filter, details, and status transitions', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const bookingId = new mongoose.Types.ObjectId();

  t.mock.method(User, 'findById', async () => ({
    _id: adminId,
    fullName: 'Admin',
    username: 'admin_u',
    email: 'admin@example.com',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
  }));

  const bookingDoc = {
    _id: bookingId,
    fullName: 'Karim Adel',
    phone: '+201001234567',
    email: 'karim@example.com',
    consultationType: 'Corporate',
    preferredDate: '2026-12-25',
    preferredTime: '14:30',
    description: 'Need review of a commercial partnership contract.',
    status: 'pending' as ConsultationStatus,
    adminNotes: undefined as string | undefined,
    save: async function () {
      return this;
    },
  };

  t.mock.method(ConsultationBooking, 'create', async (payload: Record<string, unknown>) => ({
    _id: bookingId,
    ...payload,
  }));

  t.mock.method(ConsultationBooking, 'find', () => ({
    sort: () => ({
      skip: () => ({
        limit: async () => [bookingDoc],
      }),
    }),
  }));

  t.mock.method(ConsultationBooking, 'countDocuments', async () => 1);
  t.mock.method(ConsultationBooking, 'findById', async (id: string) =>
    id === bookingId.toString() ? bookingDoc : null,
  );

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. Public submission succeeds with pending status
    const submitRes = await fetch(`${baseUrl}/api/v1/public/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Karim Adel',
        phone: '+201001234567',
        email: 'KARIM@Example.COM',
        consultationType: 'Corporate',
        preferredDate: '2026-12-25',
        preferredTime: '14:30',
        description: 'Need review of a commercial partnership contract.',
      }),
    });
    assert.equal(submitRes.status, 201);
    const submitJson = (await submitRes.json()) as {
      data: { consultation: { status: string; email: string } };
    };
    assert.equal(submitJson.data.consultation.status, 'pending');
    assert.equal(submitJson.data.consultation.email, 'karim@example.com');

    // 2. Invalid public input rejected (400)
    const badRes = await fetch(`${baseUrl}/api/v1/public/consultations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'A' }),
    });
    assert.equal(badRes.status, 400);

    // 3. Admin list with filter + pagination
    const listRes = await fetch(
      `${baseUrl}/api/v1/admin/consultations?status=pending&search=Karim&page=1&limit=10`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      data: { consultations: unknown[] };
      meta: { total: number; page: number; limit: number; totalPages: number };
    };
    assert.equal(listJson.data.consultations.length, 1);
    assert.equal(listJson.meta.total, 1);

    // 4. Admin get details + 400 invalid ID
    const detailRes = await fetch(
      `${baseUrl}/api/v1/admin/consultations/${bookingId.toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(detailRes.status, 200);

    const badIdRes = await fetch(`${baseUrl}/api/v1/admin/consultations/bad-id`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(badIdRes.status, 400);

    // 5. Valid status transitions: pending -> contacted -> closed
    const contactedRes = await fetch(
      `${baseUrl}/api/v1/admin/consultations/${bookingId.toString()}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ status: 'contacted', adminNotes: 'Called client.' }),
      },
    );
    assert.equal(contactedRes.status, 200);
    assert.equal(bookingDoc.status, 'contacted');

    const closedRes = await fetch(
      `${baseUrl}/api/v1/admin/consultations/${bookingId.toString()}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ status: 'closed' }),
      },
    );
    assert.equal(closedRes.status, 200);
    assert.equal(bookingDoc.status, 'closed');

    // 6. Invalid status transition: closed -> pending rejected (400)
    const invalidTransRes = await fetch(
      `${baseUrl}/api/v1/admin/consultations/${bookingId.toString()}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ status: 'pending' }),
      },
    );
    assert.equal(invalidTransRes.status, 400);
  });
});
