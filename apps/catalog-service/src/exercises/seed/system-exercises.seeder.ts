import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { ExercisesRepository } from '../exercises.repository';
import { SYSTEM_EXERCISES } from './system-exercises';

/** Seeds the system catalog on every start; safe to repeat (upsert by slug). */
@Injectable()
export class SystemExercisesSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(SystemExercisesSeeder.name);

  constructor(private readonly exercises: ExercisesRepository) {}

  async onApplicationBootstrap(): Promise<void> {
    const inserted = await this.exercises.upsertSystem(SYSTEM_EXERCISES);
    this.logger.log(`System catalog: ${SYSTEM_EXERCISES.length} exercises, ${inserted} newly inserted`);
  }
}
