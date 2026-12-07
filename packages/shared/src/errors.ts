import { GraphQLError } from 'graphql';

/** GraphQL error codes used across subgraphs (extensions.code). */
export const ErrorCode = {
  BadUserInput: 'BAD_USER_INPUT',
  Unauthenticated: 'UNAUTHENTICATED',
  Forbidden: 'FORBIDDEN',
  NotFound: 'NOT_FOUND',
  Conflict: 'CONFLICT',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

function error(code: ErrorCode, message: string, extra?: Record<string, unknown>): GraphQLError {
  return new GraphQLError(message, { extensions: { code, ...extra } });
}

export const badInput = (message: string, extra?: Record<string, unknown>) =>
  error(ErrorCode.BadUserInput, message, extra);
export const unauthenticated = (message = 'Authentication required') =>
  error(ErrorCode.Unauthenticated, message);
export const forbidden = (message = 'Forbidden') => error(ErrorCode.Forbidden, message);
/** Also used for resources owned by another user: existence is never disclosed. */
export const notFound = (entity: string) => error(ErrorCode.NotFound, `${entity} not found`);
export const conflict = (message: string) => error(ErrorCode.Conflict, message);
