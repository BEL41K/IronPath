import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OutboxModule } from '../outbox/outbox.module';
import { PlansModule } from '../plans/plans.module';
import { ScheduleModule } from '../schedule/schedule.module';
import { SessionEntity, SessionSchema } from './schemas/session.schema';
import { SessionExerciseResolver, SessionsResolver } from './sessions.resolver';
import { SessionsRepository } from './sessions.repository';
import { SessionsService } from './sessions.service';

@Module({
  imports: [
    OutboxModule,
    PlansModule,
    ScheduleModule,
    MongooseModule.forFeature([{ name: SessionEntity.name, schema: SessionSchema }]),
  ],
  providers: [SessionsRepository, SessionsService, SessionsResolver, SessionExerciseResolver],
})
export class SessionsModule {}
