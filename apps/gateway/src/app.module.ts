import { IntrospectAndCompose } from '@apollo/gateway';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { HealthModule } from '@ironpath/shared/nest';
import { ApolloGatewayDriver, type ApolloGatewayDriverConfig } from '@nestjs/apollo';
import { type DynamicModule, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import depthLimit from 'graphql-depth-limit';
import { AuthenticatedDataSource } from './auth/authenticated-data-source';
import { createContextFactory } from './auth/jwt-context';
import { GatewayState, RetryingIntrospectAndCompose } from './composition/retrying-supergraph';
import { type GatewayConfig, subgraphList } from './config';

type ServerPlugin = NonNullable<NonNullable<ApolloGatewayDriverConfig['server']>['plugins']>[number];

/**
 * Apollo Sandbox landing page on /graphql; it needs introspection (GATEWAY_INTROSPECTION). The cast bridges
 * @apollo/server's ESM declarations (seen by @nestjs/apollo) and CJS ones (seen by this CJS build):
 * the runtime object is identical.
 */
const sandboxLandingPage = ApolloServerPluginLandingPageLocalDefault({
  embed: true,
}) as unknown as ServerPlugin;

@Module({})
export class AppModule {
  static register(config: GatewayConfig): DynamicModule {
    const state = new GatewayState();
    return {
      module: AppModule,
      imports: [
        GraphQLModule.forRoot<ApolloGatewayDriverConfig>({
          driver: ApolloGatewayDriver,
          server: {
            context: createContextFactory(config.JWT_SECRET),
            validationRules: [depthLimit(config.GATEWAY_MAX_QUERY_DEPTH)],
            playground: false,
            introspection: config.GATEWAY_INTROSPECTION ?? config.NODE_ENV !== 'production',
            plugins: [sandboxLandingPage],
          },
          gateway: {
            supergraphSdl: new RetryingIntrospectAndCompose(
              () =>
                new IntrospectAndCompose({
                  subgraphs: subgraphList(config),
                  pollIntervalInMs: config.GATEWAY_POLL_INTERVAL_MS || undefined,
                }),
              state,
            ),
            buildService: ({ url }) => new AuthenticatedDataSource({ url }),
          },
        }),
        HealthModule.register({ check: () => () => state.composed }),
      ],
    };
  }
}
