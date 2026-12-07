import {
  EXERCISE_TYPES,
  type ExerciseType,
  MUSCLE_GROUPS,
  type MuscleGroup,
  RECORD_TYPES,
  type RecordType,
} from '@ironpath/shared';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** Read model (SPEC §5.4): one fact per completed workout, built from WorkoutCompleted events. */
@Schema({ _id: false })
export class FactSet {
  @Prop({ type: Number, required: true }) reps!: number;
  @Prop({ type: Number, required: true }) weightKg!: number;
}

@Schema({ _id: false })
export class FactExercise {
  @Prop({ type: String, required: true }) exerciseId!: string;
  @Prop({ type: String, required: true }) exerciseName!: string;
  @Prop({ type: String, required: true, enum: MUSCLE_GROUPS }) muscleGroup!: MuscleGroup;
  @Prop({ type: String, required: true, enum: EXERCISE_TYPES }) type!: ExerciseType;
  @Prop({ type: [SchemaFactory.createForClass(FactSet)], default: [] }) sets!: FactSet[];
}

@Schema({ collection: 'workout_facts', timestamps: true })
export class WorkoutFactEntity {
  @Prop({ type: String, required: true, unique: true }) sessionId!: string;
  @Prop({ type: String, required: true }) userId!: string;
  @Prop({ type: Date, required: true }) performedAt!: Date;
  @Prop({ type: Number, required: true }) durationSec!: number;
  @Prop({ type: [SchemaFactory.createForClass(FactExercise)], default: [] }) exercises!: FactExercise[];
  @Prop({ type: Number, required: true }) totalVolumeKg!: number;
  @Prop({ type: Number, required: true }) totalSets!: number;
}
export const WorkoutFactSchema = SchemaFactory.createForClass(WorkoutFactEntity);
WorkoutFactSchema.index({ userId: 1, performedAt: -1 });
WorkoutFactSchema.index({ userId: 1, 'exercises.exerciseId': 1, performedAt: -1 });

/** Current best per user, exercise and record type. */
@Schema({ collection: 'personal_records', timestamps: true })
export class PersonalRecordEntity {
  @Prop({ type: String, required: true }) userId!: string;
  @Prop({ type: String, required: true }) exerciseId!: string;
  @Prop({ type: String, required: true, enum: RECORD_TYPES }) type!: RecordType;
  @Prop({ type: Number, required: true }) value!: number;
  @Prop({ type: Number, default: null }) reps!: number | null;
  @Prop({ type: String, required: true }) sessionId!: string;
  @Prop({ type: Date, required: true }) achievedAt!: Date;
}
export const PersonalRecordSchema = SchemaFactory.createForClass(PersonalRecordEntity);
PersonalRecordSchema.index({ userId: 1, exerciseId: 1, type: 1 }, { unique: true });

/** History of achievements; WorkoutSession.newRecords is resolved from it. */
@Schema({ collection: 'record_events', timestamps: true })
export class RecordEventEntity {
  @Prop({ type: String, required: true }) userId!: string;
  @Prop({ type: String, required: true }) exerciseId!: string;
  @Prop({ type: String, required: true, enum: RECORD_TYPES }) type!: RecordType;
  @Prop({ type: Number, required: true }) value!: number;
  @Prop({ type: Number, default: null }) reps!: number | null;
  @Prop({ type: String, required: true }) sessionId!: string;
  @Prop({ type: Date, required: true }) achievedAt!: Date;
}
export const RecordEventSchema = SchemaFactory.createForClass(RecordEventEntity);
RecordEventSchema.index({ userId: 1, sessionId: 1, exerciseId: 1, type: 1 }, { unique: true });

const THIRTY_DAYS_SEC = 30 * 24 * 3600;

/** Idempotent consumer (SPEC §6): ids of applied events, kept for 30 days. */
@Schema({ collection: 'processed_events', versionKey: false })
export class ProcessedEventEntity {
  @Prop({ type: String, required: true }) eventId!: string;
  @Prop({ type: String, required: true }) type!: string;
  @Prop({ type: Date, required: true }) processedAt!: Date;
}
export const ProcessedEventSchema = SchemaFactory.createForClass(ProcessedEventEntity);
ProcessedEventSchema.index({ eventId: 1 }, { unique: true });
ProcessedEventSchema.index({ processedAt: 1 }, { expireAfterSeconds: THIRTY_DAYS_SEC });

/**
 * Sessions already deleted in training. Guards against a WorkoutCompleted that arrives after the
 * WorkoutDeleted of the same session (two relay instances, retries): such a fact must not reappear.
 */
@Schema({ collection: 'deleted_sessions', versionKey: false })
export class DeletedSessionEntity {
  @Prop({ type: String, required: true }) sessionId!: string;
  @Prop({ type: Date, required: true }) deletedAt!: Date;
}
export const DeletedSessionSchema = SchemaFactory.createForClass(DeletedSessionEntity);
DeletedSessionSchema.index({ sessionId: 1 }, { unique: true });
DeletedSessionSchema.index({ deletedAt: 1 }, { expireAfterSeconds: THIRTY_DAYS_SEC });
