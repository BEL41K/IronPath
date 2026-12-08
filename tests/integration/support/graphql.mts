import { type INestApplication } from '@nestjs/common';
import request from 'supertest';

export interface GqlError {
  message: string;
  extensions?: { code?: string };
}

export interface GqlResponse<T> {
  data?: T | null;
  errors?: GqlError[];
}

/**
 * Sends a GraphQL operation straight to a subgraph. `userId` plays the role of the gateway, which sets
 * x-user-* after verifying the JWT.
 */
export async function gql<T>(
  app: INestApplication,
  query: string,
  variables: Record<string, unknown> = {},
  userId?: string,
): Promise<GqlResponse<T>> {
  const req = request(app.getHttpServer()).post('/graphql').set('content-type', 'application/json');
  if (userId) req.set('x-user-id', userId).set('x-user-email', `${userId}@it.test`);
  const res = await req.send({ query, variables });
  return res.body as GqlResponse<T>;
}

export const errorCode = (res: GqlResponse<unknown>): string | undefined => res.errors?.[0]?.extensions?.code;
