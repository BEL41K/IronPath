import { type FitnessGoal } from '@ironpath/shared';

/** Public user model returned by the subgraph (never contains the password hash). */
export interface User {
  id: string;
  email: string;
  displayName: string;
  heightCm: number | null;
  weightKg: number | null;
  goal: FitnessGoal | null;
  createdAt: Date;
}
