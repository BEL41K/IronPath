import { type GraphQLDataSourceProcessOptions, RemoteGraphQLDataSource } from '@apollo/gateway';
import { USER_EMAIL_HEADER, USER_ID_HEADER } from '@ironpath/shared';
import { type GatewayContext } from './jwt-context';

/**
 * Propagates the verified identity to subgraphs. Client-supplied x-user-* headers are always removed
 * first, so a forged header can never reach a subgraph (НФТ-03).
 */
export class AuthenticatedDataSource extends RemoteGraphQLDataSource<GatewayContext> {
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
