import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module';
import { SessionEntity, SessionSchema } from '../sessions/schemas/session.schema';
import { EventPublisher } from './event-publisher';
import { OutboxRelay } from './outbox.relay';
import { OutboxRepository } from './outbox.repository';
import { OutboxTombstoneEntity, OutboxTombstoneSchema } from './schemas/outbox.schema';

@Module({
  imports: [
    CatalogModule,
    MongooseModule.forFeature([
      { name: SessionEntity.name, schema: SessionSchema },
      { name: OutboxTombstoneEntity.name, schema: OutboxTombstoneSchema },
    ]),
  ],
  providers: [OutboxRepository, EventPublisher, OutboxRelay],
  exports: [OutboxRepository, OutboxRelay],
})
export class OutboxModule {}
