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
RecordEventSchema.index({ userId: 1, sessionId: 1 });
