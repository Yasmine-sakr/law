import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { registerSchema, loginSchema } from '../src/modules/auth/auth.validation';
import { requireRole } from '../src/middlewares/auth';
import { AppError } from '../src/utils/AppError';

test('hashPassword hashes and verifyPassword validates correctly', async () => {
  const hash = await hashPassword('StrongPass123!');
  assert.notEqual(hash, 'StrongPass123!');
  assert.equal(await verifyPassword('StrongPass123!', hash), true);
  assert.equal(await verifyPassword('WrongPass123!', hash), false);
});

test('registerSchema enforces password match and rejects injected role field', () => {
  const valid = registerSchema.safeParse({
    fullName: 'Sara Ali',
    username: 'Sara_Ali',
    email: 'SARA@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.username, 'sara_ali');
    assert.equal(valid.data.email, 'sara@example.com');
  }

  const mismatch = registerSchema.safeParse({
    fullName: 'Sara Ali',
    username: 'sara_ali',
    email: 'sara@example.com',
    password: 'Password123',
    confirmPassword: 'Password456',
  });
  assert.equal(mismatch.success, false);

  const injectedRole = registerSchema.safeParse({
    fullName: 'Sara Ali',
    username: 'sara_ali',
    email: 'sara@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
    role: 'admin',
  });
  assert.equal(injectedRole.success, false);
});

test('loginSchema validates identifier and password', () => {
  const valid = loginSchema.safeParse({ identifier: 'sara@example.com', password: 'secret' });
  assert.equal(valid.success, true);

  const empty = loginSchema.safeParse({ identifier: '', password: '' });
  assert.equal(empty.success, false);
});

test('requireRole enforces RBAC permissions', () => {
  const adminOnly = requireRole('admin');

  // Unauthenticated
  let capturedErr: unknown;
  adminOnly({} as Request, {} as Response, (err?: unknown) => {
    capturedErr = err;
  });
  assert.ok(capturedErr instanceof AppError);
  assert.equal(capturedErr.statusCode, 401);

  // Student attempting admin route
  capturedErr = undefined;
  adminOnly(
    {
      user: {
        id: '1',
        fullName: 'Student',
        username: 'student1',
        email: 's@example.com',
        role: 'student',
        approvalStatus: 'approved',
        isActive: true,
      },
    } as Request,
    {} as Response,
    (err?: unknown) => {
      capturedErr = err;
    },
  );
  assert.ok(capturedErr instanceof AppError);
  assert.equal(capturedErr.statusCode, 403);

  // Admin allowed
  capturedErr = undefined;
  adminOnly(
    {
      user: {
        id: '2',
        fullName: 'Admin',
        username: 'admin1',
        email: 'a@example.com',
        role: 'admin',
        approvalStatus: 'approved',
        isActive: true,
      },
    } as Request,
    {} as Response,
    (err?: unknown) => {
      capturedErr = err;
    },
  );
  assert.equal(capturedErr, undefined);
});
