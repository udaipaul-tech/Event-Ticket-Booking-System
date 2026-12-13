import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { UserRepository, toPublicUser } from '../repositories/userRepository.js';
import { AppError, type AuthTokenPayload, type PublicUser, type UserRole } from '../types/domain.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  private readonly jwtSecret: string;

  constructor(
    private readonly userRepository: UserRepository,
    jwtSecret?: string
  ) {
    this.jwtSecret = jwtSecret || process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
  }

  async hasAdminAccount(): Promise<boolean> {
    return (await this.userRepository.countAdmins()) > 0;
  }

  async register(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    adminCode?: unknown;
  }): Promise<{ token: string; user: PublicUser }> {
    const { name, email, password } = this.validateRegistrationFields(input);

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    let role: UserRole = 'user';
    const configuredAdminCode = process.env.ADMIN_SETUP_CODE?.trim();
    const providedAdminCode =
      typeof input.adminCode === 'string' ? input.adminCode.trim() : '';

    if (providedAdminCode !== '') {
      if (!configuredAdminCode) {
        throw new AppError(
          'Administrator setup code registration is not enabled on this server.',
          403
        );
      }
      const a = Buffer.from(providedAdminCode);
      const b = Buffer.from(configuredAdminCode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        role = 'admin';
      } else {
        throw new AppError('Invalid administrator setup code.', 403);
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await this.userRepository.create({ name, email, passwordHash, role });
    const publicUser = toPublicUser(created);
    const token = this.signToken(publicUser);

    return { token, user: publicUser };
  }

  async setupInitialAdmin(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  }): Promise<{ token: string; user: PublicUser }> {
    if (await this.hasAdminAccount()) {
      throw new AppError('An administrator account has already been configured.', 403);
    }

    const { name, email, password } = this.validateRegistrationFields(input);

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'admin',
    });

    const publicUser = toPublicUser(created);
    const token = this.signToken(publicUser);
    return { token, user: publicUser };
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<{ token: string; user: PublicUser }> {
    if (typeof input.email !== 'string' || typeof input.password !== 'string') {
      throw new AppError('Email and password are required.', 400);
    }

    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const publicUser = toPublicUser(user);
    const token = this.signToken(publicUser);
    return { token, user: publicUser };
  }

  async getUserById(id: number): Promise<PublicUser> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return toPublicUser(user);
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as unknown as AuthTokenPayload;
      if (!decoded || typeof decoded.sub !== 'number') {
        throw new AppError('Invalid authentication token.', 401);
      }
      return decoded;
    } catch {
      throw new AppError('Invalid or expired authentication token.', 401);
    }
  }

  private signToken(user: PublicUser): string {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }

  private validateRegistrationFields(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  }): { name: string; email: string; password: string } {
    if (typeof input.name !== 'string' || input.name.trim().length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (typeof input.email !== 'string' || !EMAIL_PATTERN.test(input.email.trim())) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    return {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
    };
  }
}
