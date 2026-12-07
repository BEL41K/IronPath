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
import { DB_NAME, STATS_CONFIG, type StatsConfig } from './config';
import { StatsModule } from './stats/stats.module';

@Module({})
export class AppModule {
  static register(config: StatsConfig): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        MongooseModule.forRoot(mongoUri(config), { dbName: DB_NAME }),
        GraphQLModule.forRoot<ApolloFederationDriverConfig>({
          driver: ApolloFederationDriver,
          typePaths: [join(__dirname, 'graphql/*.graphql')],
          resolvers: { DateTime: DateTimeResolver, Date: DateScalar },
          context: ({ req }: { req: unknown }) => ({ req }),
        }),
        HealthModule.register({
          inject: [getConnectionToken()],
          check: (connection: Connection) => () => connection.readyState === 1,
        }),
        StatsModule,
      ],
      providers: [{ provide: STATS_CONFIG, useValue: config }],
      exports: [STATS_CONFIG],
    };
  }
}
