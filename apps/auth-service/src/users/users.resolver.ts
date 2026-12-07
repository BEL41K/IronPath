import { type AuthUser } from '@ironpath/shared';
import { AuthenticatedGuard, CurrentUserId, OptionalUser } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver, ResolveReference } from '@nestjs/graphql';
import { type User } from './domain/user';
import { type AuthPayload, UsersService } from './users.service';

/** Controller layer: maps GraphQL operations to the service, no business logic here. */
@Resolver('User')
export class UsersResolver {
  constructor(private readonly users: UsersService) {}

  @Query('me')
  me(@OptionalUser() caller: AuthUser | null): Promise<User | null> | null {
    return caller ? this.users.findById(caller.id) : null;
  }

  @Mutation('register')
  register(@Args('input') input: unknown): Promise<AuthPayload> {
    return this.users.register(input);
  }

  @Mutation('login')
  login(@Args('input') input: unknown): Promise<AuthPayload> {
    return this.users.login(input);
  }

  @Mutation('updateProfile')
  @UseGuards(AuthenticatedGuard)
  updateProfile(@CurrentUserId() userId: string, @Args('input') input: unknown): Promise<User> {
    return this.users.updateProfile(userId, input);
  }

  @ResolveReference()
  resolveReference(reference: { id: string }): Promise<User | null> {
    return this.users.findById(reference.id);
  }
}
