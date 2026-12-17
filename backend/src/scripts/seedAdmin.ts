import { env } from '../config/env';
import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/User';
import { hashPassword } from '../utils/password';

export interface SeedAdminInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export type SeedAdminResult = 'created' | 'admin_exists' | 'identifier_conflict';

/**
 * Safely seeds the initial admin account.
 * Exits without changes if any admin already exists or if the email/username is taken.
 */
export async function seedInitialAdmin(input: SeedAdminInput): Promise<SeedAdminResult> {
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();

  const existingAdmin = await User.exists({ role: 'admin' });
  if (existingAdmin) {
    console.log('[Seed] An admin account already exists. No changes made.');
    return 'admin_exists';
  }

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    console.log('[Seed] An account with this email or username already exists. No changes made.');
    return 'identifier_conflict';
  }

  const passwordHash = await hashPassword(input.password);
  const admin = await User.create({
    fullName: input.fullName.trim(),
    username,
    email,
    passwordHash,
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
  });

  console.log(`[Seed] Admin account created successfully: ${admin.email} (${admin.username})`);
  return 'created';
}

async function runSeedCli(): Promise<void> {
  const fullName = env.ADMIN_SEED_FULL_NAME;
  const username = env.ADMIN_SEED_USERNAME;
  const email = env.ADMIN_SEED_EMAIL;
  const password = env.ADMIN_SEED_PASSWORD;

  if (!fullName || !username || !email || !password) {
    console.error(
      '[Seed] Missing ADMIN_SEED_FULL_NAME, ADMIN_SEED_USERNAME, ADMIN_SEED_EMAIL, or ADMIN_SEED_PASSWORD in .env',
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('[Seed] ADMIN_SEED_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[Seed] Cannot seed admin without a valid MONGODB_URI.');
    process.exit(1);
  }

  try {
    await seedInitialAdmin({ fullName, username, email, password });
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  void runSeedCli();
}
