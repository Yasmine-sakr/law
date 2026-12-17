import mongoose from 'mongoose';
import { User, type IUser } from '../../models/User';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type {
  ListStudentsQuery,
  UpdateStudentActivationInput,
  UpdateStudentApprovalInput,
} from './students.validation';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listAdminStudents(query: ListStudentsQuery): Promise<IUser[]> {
  const filter: Record<string, unknown> = { role: 'student' };

  if (query.approvalStatus) {
    filter.approvalStatus = query.approvalStatus;
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }

  if (query.search && query.search.length > 0) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ fullName: pattern }, { username: pattern }, { email: pattern }];
  }

  return User.find(filter).sort({ createdAt: -1 });
}

export async function getAdminStudentById(id: string): Promise<IUser> {
  assertValidObjectId(id, 'student');

  const student = await User.findOne({ _id: id, role: 'student' });
  if (!student) {
    throw new AppError('Student not found.', 404, 'NOT_FOUND');
  }

  return student;
}

export async function updateStudentApproval(
  id: string,
  adminId: string,
  input: UpdateStudentApprovalInput,
): Promise<IUser> {
  const student = await getAdminStudentById(id);

  student.approvalStatus = input.approvalStatus;
  student.approvedBy = new mongoose.Types.ObjectId(adminId);
  student.approvedAt = new Date();

  await student.save();
  return student;
}

export async function updateStudentActivation(
  id: string,
  input: UpdateStudentActivationInput,
): Promise<IUser> {
  const student = await getAdminStudentById(id);

  student.isActive = input.isActive;
  await student.save();
  return student;
}
