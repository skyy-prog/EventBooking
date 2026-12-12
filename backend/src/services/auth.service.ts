import bcrypt from 'bcrypt';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import type { LoginInput, RegisterInput } from '../validators/auth.validators';

const SALT_ROUNDS = 10;
// Compared against when the email is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

export async function register({ name, email, password }: RegisterInput) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create({ name, email, passwordHash });
    return {
      user: user.toJSON(),
      token: signToken({ id: user.id, role: user.role }),
    };
  } catch (error) {
    // 11000 = the unique index on email rejected a duplicate.
    if ((error as { code?: number }).code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'That email is already registered');
    }
    throw error;
  }
}

export async function login({ email, password }: LoginInput) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(
    password,
    user?.passwordHash ?? DUMMY_HASH,
  );

  // One message for both cases, so nobody can discover which emails exist.
  if (!user || !passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }

  return { user: user.toJSON(), token: signToken({ id: user.id, role: user.role }) };
}
