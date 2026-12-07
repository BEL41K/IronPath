import { type CanActivate, createParamDecorator, type ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { type AuthUser, readAuthUser } from '../auth-headers';
import { unauthenticated } from '../errors';

interface RequestLike {
  headers: Record<string, string | string[] | undefined>;
}

function userFromContext(context: ExecutionContext): AuthUser | null {
  const gqlContext = GqlExecutionContext.create(context).getContext<{ req?: RequestLike }>();
  return gqlContext.req ? readAuthUser(gqlContext.req.headers) : null;
}

/** Resolver guard: the request must carry an identity set by the gateway. */
@Injectable()
export class AuthenticatedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!userFromContext(context)) throw unauthenticated();
    return true;
  }
}

/** Injects the caller's user id; throws UNAUTHENTICATED for anonymous requests. */
export const CurrentUserId = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const user = userFromContext(context);
  if (!user) throw unauthenticated();
  return user.id;
});

/** Injects the caller's identity or null for anonymous requests (public operations). */
export const OptionalUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | null => userFromContext(context),
);
