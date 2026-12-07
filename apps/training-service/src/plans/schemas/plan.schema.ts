import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class PlanExerciseEntity {
  @Prop({ type: String, required: true })
  exerciseId!: string;

  @Prop({ type: Number, required: true })
  order!: number;

  @Prop({ type: Number, required: true })
  targetSets!: number;

  @Prop({ type: Number, required: true })
  targetReps!: number;

  @Prop({ type: Number, default: null })
  targetWeightKg!: number | null;

  @Prop({ type: Number, required: true })
  restSeconds!: number;

  @Prop({ type: String, default: null })
  notes!: string | null;
}
const PlanExerciseSchema = SchemaFactory.createForClass(PlanExerciseEntity);

@Schema({ collection: 'plans', timestamps: true })
export class PlanEntity {
  @Prop({ type: String, required: true })
  userId!: string;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, default: null })
  description!: string | null;

  @Prop({ type: String, default: null })
  color!: string | null;

  @Prop({ type: [PlanExerciseSchema], default: [] })
  exercises!: PlanExerciseEntity[];

  /** Soft delete: history and schedule still reference the plan. */
  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export type PlanDocument = HydratedDocument<PlanEntity>;
export const PlanSchema = SchemaFactory.createForClass(PlanEntity);
PlanSchema.index({ userId: 1, deletedAt: 1, updatedAt: -1 });
