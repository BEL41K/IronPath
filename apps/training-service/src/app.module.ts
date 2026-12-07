import { join } from 'node:path';
import { mongoUri } from '@ironpath/shared';
import { HealthModule } from '@ironpath/shared/nest';
import { ApolloFederationDriver, type ApolloFederationDriverConfig } from '@nestjs/apollo';
import { type DynamicModule, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { DateTimeResolver } from 'graphql-scalars';
import { type Connection } from 'mongoose';
import { DateScalar } from './common/scalars';
import { DB_NAME, TRAINING_CONFIG, type TrainingConfig } from './config';
import { PlansModule } from './plans/plans.module';
import { ScheduleModule } from './schedule/schedule.module';
import { SessionsModule } from './sessions/sessions.module';

@Module({})
export class AppModule {
  static register(config: TrainingConfig): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        MongooseModule.forRoot(mongoUri(config), { dbName: DB_NAME }),
        GraphQLModule.forRoot<ApolloFederationDriverConfig>({
          driver: ApolloFederationDriver,
          typePaths: [join(__dirname, 'graphql/*.graphql')],
          // Date is a calendar day "YYYY-MM-DD" (no time zone shift), DateTime is an ISO instant.
          resolvers: { DateTime: DateTimeResolver, Date: DateScalar },
          context: ({ req }: { req: unknown }) => ({ req }),
        }),
        HealthModule.register({
          inject: [getConnectionToken()],
          check: (connection: Connection) => () => connection.readyState === 1,
        }),
        PlansModule,
        ScheduleModule,
        SessionsModule,
      ],
      providers: [{ provide: TRAINING_CONFIG, useValue: config }],
      exports: [TRAINING_CONFIG],
    };
  }
}
