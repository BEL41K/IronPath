// @types/graphql-depth-limit pins graphql@14 as a dependency, so a local declaration is used instead.
declare module 'graphql-depth-limit' {
  import { type ValidationContext, type ASTVisitor } from 'graphql';

  interface Options {
    ignore?: (string | RegExp | ((queryDepths: unknown) => boolean))[];
  }

  export default function depthLimit(
    maxDepth: number,
    options?: Options,
    callback?: (depths: Record<string, number>) => void,
  ): (context: ValidationContext) => ASTVisitor;
}
