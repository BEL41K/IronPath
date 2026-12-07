import { graphql } from '@/generated';

export const DashboardQuery = graphql(`
  query Dashboard($from: Date!, $to: Date!) {
    statsOverview {
      totalWorkouts
      totalVolumeKg
      currentStreakWeeks
      longestStreakWeeks
      thisWeek {
        weekStart
        workouts
        totalVolumeKg
        totalSets
        durationMin
      }
    }
    personalRecords {
      type
      value
      reps
      achievedAt
      sessionId
      exercise {
        id
        name
      }
    }
    activityCalendar(days: 182) {
      date
      workouts
      volumeKg
    }
    mySchedule(from: $from, to: $to) {
      id
      date
      status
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

export const ProgressQuery = graphql(`
  query Progress {
    statsOverview {
      totalWorkouts
      totalVolumeKg
      currentStreakWeeks
      longestStreakWeeks
      thisWeek {
        weekStart
        workouts
        totalVolumeKg
        totalSets
        durationMin
      }
    }
    weeklySummaries(weeks: 12) {
      weekStart
      workouts
      totalVolumeKg
      totalSets
      durationMin
    }
    muscleDistribution(days: 30) {
      muscleGroup
      volumeKg
      sets
    }
    personalRecords {
      type
      value
      reps
      achievedAt
      sessionId
      exercise {
        id
        name
        muscleGroup
      }
    }
  }
`);

export const ExerciseProgressQuery = graphql(`
  query ExerciseProgress($exerciseId: ID!, $days: Int) {
    exerciseProgress(exerciseId: $exerciseId, days: $days) {
      date
      maxWeightKg
      estimated1RmKg
      volumeKg
    }
  }
`);

export const PersonalRecordsQuery = graphql(`
  query PersonalRecords {
    personalRecords {
      type
      value
      reps
      achievedAt
      sessionId
      exercise {
        id
        name
      }
    }
  }
`);
