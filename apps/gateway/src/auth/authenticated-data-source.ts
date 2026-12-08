import { type GraphQLDataSourceProcessOptions, RemoteGraphQLDataSource } from '@apollo/gateway';
import { USER_EMAIL_HEADER, USER_ID_HEADER } from '@ironpath/shared';
import { type GatewayContext } from './jwt-context';

/**
 * Upper bound for one subgraph request, introspection during composition included. Without it a request
 * routed to the IP of a pod that is already gone waits for the OS TCP timeout (~2 min).
 */
export const SUBGRAPH_TIMEOUT_MS = 10_000;

/**
 * Propagates the verified identity to subgraphs. Client-supplied x-user-* headers are always removed
 * first, so a forged header can never reach a subgraph (НФТ-03).
 */
export class AuthenticatedDataSource extends RemoteGraphQLDataSource<GatewayContext> {
  constructor(config: ConstructorParameters<typeof RemoteGraphQLDataSource<GatewayContext>>[0]) {
    super(config);
    const fetchWithoutTimeout = this.fetcher;
    this.fetcher = (url, init) =>
      fetchWithoutTimeout(url, { ...init, signal: init?.signal ?? AbortSignal.timeout(SUBGRAPH_TIMEOUT_MS) });
  }

  override willSendRequest({ request, context }: GraphQLDataSourceProcessOptions<GatewayContext>): void {
    const headers = request.http?.headers;
    if (!headers) return;
    headers.delete(USER_ID_HEADER);
    headers.delete(USER_EMAIL_HEADER);
    const user = 'user' in context ? context.user : null;
    if (user) {
      headers.set(USER_ID_HEADER, user.id);
      headers.set(USER_EMAIL_HEADER, user.email);
    }
  }
}
