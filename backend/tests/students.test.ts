import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { User } from '../src/models/User';
import { signAccessToken } from '../src/utils/jwt';
import {
  listStudentsQuerySchema,
  updateStudentActivationSchema,
  updateStudentApprovalSchema,
} from '../src/modules/students/students.validation';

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

test('Student management Zod schemas validate query filters, approval, and activation', () => {
  assert.equal(
    listStudentsQuerySchema.safeParse({
      approvalStatus: 'pending',
      isActive: 'true',
      search: 'ahmed',
    }).success,
    true,
  );
  assert.equal(
    listStudentsQuerySchema.safeParse({ approvalStatus: 'invalid' }).success,
    false,
  );

  assert.equal(
    updateStudentApprovalSchema.safeParse({ approvalStatus: 'approved' }).success,
    true,
  );
  assert.equal(
    updateStudentApprovalSchema.safeParse({ approvalStatus: 'pending' }).success,
    false,
  );

  assert.equal(
    updateStudentActivationSchema.safeParse({ isActive: false }).success,
    true,
  );
  assert.equal(
    updateStudentActivationSchema.safeParse({ isActive: 'false' }).success,
    false,
  );
});

test('Admin students endpoints reject unauthenticated (401) and student (403) requests', async (t) => {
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
    const unauth = await fetch(`${baseUrl}/api/v1/admin/students`);
    assert.equal(unauth.status, 401);

    const forbidden = await fetch(`${baseUrl}/api/v1/admin/students`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(forbidden.status, 403);
  });
});

test('Admin students list/search, get details, approve/reject, and activate/deactivate', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  let capturedFilter: Record<string, unknown> | undefined;

  t.mock.method(User, 'findById', async () => ({
    _id: adminId,
    fullName: 'Admin User',
    username: 'admin_u',
    email: 'admin@example.com',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
  }));

  const studentDoc = {
    _id: studentId,
    fullName: 'Mona Adel',
    username: 'mona_adel',
    email: 'mona@example.com',
    role: 'student',
    approvalStatus: 'pending' as 'pending' | 'approved' | 'rejected',
    isActive: true,
    approvedBy: undefined as mongoose.Types.ObjectId | undefined,
    approvedAt: undefined as Date | undefined,
    save: async function () {
      return this;
    },
  };

  t.mock.method(User, 'find', (filter: Record<string, unknown>) => {
    capturedFilter = filter;
    return {
      sort: async () => [studentDoc],
    };
  });

  t.mock.method(User, 'findOne', async (filter: { _id?: string; role?: string }) => {
    if (filter._id === studentId.toString() && filter.role === 'student') {
      return studentDoc;
    }
    return null;
  });

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });

  await withTestServer(async (baseUrl) => {
    // 1. List with search & filters (always scopes to role: 'student')
    const listRes = await fetch(
      `${baseUrl}/api/v1/admin/students?approvalStatus=pending&isActive=true&search=mona`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(listRes.status, 200);
    assert.equal(capturedFilter?.role, 'student');
    assert.equal(capturedFilter?.approvalStatus, 'pending');
    assert.equal(capturedFilter?.isActive, true);
    assert.ok(Array.isArray(capturedFilter?.$or));

    // 2. Get student details + 404 for non-student/missing ID
    const getRes = await fetch(`${baseUrl}/api/v1/admin/students/${studentId.toString()}`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(getRes.status, 200);

    const missingRes = await fetch(
      `${baseUrl}/api/v1/admin/students/${new mongoose.Types.ObjectId().toString()}`,
      { headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` } },
    );
    assert.equal(missingRes.status, 404);

    // 3. Approve student
    const approveRes = await fetch(
      `${baseUrl}/api/v1/admin/students/${studentId.toString()}/approval`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ approvalStatus: 'approved' }),
      },
    );
    assert.equal(approveRes.status, 200);
    assert.equal(studentDoc.approvalStatus, 'approved');
    assert.equal(studentDoc.approvedBy?.toString(), adminId.toString());
    assert.ok(studentDoc.approvedAt instanceof Date);

    // 4. Deactivate & Reactivate student
    const deactivateRes = await fetch(
      `${baseUrl}/api/v1/admin/students/${studentId.toString()}/activation`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ isActive: false }),
      },
    );
    assert.equal(deactivateRes.status, 200);
    assert.equal(studentDoc.isActive, false);

    // 5. Reject student
    const rejectRes = await fetch(
      `${baseUrl}/api/v1/admin/students/${studentId.toString()}/approval`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `${env.COOKIE_NAME}=${adminToken}`,
        },
        body: JSON.stringify({ approvalStatus: 'rejected' }),
      },
    );
    assert.equal(rejectRes.status, 200);
    assert.equal(studentDoc.approvalStatus, 'rejected');

    // 6. Invalid ObjectId -> 400
    const badIdRes = await fetch(`${baseUrl}/api/v1/admin/students/not-an-id`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(badIdRes.status, 400);
  });
});
