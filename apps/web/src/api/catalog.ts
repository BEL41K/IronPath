import { graphql } from '@/generated';

export const ExerciseFieldsFragment = graphql(`
  fragment ExerciseFields on Exercise {
    id
    name
    muscleGroup
    secondaryMuscles
    equipment
    type
    instructions
    isCustom
  }
`);

export const ExercisesQuery = graphql(`
  query Exercises($filter: ExerciseFilter) {
    exercises(filter: $filter) {
      ...ExerciseFields
    }
  }
`);

export const CreateCustomExerciseMutation = graphql(`
  mutation CreateCustomExercise($input: CreateExerciseInput!) {
    createCustomExercise(input: $input) {
      ...ExerciseFields
    }
  }
`);

export const DeleteCustomExerciseMutation = graphql(`
  mutation DeleteCustomExercise($id: ID!) {
    deleteCustomExercise(id: $id)
  }
`);
