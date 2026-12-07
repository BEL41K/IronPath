/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  fragment UserFields on User {\n    id\n    email\n    displayName\n    heightCm\n    weightKg\n    goal\n    createdAt\n  }\n": typeof types.UserFieldsFragmentDoc,
    "\n  query Me {\n    me {\n      ...UserFields\n    }\n  }\n": typeof types.MeDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n": typeof types.LoginDocument,
    "\n  mutation Register($input: RegisterInput!) {\n    register(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n": typeof types.RegisterDocument,
    "\n  mutation UpdateProfile($input: UpdateProfileInput!) {\n    updateProfile(input: $input) {\n      ...UserFields\n    }\n  }\n": typeof types.UpdateProfileDocument,
    "\n  fragment ExerciseFields on Exercise {\n    id\n    name\n    muscleGroup\n    secondaryMuscles\n    equipment\n    type\n    instructions\n    isCustom\n  }\n": typeof types.ExerciseFieldsFragmentDoc,
    "\n  query Exercises($filter: ExerciseFilter) {\n    exercises(filter: $filter) {\n      ...ExerciseFields\n    }\n  }\n": typeof types.ExercisesDocument,
    "\n  mutation CreateCustomExercise($input: CreateExerciseInput!) {\n    createCustomExercise(input: $input) {\n      ...ExerciseFields\n    }\n  }\n": typeof types.CreateCustomExerciseDocument,
    "\n  mutation DeleteCustomExercise($id: ID!) {\n    deleteCustomExercise(id: $id)\n  }\n": typeof types.DeleteCustomExerciseDocument,
    "\n  query Dashboard($from: Date!, $to: Date!) {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n    activityCalendar(days: 182) {\n      date\n      workouts\n      volumeKg\n    }\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n": typeof types.DashboardDocument,
    "\n  query Progress {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    weeklySummaries(weeks: 12) {\n      weekStart\n      workouts\n      totalVolumeKg\n      totalSets\n      durationMin\n    }\n    muscleDistribution(days: 30) {\n      muscleGroup\n      volumeKg\n      sets\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n        muscleGroup\n      }\n    }\n  }\n": typeof types.ProgressDocument,
    "\n  query ExerciseProgress($exerciseId: ID!, $days: Int) {\n    exerciseProgress(exerciseId: $exerciseId, days: $days) {\n      date\n      maxWeightKg\n      estimated1RmKg\n      volumeKg\n    }\n  }\n": typeof types.ExerciseProgressDocument,
    "\n  query PersonalRecords {\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n  }\n": typeof types.PersonalRecordsDocument,
    "\n  fragment PlanFields on WorkoutPlan {\n    id\n    name\n    description\n    color\n    createdAt\n    updatedAt\n    exercises {\n      order\n      targetSets\n      targetReps\n      targetWeightKg\n      restSeconds\n      notes\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n    }\n  }\n": typeof types.PlanFieldsFragmentDoc,
    "\n  query MyPlans {\n    myPlans {\n      ...PlanFields\n    }\n  }\n": typeof types.MyPlansDocument,
    "\n  query Plan($id: ID!) {\n    plan(id: $id) {\n      ...PlanFields\n    }\n  }\n": typeof types.PlanDocument,
    "\n  mutation CreatePlan($input: PlanInput!) {\n    createPlan(input: $input) {\n      ...PlanFields\n    }\n  }\n": typeof types.CreatePlanDocument,
    "\n  mutation UpdatePlan($id: ID!, $input: PlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      ...PlanFields\n    }\n  }\n": typeof types.UpdatePlanDocument,
    "\n  mutation DeletePlan($id: ID!) {\n    deletePlan(id: $id)\n  }\n": typeof types.DeletePlanDocument,
    "\n  mutation DuplicatePlan($id: ID!) {\n    duplicatePlan(id: $id) {\n      ...PlanFields\n    }\n  }\n": typeof types.DuplicatePlanDocument,
    "\n  query MySchedule($from: Date!, $to: Date!) {\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      sessionId\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n": typeof types.MyScheduleDocument,
    "\n  mutation SchedulePlan($planId: ID!, $date: Date!) {\n    schedulePlan(planId: $planId, date: $date) {\n      id\n      date\n      status\n    }\n  }\n": typeof types.SchedulePlanDocument,
    "\n  mutation Unschedule($id: ID!) {\n    unschedule(id: $id)\n  }\n": typeof types.UnscheduleDocument,
    "\n  fragment SessionFields on WorkoutSession {\n    id\n    name\n    status\n    startedAt\n    finishedAt\n    durationSec\n    notes\n    totalVolumeKg\n    totalSets\n    plan {\n      id\n      name\n      color\n    }\n    exercises {\n      order\n      restSeconds\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n      sets {\n        id\n        reps\n        weightKg\n        completed\n        rpe\n      }\n    }\n  }\n": typeof types.SessionFieldsFragmentDoc,
    "\n  query ActiveSession {\n    activeSession {\n      ...SessionFields\n    }\n  }\n": typeof types.ActiveSessionDocument,
    "\n  query Session($id: ID!) {\n    session(id: $id) {\n      ...SessionFields\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n": typeof types.SessionDocument,
    "\n  query SessionRecords($id: ID!) {\n    session(id: $id) {\n      id\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n": typeof types.SessionRecordsDocument,
    "\n  query History($limit: Int!, $offset: Int!) {\n    mySessions(limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        startedAt\n        durationSec\n        totalVolumeKg\n        totalSets\n        plan {\n          id\n          name\n          color\n        }\n        exercises {\n          exercise {\n            id\n            name\n          }\n        }\n        newRecords {\n          type\n        }\n      }\n    }\n  }\n": typeof types.HistoryDocument,
    "\n  query LastPerformance($exerciseId: ID!) {\n    lastPerformance(exerciseId: $exerciseId) {\n      sessionId\n      performedAt\n      sets {\n        id\n        reps\n        weightKg\n      }\n    }\n  }\n": typeof types.LastPerformanceDocument,
    "\n  mutation StartSession($input: StartSessionInput!) {\n    startSession(input: $input) {\n      ...SessionFields\n    }\n  }\n": typeof types.StartSessionDocument,
    "\n  mutation AddSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    addSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n": typeof types.AddSessionExerciseDocument,
    "\n  mutation RemoveSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    removeSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n": typeof types.RemoveSessionExerciseDocument,
    "\n  mutation LogSet($sessionId: ID!, $exerciseId: ID!, $input: SetInput!) {\n    logSet(sessionId: $sessionId, exerciseId: $exerciseId, input: $input) {\n      ...SessionFields\n    }\n  }\n": typeof types.LogSetDocument,
    "\n  mutation UpdateSet($sessionId: ID!, $setId: ID!, $input: SetInput!) {\n    updateSet(sessionId: $sessionId, setId: $setId, input: $input) {\n      ...SessionFields\n    }\n  }\n": typeof types.UpdateSetDocument,
    "\n  mutation DeleteSet($sessionId: ID!, $setId: ID!) {\n    deleteSet(sessionId: $sessionId, setId: $setId) {\n      ...SessionFields\n    }\n  }\n": typeof types.DeleteSetDocument,
    "\n  mutation CompleteSession($id: ID!, $notes: String) {\n    completeSession(id: $id, notes: $notes) {\n      ...SessionFields\n    }\n  }\n": typeof types.CompleteSessionDocument,
    "\n  mutation DiscardSession($id: ID!) {\n    discardSession(id: $id)\n  }\n": typeof types.DiscardSessionDocument,
    "\n  mutation LogPastWorkout($input: PastWorkoutInput!) {\n    logPastWorkout(input: $input) {\n      ...SessionFields\n    }\n  }\n": typeof types.LogPastWorkoutDocument,
    "\n  mutation DeleteSession($id: ID!) {\n    deleteSession(id: $id)\n  }\n": typeof types.DeleteSessionDocument,
};
const documents: Documents = {
    "\n  fragment UserFields on User {\n    id\n    email\n    displayName\n    heightCm\n    weightKg\n    goal\n    createdAt\n  }\n": types.UserFieldsFragmentDoc,
    "\n  query Me {\n    me {\n      ...UserFields\n    }\n  }\n": types.MeDocument,
    "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n": types.LoginDocument,
    "\n  mutation Register($input: RegisterInput!) {\n    register(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n": types.RegisterDocument,
    "\n  mutation UpdateProfile($input: UpdateProfileInput!) {\n    updateProfile(input: $input) {\n      ...UserFields\n    }\n  }\n": types.UpdateProfileDocument,
    "\n  fragment ExerciseFields on Exercise {\n    id\n    name\n    muscleGroup\n    secondaryMuscles\n    equipment\n    type\n    instructions\n    isCustom\n  }\n": types.ExerciseFieldsFragmentDoc,
    "\n  query Exercises($filter: ExerciseFilter) {\n    exercises(filter: $filter) {\n      ...ExerciseFields\n    }\n  }\n": types.ExercisesDocument,
    "\n  mutation CreateCustomExercise($input: CreateExerciseInput!) {\n    createCustomExercise(input: $input) {\n      ...ExerciseFields\n    }\n  }\n": types.CreateCustomExerciseDocument,
    "\n  mutation DeleteCustomExercise($id: ID!) {\n    deleteCustomExercise(id: $id)\n  }\n": types.DeleteCustomExerciseDocument,
    "\n  query Dashboard($from: Date!, $to: Date!) {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n    activityCalendar(days: 182) {\n      date\n      workouts\n      volumeKg\n    }\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n": types.DashboardDocument,
    "\n  query Progress {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    weeklySummaries(weeks: 12) {\n      weekStart\n      workouts\n      totalVolumeKg\n      totalSets\n      durationMin\n    }\n    muscleDistribution(days: 30) {\n      muscleGroup\n      volumeKg\n      sets\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n        muscleGroup\n      }\n    }\n  }\n": types.ProgressDocument,
    "\n  query ExerciseProgress($exerciseId: ID!, $days: Int) {\n    exerciseProgress(exerciseId: $exerciseId, days: $days) {\n      date\n      maxWeightKg\n      estimated1RmKg\n      volumeKg\n    }\n  }\n": types.ExerciseProgressDocument,
    "\n  query PersonalRecords {\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n  }\n": types.PersonalRecordsDocument,
    "\n  fragment PlanFields on WorkoutPlan {\n    id\n    name\n    description\n    color\n    createdAt\n    updatedAt\n    exercises {\n      order\n      targetSets\n      targetReps\n      targetWeightKg\n      restSeconds\n      notes\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n    }\n  }\n": types.PlanFieldsFragmentDoc,
    "\n  query MyPlans {\n    myPlans {\n      ...PlanFields\n    }\n  }\n": types.MyPlansDocument,
    "\n  query Plan($id: ID!) {\n    plan(id: $id) {\n      ...PlanFields\n    }\n  }\n": types.PlanDocument,
    "\n  mutation CreatePlan($input: PlanInput!) {\n    createPlan(input: $input) {\n      ...PlanFields\n    }\n  }\n": types.CreatePlanDocument,
    "\n  mutation UpdatePlan($id: ID!, $input: PlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      ...PlanFields\n    }\n  }\n": types.UpdatePlanDocument,
    "\n  mutation DeletePlan($id: ID!) {\n    deletePlan(id: $id)\n  }\n": types.DeletePlanDocument,
    "\n  mutation DuplicatePlan($id: ID!) {\n    duplicatePlan(id: $id) {\n      ...PlanFields\n    }\n  }\n": types.DuplicatePlanDocument,
    "\n  query MySchedule($from: Date!, $to: Date!) {\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      sessionId\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n": types.MyScheduleDocument,
    "\n  mutation SchedulePlan($planId: ID!, $date: Date!) {\n    schedulePlan(planId: $planId, date: $date) {\n      id\n      date\n      status\n    }\n  }\n": types.SchedulePlanDocument,
    "\n  mutation Unschedule($id: ID!) {\n    unschedule(id: $id)\n  }\n": types.UnscheduleDocument,
    "\n  fragment SessionFields on WorkoutSession {\n    id\n    name\n    status\n    startedAt\n    finishedAt\n    durationSec\n    notes\n    totalVolumeKg\n    totalSets\n    plan {\n      id\n      name\n      color\n    }\n    exercises {\n      order\n      restSeconds\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n      sets {\n        id\n        reps\n        weightKg\n        completed\n        rpe\n      }\n    }\n  }\n": types.SessionFieldsFragmentDoc,
    "\n  query ActiveSession {\n    activeSession {\n      ...SessionFields\n    }\n  }\n": types.ActiveSessionDocument,
    "\n  query Session($id: ID!) {\n    session(id: $id) {\n      ...SessionFields\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n": types.SessionDocument,
    "\n  query SessionRecords($id: ID!) {\n    session(id: $id) {\n      id\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n": types.SessionRecordsDocument,
    "\n  query History($limit: Int!, $offset: Int!) {\n    mySessions(limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        startedAt\n        durationSec\n        totalVolumeKg\n        totalSets\n        plan {\n          id\n          name\n          color\n        }\n        exercises {\n          exercise {\n            id\n            name\n          }\n        }\n        newRecords {\n          type\n        }\n      }\n    }\n  }\n": types.HistoryDocument,
    "\n  query LastPerformance($exerciseId: ID!) {\n    lastPerformance(exerciseId: $exerciseId) {\n      sessionId\n      performedAt\n      sets {\n        id\n        reps\n        weightKg\n      }\n    }\n  }\n": types.LastPerformanceDocument,
    "\n  mutation StartSession($input: StartSessionInput!) {\n    startSession(input: $input) {\n      ...SessionFields\n    }\n  }\n": types.StartSessionDocument,
    "\n  mutation AddSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    addSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n": types.AddSessionExerciseDocument,
    "\n  mutation RemoveSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    removeSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n": types.RemoveSessionExerciseDocument,
    "\n  mutation LogSet($sessionId: ID!, $exerciseId: ID!, $input: SetInput!) {\n    logSet(sessionId: $sessionId, exerciseId: $exerciseId, input: $input) {\n      ...SessionFields\n    }\n  }\n": types.LogSetDocument,
    "\n  mutation UpdateSet($sessionId: ID!, $setId: ID!, $input: SetInput!) {\n    updateSet(sessionId: $sessionId, setId: $setId, input: $input) {\n      ...SessionFields\n    }\n  }\n": types.UpdateSetDocument,
    "\n  mutation DeleteSet($sessionId: ID!, $setId: ID!) {\n    deleteSet(sessionId: $sessionId, setId: $setId) {\n      ...SessionFields\n    }\n  }\n": types.DeleteSetDocument,
    "\n  mutation CompleteSession($id: ID!, $notes: String) {\n    completeSession(id: $id, notes: $notes) {\n      ...SessionFields\n    }\n  }\n": types.CompleteSessionDocument,
    "\n  mutation DiscardSession($id: ID!) {\n    discardSession(id: $id)\n  }\n": types.DiscardSessionDocument,
    "\n  mutation LogPastWorkout($input: PastWorkoutInput!) {\n    logPastWorkout(input: $input) {\n      ...SessionFields\n    }\n  }\n": types.LogPastWorkoutDocument,
    "\n  mutation DeleteSession($id: ID!) {\n    deleteSession(id: $id)\n  }\n": types.DeleteSessionDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment UserFields on User {\n    id\n    email\n    displayName\n    heightCm\n    weightKg\n    goal\n    createdAt\n  }\n"): (typeof documents)["\n  fragment UserFields on User {\n    id\n    email\n    displayName\n    heightCm\n    weightKg\n    goal\n    createdAt\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Me {\n    me {\n      ...UserFields\n    }\n  }\n"): (typeof documents)["\n  query Me {\n    me {\n      ...UserFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation Login($input: LoginInput!) {\n    login(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Register($input: RegisterInput!) {\n    register(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation Register($input: RegisterInput!) {\n    register(input: $input) {\n      accessToken\n      user {\n        ...UserFields\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateProfile($input: UpdateProfileInput!) {\n    updateProfile(input: $input) {\n      ...UserFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateProfile($input: UpdateProfileInput!) {\n    updateProfile(input: $input) {\n      ...UserFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ExerciseFields on Exercise {\n    id\n    name\n    muscleGroup\n    secondaryMuscles\n    equipment\n    type\n    instructions\n    isCustom\n  }\n"): (typeof documents)["\n  fragment ExerciseFields on Exercise {\n    id\n    name\n    muscleGroup\n    secondaryMuscles\n    equipment\n    type\n    instructions\n    isCustom\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Exercises($filter: ExerciseFilter) {\n    exercises(filter: $filter) {\n      ...ExerciseFields\n    }\n  }\n"): (typeof documents)["\n  query Exercises($filter: ExerciseFilter) {\n    exercises(filter: $filter) {\n      ...ExerciseFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateCustomExercise($input: CreateExerciseInput!) {\n    createCustomExercise(input: $input) {\n      ...ExerciseFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreateCustomExercise($input: CreateExerciseInput!) {\n    createCustomExercise(input: $input) {\n      ...ExerciseFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteCustomExercise($id: ID!) {\n    deleteCustomExercise(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteCustomExercise($id: ID!) {\n    deleteCustomExercise(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Dashboard($from: Date!, $to: Date!) {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n    activityCalendar(days: 182) {\n      date\n      workouts\n      volumeKg\n    }\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Dashboard($from: Date!, $to: Date!) {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n    activityCalendar(days: 182) {\n      date\n      workouts\n      volumeKg\n    }\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Progress {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    weeklySummaries(weeks: 12) {\n      weekStart\n      workouts\n      totalVolumeKg\n      totalSets\n      durationMin\n    }\n    muscleDistribution(days: 30) {\n      muscleGroup\n      volumeKg\n      sets\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n        muscleGroup\n      }\n    }\n  }\n"): (typeof documents)["\n  query Progress {\n    statsOverview {\n      totalWorkouts\n      totalVolumeKg\n      currentStreakWeeks\n      longestStreakWeeks\n      thisWeek {\n        weekStart\n        workouts\n        totalVolumeKg\n        totalSets\n        durationMin\n      }\n    }\n    weeklySummaries(weeks: 12) {\n      weekStart\n      workouts\n      totalVolumeKg\n      totalSets\n      durationMin\n    }\n    muscleDistribution(days: 30) {\n      muscleGroup\n      volumeKg\n      sets\n    }\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n        muscleGroup\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ExerciseProgress($exerciseId: ID!, $days: Int) {\n    exerciseProgress(exerciseId: $exerciseId, days: $days) {\n      date\n      maxWeightKg\n      estimated1RmKg\n      volumeKg\n    }\n  }\n"): (typeof documents)["\n  query ExerciseProgress($exerciseId: ID!, $days: Int) {\n    exerciseProgress(exerciseId: $exerciseId, days: $days) {\n      date\n      maxWeightKg\n      estimated1RmKg\n      volumeKg\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PersonalRecords {\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query PersonalRecords {\n    personalRecords {\n      type\n      value\n      reps\n      achievedAt\n      sessionId\n      exercise {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment PlanFields on WorkoutPlan {\n    id\n    name\n    description\n    color\n    createdAt\n    updatedAt\n    exercises {\n      order\n      targetSets\n      targetReps\n      targetWeightKg\n      restSeconds\n      notes\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n    }\n  }\n"): (typeof documents)["\n  fragment PlanFields on WorkoutPlan {\n    id\n    name\n    description\n    color\n    createdAt\n    updatedAt\n    exercises {\n      order\n      targetSets\n      targetReps\n      targetWeightKg\n      restSeconds\n      notes\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyPlans {\n    myPlans {\n      ...PlanFields\n    }\n  }\n"): (typeof documents)["\n  query MyPlans {\n    myPlans {\n      ...PlanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Plan($id: ID!) {\n    plan(id: $id) {\n      ...PlanFields\n    }\n  }\n"): (typeof documents)["\n  query Plan($id: ID!) {\n    plan(id: $id) {\n      ...PlanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreatePlan($input: PlanInput!) {\n    createPlan(input: $input) {\n      ...PlanFields\n    }\n  }\n"): (typeof documents)["\n  mutation CreatePlan($input: PlanInput!) {\n    createPlan(input: $input) {\n      ...PlanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdatePlan($id: ID!, $input: PlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      ...PlanFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdatePlan($id: ID!, $input: PlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      ...PlanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeletePlan($id: ID!) {\n    deletePlan(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeletePlan($id: ID!) {\n    deletePlan(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DuplicatePlan($id: ID!) {\n    duplicatePlan(id: $id) {\n      ...PlanFields\n    }\n  }\n"): (typeof documents)["\n  mutation DuplicatePlan($id: ID!) {\n    duplicatePlan(id: $id) {\n      ...PlanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MySchedule($from: Date!, $to: Date!) {\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      sessionId\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query MySchedule($from: Date!, $to: Date!) {\n    mySchedule(from: $from, to: $to) {\n      id\n      date\n      status\n      sessionId\n      plan {\n        id\n        name\n        color\n        exercises {\n          order\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SchedulePlan($planId: ID!, $date: Date!) {\n    schedulePlan(planId: $planId, date: $date) {\n      id\n      date\n      status\n    }\n  }\n"): (typeof documents)["\n  mutation SchedulePlan($planId: ID!, $date: Date!) {\n    schedulePlan(planId: $planId, date: $date) {\n      id\n      date\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation Unschedule($id: ID!) {\n    unschedule(id: $id)\n  }\n"): (typeof documents)["\n  mutation Unschedule($id: ID!) {\n    unschedule(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment SessionFields on WorkoutSession {\n    id\n    name\n    status\n    startedAt\n    finishedAt\n    durationSec\n    notes\n    totalVolumeKg\n    totalSets\n    plan {\n      id\n      name\n      color\n    }\n    exercises {\n      order\n      restSeconds\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n      sets {\n        id\n        reps\n        weightKg\n        completed\n        rpe\n      }\n    }\n  }\n"): (typeof documents)["\n  fragment SessionFields on WorkoutSession {\n    id\n    name\n    status\n    startedAt\n    finishedAt\n    durationSec\n    notes\n    totalVolumeKg\n    totalSets\n    plan {\n      id\n      name\n      color\n    }\n    exercises {\n      order\n      restSeconds\n      exercise {\n        id\n        name\n        muscleGroup\n        equipment\n        type\n      }\n      sets {\n        id\n        reps\n        weightKg\n        completed\n        rpe\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ActiveSession {\n    activeSession {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  query ActiveSession {\n    activeSession {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Session($id: ID!) {\n    session(id: $id) {\n      ...SessionFields\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Session($id: ID!) {\n    session(id: $id) {\n      ...SessionFields\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SessionRecords($id: ID!) {\n    session(id: $id) {\n      id\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query SessionRecords($id: ID!) {\n    session(id: $id) {\n      id\n      newRecords {\n        type\n        value\n        reps\n        achievedAt\n        exercise {\n          id\n          name\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query History($limit: Int!, $offset: Int!) {\n    mySessions(limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        startedAt\n        durationSec\n        totalVolumeKg\n        totalSets\n        plan {\n          id\n          name\n          color\n        }\n        exercises {\n          exercise {\n            id\n            name\n          }\n        }\n        newRecords {\n          type\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query History($limit: Int!, $offset: Int!) {\n    mySessions(limit: $limit, offset: $offset) {\n      total\n      items {\n        id\n        name\n        startedAt\n        durationSec\n        totalVolumeKg\n        totalSets\n        plan {\n          id\n          name\n          color\n        }\n        exercises {\n          exercise {\n            id\n            name\n          }\n        }\n        newRecords {\n          type\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query LastPerformance($exerciseId: ID!) {\n    lastPerformance(exerciseId: $exerciseId) {\n      sessionId\n      performedAt\n      sets {\n        id\n        reps\n        weightKg\n      }\n    }\n  }\n"): (typeof documents)["\n  query LastPerformance($exerciseId: ID!) {\n    lastPerformance(exerciseId: $exerciseId) {\n      sessionId\n      performedAt\n      sets {\n        id\n        reps\n        weightKg\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation StartSession($input: StartSessionInput!) {\n    startSession(input: $input) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation StartSession($input: StartSessionInput!) {\n    startSession(input: $input) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    addSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation AddSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    addSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RemoveSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    removeSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation RemoveSessionExercise($sessionId: ID!, $exerciseId: ID!) {\n    removeSessionExercise(sessionId: $sessionId, exerciseId: $exerciseId) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation LogSet($sessionId: ID!, $exerciseId: ID!, $input: SetInput!) {\n    logSet(sessionId: $sessionId, exerciseId: $exerciseId, input: $input) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation LogSet($sessionId: ID!, $exerciseId: ID!, $input: SetInput!) {\n    logSet(sessionId: $sessionId, exerciseId: $exerciseId, input: $input) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateSet($sessionId: ID!, $setId: ID!, $input: SetInput!) {\n    updateSet(sessionId: $sessionId, setId: $setId, input: $input) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateSet($sessionId: ID!, $setId: ID!, $input: SetInput!) {\n    updateSet(sessionId: $sessionId, setId: $setId, input: $input) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSet($sessionId: ID!, $setId: ID!) {\n    deleteSet(sessionId: $sessionId, setId: $setId) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation DeleteSet($sessionId: ID!, $setId: ID!) {\n    deleteSet(sessionId: $sessionId, setId: $setId) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CompleteSession($id: ID!, $notes: String) {\n    completeSession(id: $id, notes: $notes) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation CompleteSession($id: ID!, $notes: String) {\n    completeSession(id: $id, notes: $notes) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DiscardSession($id: ID!) {\n    discardSession(id: $id)\n  }\n"): (typeof documents)["\n  mutation DiscardSession($id: ID!) {\n    discardSession(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation LogPastWorkout($input: PastWorkoutInput!) {\n    logPastWorkout(input: $input) {\n      ...SessionFields\n    }\n  }\n"): (typeof documents)["\n  mutation LogPastWorkout($input: PastWorkoutInput!) {\n    logPastWorkout(input: $input) {\n      ...SessionFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteSession($id: ID!) {\n    deleteSession(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteSession($id: ID!) {\n    deleteSession(id: $id)\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;