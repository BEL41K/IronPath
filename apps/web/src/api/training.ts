import { graphql } from '@/generated';

// ----- plans

export const PlanFieldsFragment = graphql(`
  fragment PlanFields on WorkoutPlan {
    id
    name
    description
    color
    createdAt
    updatedAt
    exercises {
      order
      targetSets
      targetReps
      targetWeightKg
      restSeconds
      notes
      exercise {
        id
        name
        muscleGroup
        equipment
        type
      }
    }
  }
`);

export const MyPlansQuery = graphql(`
  query MyPlans {
    myPlans {
      ...PlanFields
    }
  }
`);

export const PlanQuery = graphql(`
  query Plan($id: ID!) {
    plan(id: $id) {
      ...PlanFields
    }
  }
`);

export const CreatePlanMutation = graphql(`
  mutation CreatePlan($input: PlanInput!) {
    createPlan(input: $input) {
      ...PlanFields
    }
  }
`);

export const UpdatePlanMutation = graphql(`
  mutation UpdatePlan($id: ID!, $input: PlanInput!) {
    updatePlan(id: $id, input: $input) {
      ...PlanFields
    }
  }
`);

export const DeletePlanMutation = graphql(`
  mutation DeletePlan($id: ID!) {
    deletePlan(id: $id)
  }
`);

export const DuplicatePlanMutation = graphql(`
  mutation DuplicatePlan($id: ID!) {
    duplicatePlan(id: $id) {
      ...PlanFields
    }
  }
`);

// ----- schedule

export const ScheduleQuery = graphql(`
  query MySchedule($from: Date!, $to: Date!) {
    mySchedule(from: $from, to: $to) {
      id
      date
      status
      sessionId
      plan {
        id
        name
        color
        exercises {
          order
        }
      }
    }
  }
`);

export const SchedulePlanMutation = graphql(`
  mutation SchedulePlan($planId: ID!, $date: Date!) {
    schedulePlan(planId: $planId, date: $date) {
      id
      date
      status
    }
  }
`);

export const UnscheduleMutation = graphql(`
  mutation Unschedule($id: ID!) {
    unschedule(id: $id)
  }
`);

// ----- sessions

export const SessionFieldsFragment = graphql(`
  fragment SessionFields on WorkoutSession {
    id
    name
    status
    startedAt
    finishedAt
    durationSec
    notes
    totalVolumeKg
    totalSets
    plan {
      id
      name
      color
    }
    exercises {
      order
      restSeconds
      exercise {
        id
        name
        muscleGroup
        equipment
        type
      }
      sets {
        id
        reps
        weightKg
        completed
        rpe
      }
    }
  }
`);

export const ActiveSessionQuery = graphql(`
  query ActiveSession {
    activeSession {
      ...SessionFields
    }
  }
`);

export const SessionQuery = graphql(`
  query Session($id: ID!) {
    session(id: $id) {
      ...SessionFields
      newRecords {
        type
        value
        reps
        achievedAt
        exercise {
          id
          name
        }
      }
    }
  }
`);

/** Stats fill `newRecords` asynchronously (eventual consistency): the summary polls this. */
export const SessionRecordsQuery = graphql(`
  query SessionRecords($id: ID!) {
    session(id: $id) {
      id
      newRecords {
        type
        value
        reps
        achievedAt
        exercise {
          id
          name
        }
      }
    }
  }
`);

export const HistoryQuery = graphql(`
  query History($limit: Int!, $offset: Int!) {
    mySessions(limit: $limit, offset: $offset) {
      total
      items {
        id
        name
        startedAt
        durationSec
        totalVolumeKg
        totalSets
        plan {
          id
          name
          color
        }
        exercises {
          exercise {
            id
            name
          }
        }
        newRecords {
          type
        }
      }
    }
  }
`);

export const LastPerformanceQuery = graphql(`
  query LastPerformance($exerciseId: ID!) {
    lastPerformance(exerciseId: $exerciseId) {
      sessionId
      performedAt
      sets {
        id
        reps
        weightKg
      }
    }
  }
`);

export const StartSessionMutation = graphql(`
  mutation StartSession($input: StartSessionInput!) {
    startSession(input: $input) {
      ...SessionFields
    }
  }
`);

export const AddSessionExerciseMutation = graphql(`
  mutation AddSessionExercise($sessionId: ID!, $exerciseId: ID!) {
    addSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {
      ...SessionFields
    }
  }
`);

export const RemoveSessionExerciseMutation = graphql(`
  mutation RemoveSessionExercise($sessionId: ID!, $exerciseId: ID!) {
    removeSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {
      ...SessionFields
    }
  }
`);

export const LogSetMutation = graphql(`
  mutation LogSet($sessionId: ID!, $exerciseId: ID!, $input: SetInput!) {
    logSet(sessionId: $sessionId, exerciseId: $exerciseId, input: $input) {
      ...SessionFields
    }
  }
`);

export const UpdateSetMutation = graphql(`
  mutation UpdateSet($sessionId: ID!, $setId: ID!, $input: SetInput!) {
    updateSet(sessionId: $sessionId, setId: $setId, input: $input) {
      ...SessionFields
    }
  }
`);

export const DeleteSetMutation = graphql(`
  mutation DeleteSet($sessionId: ID!, $setId: ID!) {
    deleteSet(sessionId: $sessionId, setId: $setId) {
      ...SessionFields
    }
  }
`);

export const CompleteSessionMutation = graphql(`
  mutation CompleteSession($id: ID!, $notes: String) {
    completeSession(id: $id, notes: $notes) {
      ...SessionFields
    }
  }
`);

export const DiscardSessionMutation = graphql(`
  mutation DiscardSession($id: ID!) {
    discardSession(id: $id)
  }
`);

export const LogPastWorkoutMutation = graphql(`
  mutation LogPastWorkout($input: PastWorkoutInput!) {
    logPastWorkout(input: $input) {
      ...SessionFields
    }
  }
`);

export const DeleteSessionMutation = graphql(`
  mutation DeleteSession($id: ID!) {
    deleteSession(id: $id)
  }
`);
