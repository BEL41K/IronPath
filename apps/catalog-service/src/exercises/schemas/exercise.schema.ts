import {
  EQUIPMENT,
  type Equipment,
  EXERCISE_TYPES,
  type ExerciseType,
  MUSCLE_GROUPS,
  type MuscleGroup,
} from '@ironpath/shared';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

@Schema({ collection: 'exercises', timestamps: true })
export class ExerciseEntity {
  /** Stable key of a system exercise used by the idempotent seed; absent for custom exercises. */
  @Prop({ type: String })
  slug?: string;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, enum: MUSCLE_GROUPS })
  muscleGroup!: MuscleGroup;

  @Prop({ type: [String], enum: MUSCLE_GROUPS, default: [] })
  secondaryMuscles!: MuscleGroup[];

  @Prop({ type: String, required: true, enum: EQUIPMENT })
  equipment!: Equipment;

  @Prop({ type: String, required: true, enum: EXERCISE_TYPES })
  type!: ExerciseType;

  @Prop({ type: String })
  instructions?: string;

  /** null for system exercises. */
  @Prop({ type: String, default: null })
  ownerId!: string | null;
}

export type ExerciseDocument = HydratedDocument<ExerciseEntity>;
export const ExerciseSchema = SchemaFactory.createForClass(ExerciseEntity);

ExerciseSchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { slug: { $type: 'string' } } });
ExerciseSchema.index({ name: 1 });
ExerciseSchema.index({ muscleGroup: 1 });
ExerciseSchema.index({ ownerId: 1 });
