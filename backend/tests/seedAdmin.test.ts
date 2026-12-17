import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { User } from '../src/models/User';
import { seedInitialAdmin } from '../src/scripts/seedAdmin';

test('seedInitialAdmin exits safely when an admin already exists', async (t) => {
  const existsMock = t.mock.method(User, 'exists', async () => ({
    _id: new mongoose.Types.ObjectId(),
  }));
  const findOneMock = t.mock.method(User, 'findOne', async () => null);
  const createMock = t.mock.method(User, 'create', async () => {
    throw new Error('User.create must not be called when an admin exists');
  });

  const result = await seedInitialAdmin({
    fullName: 'Second Admin',
    username: 'secondadmin',
    email: 'second@example.com',
    password: 'StrongPassword123!',
  });

  assert.equal(result, 'admin_exists');
  assert.equal(existsMock.mock.callCount(), 1);
  assert.equal(findOneMock.mock.callCount(), 0);
  assert.equal(createMock.mock.callCount(), 0);
});

test('seedInitialAdmin exits safely on duplicate email/username without privilege escalation', async (t) => {
  t.mock.method(User, 'exists', async () => null);
  t.mock.method(User, 'findOne', async () => ({
    _id: new mongoose.Types.ObjectId(),
    email: 'student@example.com',
    role: 'student',
  }));
  const createMock = t.mock.method(User, 'create', async () => {
    throw new Error('User.create must not be called on identifier conflict');
  });

  const result = await seedInitialAdmin({
    fullName: 'Duplicate User',
    username: 'student1',
    email: 'student@example.com',
    password: 'StrongPassword123!',
  });

  assert.equal(result, 'identifier_conflict');
  assert.equal(createMock.mock.callCount(), 0);
});
