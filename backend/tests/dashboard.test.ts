import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { ConsultationBooking } from '../src/models/ConsultationBooking';
import { Course } from '../src/models/Course';
import { Enrollment } from '../src/models/Enrollment';
import { Lawyer } from '../src/models/Lawyer';
import { Service } from '../src/models/Service';
import { User } from '../src/models/User';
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

test('GET /api/v1/admin/dashboard/summary enforces admin RBAC and returns accurate counts', async (t) => {
  env.JWT_SECRET = env.JWT_SECRET || 'test_secret_key_for_unit_tests_at_least_32_chars';

  const adminId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();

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

  t.mock.method(User, 'countDocuments', async (filter: Record<string, unknown>) => {
    if (filter.approvalStatus === 'pending') return 2;
    if (filter.approvalStatus === 'approved') return 7;
    if (filter.approvalStatus === 'rejected') return 1;
    if (filter.isActive === true) return 8;
    return 10;
  });
  t.mock.method(Course, 'countDocuments', async (filter?: Record<string, unknown>) =>
    filter?.isPublished ? 3 : 5,
  );
  t.mock.method(Service, 'countDocuments', async (filter?: Record<string, unknown>) =>
    filter?.isPublished ? 4 : 4,
  );
  t.mock.method(Lawyer, 'countDocuments', async (filter?: Record<string, unknown>) =>
    filter?.isPublished ? 2 : 3,
  );
  t.mock.method(Enrollment, 'countDocuments', async (filter?: Record<string, unknown>) => {
    if (filter?.status === 'active') return 6;
    if (filter?.status === 'revoked') return 1;
    return 7;
  });
  t.mock.method(
    ConsultationBooking,
    'countDocuments',
    async (filter?: Record<string, unknown>) => {
      if (filter?.status === 'pending') return 3;
      if (filter?.status === 'reviewed') return 2;
      if (filter?.status === 'contacted') return 1;
      if (filter?.status === 'closed') return 4;
      return 10;
    },
  );

  const adminToken = signAccessToken({ sub: adminId.toString(), role: 'admin' });
  const studentToken = signAccessToken({ sub: studentId.toString(), role: 'student' });

  await withTestServer(async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/v1/admin/dashboard/summary`);
    assert.equal(unauth.status, 401);

    const asStudent = await fetch(`${baseUrl}/api/v1/admin/dashboard/summary`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${studentToken}` },
    });
    assert.equal(asStudent.status, 403);

    const res = await fetch(`${baseUrl}/api/v1/admin/dashboard/summary`, {
      headers: { Cookie: `${env.COOKIE_NAME}=${adminToken}` },
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      data: {
        summary: {
          students: { total: number; pending: number; approved: number; rejected: number; active: number };
          courses: { total: number; published: number };
          services: { total: number; published: number };
          lawyers: { total: number; published: number };
          enrollments: { total: number; active: number; revoked: number };
          consultations: { total: number; pending: number; reviewed: number; contacted: number; closed: number };
        };
      };
    };
    assert.deepEqual(json.data.summary, {
      students: { total: 10, pending: 2, approved: 7, rejected: 1, active: 8 },
      courses: { total: 5, published: 3 },
      services: { total: 4, published: 4 },
      lawyers: { total: 3, published: 2 },
      enrollments: { total: 7, active: 6, revoked: 1 },
      consultations: { total: 10, pending: 3, reviewed: 2, contacted: 1, closed: 4 },
    });
  });
});
