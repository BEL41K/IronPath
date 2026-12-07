import { FITNESS_GOALS, type FitnessGoal } from '@ironpath/shared';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

@Schema({ collection: 'users', timestamps: true })
export class UserEntity {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, required: true })
  passwordHash!: string;

  @Prop({ type: String, required: true, trim: true })
  displayName!: string;

  @Prop({ type: Number })
  heightCm?: number;

  @Prop({ type: Number })
  weightKg?: number;

  @Prop({ type: String, enum: FITNESS_GOALS })
  goal?: FitnessGoal;

  createdAt!: Date;
  updatedAt!: Date;
}

export type UserDocument = HydratedDocument<UserEntity>;
export const UserSchema = SchemaFactory.createForClass(UserEntity);
