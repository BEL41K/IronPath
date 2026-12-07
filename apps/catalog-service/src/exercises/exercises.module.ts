import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExercisesRepository } from './exercises.repository';
import { ExercisesResolver } from './exercises.resolver';
import { ExercisesService } from './exercises.service';
import { ExerciseEntity, ExerciseSchema } from './schemas/exercise.schema';
import { SystemExercisesSeeder } from './seed/system-exercises.seeder';

@Module({
  imports: [MongooseModule.forFeature([{ name: ExerciseEntity.name, schema: ExerciseSchema }])],
  providers: [ExercisesRepository, ExercisesService, ExercisesResolver, SystemExercisesSeeder],
  exports: [ExercisesRepository],
})
export class ExercisesModule {}
