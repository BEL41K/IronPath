import { RoutingKey } from '@ironpath/shared';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

const ROUTING_KEYS = Object.values(RoutingKey);

/** Outbox marker embedded into a session document (SPEC §6). */
@Schema({ _id: false })
export class OutboxEntity {
  @Prop({ type: String, required: true })
  eventId!: string;

  @Prop({ type: String, required: true, enum: ROUTING_KEYS })
  type!: RoutingKey;

  @Prop({ type: Boolean, required: true })
  published!: boolean;

  @Prop({ type: Number, required: true })
  attempts!: number;

  @Prop({ type: Date, required: true })
  nextAttemptAt!: Date;

  @Prop({ type: Date, default: null })
  publishedAt!: Date | null;

  @Prop({ type: String, default: null })
  lastError!: string | null;
}
export const OutboxSchema = SchemaFactory.createForClass(OutboxEntity);

/** The session is gone after deleteSession, so its WorkoutDeleted event waits in a tombstone. */
@Schema({ collection: 'outbox_tombstones', timestamps: true, versionKey: false })
export class OutboxTombstoneEntity {
  @Prop({ type: String, required: true })
  sessionId!: string;

  @Prop({ type: String, required: true })
  userId!: string;

  @Prop({ type: OutboxSchema, required: true })
  outbox!: OutboxEntity;

  createdAt!: Date;
}
export type OutboxTombstoneDocument = HydratedDocument<OutboxTombstoneEntity>;
export const OutboxTombstoneSchema = SchemaFactory.createForClass(OutboxTombstoneEntity);
OutboxTombstoneSchema.index({ 'outbox.published': 1 });
// Published tombstones are only an audit trail: Mongo removes them after 7 days.
OutboxTombstoneSchema.index(
  { 'outbox.publishedAt': 1 },
  { expireAfterSeconds: 7 * 24 * 3600, partialFilterExpression: { 'outbox.published': true } },
);
