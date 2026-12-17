import mongoose from 'mongoose';
import { Course } from '../../models/Course';
import { Enrollment, type IEnrollment } from '../../models/Enrollment';
import { User } from '../../models/User';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type {
  CreateEnrollmentInput,
  ListEnrollmentsQuery,
  UpdateEnrollmentInput,
} from './enrollments.validation';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

export async function enrollStudentInCourse(
  adminId: string,
  input: CreateEnrollmentInput,
): Promise<IEnrollment> {
  assertValidObjectId(input.studentId, 'student');
  assertValidObjectId(input.courseId, 'course');

  const student = await User.findOne({ _id: input.studentId, role: 'student' });
  if (!student) {
    throw new AppError('Student not found.', 404, 'NOT_FOUND');
  }

  if (student.approvalStatus !== 'approved' || !student.isActive) {
    throw new AppError(
      'Only approved and active students can be enrolled in courses.',
      400,
      'STUDENT_NOT_ELIGIBLE',
    );
  }

  const courseExists = await Course.exists({ _id: input.courseId });
  if (!courseExists) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }

  const existing = await Enrollment.findOne({
    studentId: input.studentId,
    courseId: input.courseId,
  });

  if (existing) {
    if (existing.status === 'active') {
      throw new AppError(
        'Student is already actively enrolled in this course.',
        409,
        'DUPLICATE_ENROLLMENT',
      );
    }

    // Re-activate a previously revoked enrollment cleanly
    existing.status = 'active';
    existing.enrolledBy = new mongoose.Types.ObjectId(adminId);
    existing.enrolledAt = new Date();
    if (input.notes !== undefined) {
      existing.notes = input.notes;
    }
    await existing.save();
    return existing;
  }

  try {
    return await Enrollment.create({
      studentId: new mongoose.Types.ObjectId(input.studentId),
      courseId: new mongoose.Types.ObjectId(input.courseId),
      status: 'active',
      enrolledBy: new mongoose.Types.ObjectId(adminId),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      enrolledAt: new Date(),
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(
        'Student is already enrolled in this course.',
        409,
        'DUPLICATE_ENROLLMENT',
      );
    }
    throw error;
  }
}

export async function listAdminEnrollments(query: ListEnrollmentsQuery): Promise<IEnrollment[]> {
  const filter: Record<string, unknown> = {};

  if (query.studentId) filter.studentId = query.studentId;
  if (query.courseId) filter.courseId = query.courseId;
  if (query.status) filter.status = query.status;

  const enrollments = await Enrollment.find(filter)
    .populate('studentId', 'fullName username email approvalStatus isActive')
    .populate('courseId', 'title slug pricingType isPublished')
    .populate('enrolledBy', 'fullName username')
    .sort({ enrolledAt: -1, createdAt: -1 });

  if (!query.search || query.search.length === 0) {
    return enrollments;
  }

  const term = query.search.toLowerCase();
  return enrollments.filter((item) => {
    const student = item.studentId as unknown as {
      fullName?: string;
      username?: string;
      email?: string;
    };
    const course = item.courseId as unknown as {
      title?: { ar?: string; en?: string };
      slug?: string;
    };

    const haystack = [
      student?.fullName,
      student?.username,
      student?.email,
      course?.title?.ar,
      course?.title?.en,
      course?.slug,
      item.notes,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return haystack.includes(term);
  });
}

export async function listStudentEnrollments(studentId: string): Promise<IEnrollment[]> {
  assertValidObjectId(studentId, 'student');
  const studentExists = await User.exists({ _id: studentId, role: 'student' });
  if (!studentExists) {
    throw new AppError('Student not found.', 404, 'NOT_FOUND');
  }

  return Enrollment.find({ studentId })
    .populate('courseId', 'title slug pricingType isPublished')
    .populate('enrolledBy', 'fullName username')
    .sort({ enrolledAt: -1, createdAt: -1 });
}

export async function getAdminEnrollmentById(id: string): Promise<IEnrollment> {
  assertValidObjectId(id, 'enrollment');

  const enrollment = await Enrollment.findById(id)
    .populate('studentId', 'fullName username email approvalStatus isActive')
    .populate('courseId', 'title slug pricingType isPublished')
    .populate('enrolledBy', 'fullName username');

  if (!enrollment) {
    throw new AppError('Enrollment not found.', 404, 'NOT_FOUND');
  }

  return enrollment;
}

export async function updateEnrollment(
  id: string,
  input: UpdateEnrollmentInput,
): Promise<IEnrollment> {
  assertValidObjectId(id, 'enrollment');

  const enrollment = await Enrollment.findById(id);
  if (!enrollment) {
    throw new AppError('Enrollment not found.', 404, 'NOT_FOUND');
  }

  if (input.status !== undefined) enrollment.status = input.status;
  if (input.notes !== undefined) enrollment.notes = input.notes;

  await enrollment.save();
  return enrollment;
}
