import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

@Schema({ collection: 'schedule', timestamps: true })
export class ScheduledWorkoutEntity {
  @Prop({ type: String, required: true })
  userId!: string;

  @Prop({ type: String, required: true })
  planId!: string;

  /** "YYYY-MM-DD": string comparison equals chronological order. */
  @Prop({ type: String, required: true })
  date!: string;

  @Prop({ type: String, default: null })
  sessionId!: string | null;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;
}

export type ScheduledWorkoutDocument = HydratedDocument<ScheduledWorkoutEntity>;
export const ScheduledWorkoutSchema = SchemaFactory.createForClass(ScheduledWorkoutEntity);
ScheduledWorkoutSchema.index({ userId: 1, date: 1 });
ScheduledWorkoutSchema.index({ sessionId: 1 }, { sparse: true });
