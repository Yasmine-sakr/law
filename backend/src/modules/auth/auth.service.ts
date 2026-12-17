import { User, type IUser } from '../../models/User';
import { AppError } from '../../utils/AppError';
import { hashPassword, verifyPassword } from '../../utils/password';
import { signAccessToken } from '../../utils/jwt';
import type { LoginInput, RegisterInput } from './auth.validation';

export interface SafeUserDTO {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: IUser['role'];
  approvalStatus: IUser['approvalStatus'];
  isActive: boolean;
  createdAt: Date;
}

function toSafeUserDTO(user: IUser): SafeUserDTO {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    role: user.role,
    approvalStatus: user.approvalStatus,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function registerStudent(input: RegisterInput): Promise<SafeUserDTO> {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await User.create({
      fullName: input.fullName,
      username: input.username,
      email: input.email,
      passwordHash,
      role: 'student',
      approvalStatus: 'pending',
      isActive: true,
    });

    return toSafeUserDTO(user);
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      throw new AppError(
        'An account with this email or username already exists.',
        409,
        'DUPLICATE_ACCOUNT',
      );
    }
    throw error;
  }
}

export async function loginUser(
  input: LoginInput,
): Promise<{ user: SafeUserDTO; token: string }> {
  const normalized = input.identifier.trim().toLowerCase();

  const user = await User.findOne({
    $or: [{ email: normalized }, { username: normalized }],
  }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.role === 'student') {
    if (user.approvalStatus === 'pending') {
      throw new AppError(
        'Your account is pending administrator approval.',
        403,
        'ACCOUNT_PENDING',
      );
    }
    if (user.approvalStatus === 'rejected') {
      throw new AppError(
        'Your registration request was rejected.',
        403,
        'ACCOUNT_REJECTED',
      );
    }
  }

  if (!user.isActive) {
    throw new AppError(
      'Your account is currently inactive. Please contact the administrator.',
      403,
      'ACCOUNT_INACTIVE',
    );
  }

  const token = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
  });

  return {
    user: toSafeUserDTO(user),
    token,
  };
}
