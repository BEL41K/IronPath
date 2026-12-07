import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, type Types } from 'mongoose';
import { type OutboxEntity, OutboxSchema } from '../../outbox/schemas/outbox.schema';

@Schema()
export class WorkoutSetEntity {
  _id!: Types.ObjectId;

  @Prop({ type: Number, required: true })
  reps!: number;

  @Prop({ type: Number, required: true })
  weightKg!: number;

  @Prop({ type: Boolean, required: true })
  completed!: boolean;

  @Prop({ type: Number, default: null })
  rpe!: number | null;
}
const WorkoutSetSchema = SchemaFactory.createForClass(WorkoutSetEntity);

@Schema({ _id: false })
export class SessionExerciseEntity {
  @Prop({ type: String, required: true })
  exerciseId!: string;

  @Prop({ type: Number, required: true })
  order!: number;

  @Prop({ type: Number, required: true })
  restSeconds!: number;

  @Prop({ type: [WorkoutSetSchema], default: [] })
  sets!: WorkoutSetEntity[];
}
const SessionExerciseSchema = SchemaFactory.createForClass(SessionExerciseEntity);

@Schema({ collection: 'sessions', timestamps: true, versionKey: false })
export class SessionEntity {
  @Prop({ type: String, required: true })
  userId!: string;

  @Prop({ type: String, required: true })
  name!: string;

  @Prop({ type: String, default: null })
  planId!: string | null;

  @Prop({ type: String, default: null })
  scheduledWorkoutId!: string | null;

  @Prop({ type: String, required: true, enum: ['IN_PROGRESS', 'COMPLETED'] })
  status!: 'IN_PROGRESS' | 'COMPLETED';

  @Prop({ type: Date, required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  finishedAt!: Date | null;

  @Prop({ type: Number, default: null })
  durationSec!: number | null;

  @Prop({ type: String, default: null })
  notes!: string | null;

  @Prop({ type: [SessionExerciseSchema], default: [] })
  exercises!: SessionExerciseEntity[];

  /** Optimistic concurrency token, incremented on every save. */
  @Prop({ type: Number, default: 0 })
  version!: number;

  /** WorkoutCompleted waiting for the relay; written in the same update as status COMPLETED. */
  @Prop({ type: OutboxSchema, default: null })
  outbox!: OutboxEntity | null;
}

export type SessionDocument = HydratedDocument<SessionEntity>;
export const SessionSchema = SchemaFactory.createForClass(SessionEntity);

// НФТ-05: at most one active workout per user.
SessionSchema.index(
  { userId: 1 },
  { name: 'one_active_session_per_user', unique: true, partialFilterExpression: { status: 'IN_PROGRESS' } },
);
SessionSchema.index({ userId: 1, startedAt: -1 });
SessionSchema.index({ 'outbox.published': 1 });
SessionSchema.index({ userId: 1, status: 1, 'exercises.exerciseId': 1, startedAt: -1 });
