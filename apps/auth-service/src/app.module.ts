import { join } from 'node:path';
import { mongoUri } from '@ironpath/shared';
import { HealthModule } from '@ironpath/shared/nest';
import { ApolloFederationDriver, type ApolloFederationDriverConfig } from '@nestjs/apollo';
import { type DynamicModule, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { DateTimeResolver } from 'graphql-scalars';
import { type Connection } from 'mongoose';
import { AUTH_CONFIG, type AuthConfig, DB_NAME } from './config';
import { UsersModule } from './users/users.module';

@Module({})
export class AppModule {
  static register(config: AuthConfig): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        MongooseModule.forRoot(mongoUri(config), { dbName: DB_NAME }),
        GraphQLModule.forRoot<ApolloFederationDriverConfig>({
          driver: ApolloFederationDriver,
          typePaths: [join(__dirname, 'graphql/*.graphql')],
          resolvers: { DateTime: DateTimeResolver },
          context: ({ req }: { req: unknown }) => ({ req }),
        }),
        HealthModule.register({
          inject: [getConnectionToken()],
          check: (connection: Connection) => () => connection.readyState === 1,
        }),
        UsersModule,
      ],
      providers: [{ provide: AUTH_CONFIG, useValue: config }],
      exports: [AUTH_CONFIG],
    };
  }
}
