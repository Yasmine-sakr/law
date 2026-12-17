import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {
  User,
  Service,
  Lawyer,
  Course,
  Lesson,
  Enrollment,
  ConsultationBooking,
} from '../src/models';

test('User model defaults, normalization, passwordHash select:false, and indexes', async () => {
  const user = new User({
    fullName: '  Ahmed Ali  ',
    username: '  Ahmed_Ali  ',
    email: '  AHMED@Example.COM  ',
    passwordHash: 'hashed_placeholder',
  });

  await user.validate();

  assert.equal(user.fullName, 'Ahmed Ali');
  assert.equal(user.username, 'ahmed_ali');
  assert.equal(user.email, 'ahmed@example.com');
  assert.equal(user.role, 'student');
  assert.equal(user.approvalStatus, 'pending');
  assert.equal(user.isActive, true);

  // passwordHash must be excluded from normal queries
  const passwordPath = User.schema.path('passwordHash');
  assert.equal(passwordPath.options.select, false);

  // Unique indexes on email and username
  const indexes = User.schema.indexes();
  const hasUniqueEmail = indexes.some(([fields, opts]) => fields.email === 1 && opts.unique === true);
  const hasUniqueUsername = indexes.some(
    ([fields, opts]) => fields.username === 1 && opts.unique === true,
  );
  assert.equal(hasUniqueEmail, true);
  assert.equal(hasUniqueUsername, true);

  // Invalid email should fail validation
  const badUser = new User({
    fullName: 'Test User',
    username: 'testuser',
    email: 'not-an-email',
    passwordHash: 'hashed_placeholder',
  });
  await assert.rejects(() => badUser.validate(), /valid email/i);
});

test('Bilingual sub-schema allows single-language fallback and rejects empty both', async () => {
  const arOnlyService = new Service({
    title: { ar: 'استشارة قانونية' },
    description: { ar: 'وصف الخدمة' },
  });
  await arOnlyService.validate();

  const enOnlyLawyer = new Lawyer({
    name: { en: 'John Doe' },
    professionalTitle: { en: 'Senior Partner' },
    bio: { en: 'Corporate law specialist.' },
    specialization: { en: 'Corporate Law' },
  });
  await enOnlyLawyer.validate();

  const emptyBothService = new Service({
    title: { ar: '  ', en: '' },
    description: { en: 'Valid description' },
  });
  await assert.rejects(() => emptyBothService.validate(), /At least one language/i);
});

test('Course model defaults to EGP currency and unique slug index', async () => {
  const course = new Course({
    title: { en: 'Commercial Law Basics' },
    slug: 'commercial-law-basics',
    description: { en: 'Introductory course' },
    pricingType: 'paid',
    price: 1500,
  });

  await course.validate();
  assert.equal(course.currency, 'EGP');
  assert.equal(course.isPublished, false);

  const indexes = Course.schema.indexes();
  const hasUniqueSlug = indexes.some(([fields, opts]) => fields.slug === 1 && opts.unique === true);
  assert.equal(hasUniqueSlug, true);
});

test('Lesson model omits isFreePreview and enforces order >= 1', async () => {
  assert.equal(Lesson.schema.path('isFreePreview'), undefined);

  const invalidLesson = new Lesson({
    courseId: new mongoose.Types.ObjectId(),
    title: { en: 'Lesson 1' },
    order: 0,
  });
  await assert.rejects(() => invalidLesson.validate(), /at least 1/i);
});

test('Enrollment model enforces unique (studentId, courseId) index and active default', async () => {
  const enrollment = new Enrollment({
    studentId: new mongoose.Types.ObjectId(),
    courseId: new mongoose.Types.ObjectId(),
    enrolledBy: new mongoose.Types.ObjectId(),
  });
  await enrollment.validate();
  assert.equal(enrollment.status, 'active');

  const indexes = Enrollment.schema.indexes();
  const hasUniqueCompound = indexes.some(
    ([fields, opts]) =>
      fields.studentId === 1 && fields.courseId === 1 && opts.unique === true,
  );
  assert.equal(hasUniqueCompound, true);
});

test('ConsultationBooking model defaults status to pending', async () => {
  const booking = new ConsultationBooking({
    fullName: 'Sara Hassan',
    phone: '+201000000000',
    email: 'SARA@Example.com',
    consultationType: 'Corporate',
    preferredDate: '2026-12-20',
    preferredTime: '14:00',
    description: 'Need contract review.',
  });
  await booking.validate();
  assert.equal(booking.status, 'pending');
  assert.equal(booking.email, 'sara@example.com');
});
