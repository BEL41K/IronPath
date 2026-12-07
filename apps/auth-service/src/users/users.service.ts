import { badInput, notFound, unauthenticated, validate } from '@ironpath/shared';
import { Inject, Injectable } from '@nestjs/common';
import { AUTH_CONFIG, type AuthConfig } from '../config';
import { hashPassword, verifyPassword } from './domain/password';
import { issueAccessToken } from './domain/token';
import { type User } from './domain/user';
import { loginInputSchema, registerInputSchema, updateProfileInputSchema } from './dto/auth.inputs';
import { UsersRepository } from './users.repository';

export interface AuthPayload {
  accessToken: string;
  user: User;
}

const MONGO_DUPLICATE_KEY = 11000;

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async register(rawInput: unknown): Promise<AuthPayload> {
    const input = validate(registerInputSchema, rawInput);
    if (await this.users.existsByEmail(input.email)) throw emailTaken();
    try {
      const user = await this.users.create({
        email: input.email,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
      });
      return this.payload(user);
    } catch (error) {
      // Two concurrent registrations: the unique index decides.
      if ((error as { code?: number }).code === MONGO_DUPLICATE_KEY) throw emailTaken();
      throw error;
    }
  }

  async login(rawInput: unknown): Promise<AuthPayload> {
    const input = validate(loginInputSchema, rawInput);
    const user = await this.users.findByEmailWithPassword(input.email);
    // Same error for unknown email and wrong password: do not disclose which accounts exist.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw unauthenticated('Invalid email or password');
    }
    const { passwordHash: _hash, ...publicUser } = user;
    return this.payload(publicUser);
  }

  findById(id: string): Promise<User | null> {
    return this.users.findById(id);
  }

  async updateProfile(userId: string, rawInput: unknown): Promise<User> {
    const input = validate(updateProfileInputSchema, rawInput);
    const user = await this.users.updateProfile(userId, input);
    if (!user) throw notFound('User');
    return user;
  }

  private payload(user: User): AuthPayload {
    return {
      accessToken: issueAccessToken(user, this.config.JWT_SECRET, this.config.JWT_TTL),
      user,
    };
  }
}

function emailTaken() {
  return badInput('Email is already registered', { field: 'email' });
}
