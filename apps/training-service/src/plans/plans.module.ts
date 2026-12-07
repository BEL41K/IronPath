import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlanExerciseResolver, PlansResolver } from './plans.resolver';
import { PlansRepository } from './plans.repository';
import { PlansService } from './plans.service';
import { PlanEntity, PlanSchema } from './schemas/plan.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: PlanEntity.name, schema: PlanSchema }])],
  providers: [PlansRepository, PlansService, PlansResolver, PlanExerciseResolver],
  exports: [PlansService],
})
export class PlansModule {}
