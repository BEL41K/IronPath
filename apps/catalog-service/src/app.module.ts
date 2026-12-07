import { join } from 'node:path';
import { mongoUri } from '@ironpath/shared';
import { HealthModule } from '@ironpath/shared/nest';
import { ApolloFederationDriver, type ApolloFederationDriverConfig } from '@nestjs/apollo';
import { type DynamicModule, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { type Connection } from 'mongoose';
import { type CatalogConfig, DB_NAME } from './config';
import { createExerciseLoader } from './exercises/exercise.loader';
import { ExercisesModule } from './exercises/exercises.module';
import { ExercisesRepository } from './exercises/exercises.repository';

@Module({})
export class AppModule {
  static register(config: CatalogConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        MongooseModule.forRoot(mongoUri(config), { dbName: DB_NAME }),
        GraphQLModule.forRootAsync<ApolloFederationDriverConfig>({
          driver: ApolloFederationDriver,
          imports: [ExercisesModule],
          inject: [ExercisesRepository],
          useFactory: (exercises: ExercisesRepository) => ({
            typePaths: [join(__dirname, 'graphql/*.graphql')],
            // A fresh DataLoader per request batches _entities lookups into one $in query.
            context: ({ req }: { req: unknown }) => ({
              req,
              exerciseLoader: createExerciseLoader(exercises),
            }),
          }),
        }),
        HealthModule.register({
          inject: [getConnectionToken()],
          check: (connection: Connection) => () => connection.readyState === 1,
        }),
        ExercisesModule,
      ],
    };
  }
}
