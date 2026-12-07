import { notFound, validate } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { copyName, normalizePlanExercises, type WorkoutPlan } from './domain/plan';
import { planInputSchema } from './dto/plan.inputs';
import { type PlanData, PlansRepository } from './plans.repository';

@Injectable()
export class PlansService {
  constructor(private readonly plans: PlansRepository) {}

  myPlans(userId: string): Promise<WorkoutPlan[]> {
    return this.plans.listActive(userId);
  }

  getActive(userId: string, id: string): Promise<WorkoutPlan | null> {
    return this.plans.findActiveOwned(userId, id);
  }

  /** Any own plan including soft-deleted ones (for history/schedule references). */
  getAny(userId: string, id: string): Promise<WorkoutPlan | null> {
    return this.plans.findOwned(userId, id);
  }

  async requireActive(userId: string, id: string): Promise<WorkoutPlan> {
    const plan = await this.plans.findActiveOwned(userId, id);
    if (!plan) throw notFound('Plan');
    return plan;
  }

  create(userId: string, rawInput: unknown): Promise<WorkoutPlan> {
    return this.plans.create(userId, toPlanData(rawInput));
  }

  async update(userId: string, id: string, rawInput: unknown): Promise<WorkoutPlan> {
    const plan = await this.plans.update(userId, id, toPlanData(rawInput));
    if (!plan) throw notFound('Plan');
    return plan;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    if (!(await this.plans.softDelete(userId, id))) throw notFound('Plan');
    return true;
  }

  async duplicate(userId: string, id: string): Promise<WorkoutPlan> {
    const source = await this.requireActive(userId, id);
    return this.plans.create(userId, {
      name: copyName(source.name),
      description: source.description,
      color: source.color,
      exercises: source.exercises,
    });
  }
}

function toPlanData(rawInput: unknown): PlanData {
  const input = validate(planInputSchema, rawInput);
  return {
    name: input.name,
    description: input.description ?? null,
    color: input.color ?? null,
    exercises: normalizePlanExercises(input.exercises),
  };
}
