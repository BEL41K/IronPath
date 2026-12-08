import { type FitnessGoal } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { type User } from './domain/user';
import { type UserDocument, UserEntity } from './schemas/user.schema';

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  displayName: string;
}

export interface ProfilePatch {
  displayName?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  goal?: FitnessGoal | null;
}

/** Repository: the only place that touches the users collection. */
@Injectable()
export class UsersRepository {
  constructor(@InjectModel(UserEntity.name) private readonly model: Model<UserEntity>) {}

  async findById(id: string): Promise<User | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findById(id).exec();
    return doc ? toUser(doc) : null;
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const doc = await this.model.findOne({ email: email.toLowerCase() }).exec();
    return doc ? { ...toUser(doc), passwordHash: doc.passwordHash } : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    return (await this.model.exists({ email: email.toLowerCase() })) !== null;
  }

  async create(data: NewUser): Promise<User> {
    const doc = await this.model.create(data);
    return toUser(doc);
  }

  async updateProfile(id: string, patch: ProfilePatch): Promise<User | null> {
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, ''> = {};
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) continue;
      if (value === null) $unset[key] = '';
      else $set[key] = value;
    }
    const doc = await this.model
      .findByIdAndUpdate(id, { $set, $unset }, { returnDocument: 'after', runValidators: true })
      .exec();
    return doc ? toUser(doc) : null;
  }
}

function toUser(doc: UserDocument): User {
  return {
    id: doc._id.toString(),
    email: doc.email,
    displayName: doc.displayName,
    heightCm: doc.heightCm ?? null,
    weightKg: doc.weightKg ?? null,
    goal: doc.goal ?? null,
    createdAt: doc.createdAt,
  };
}
