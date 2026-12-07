import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Typed operations from the composed supergraph (docs/schema/supergraph.graphql, produced by
 * `npm run schema:dump`). Every `graphql(...)` call in src/ gets a TypedDocumentNode.
 */
const config: CodegenConfig = {
  schema: '../../docs/schema/supergraph.graphql',
  documents: ['src/**/*.{ts,tsx}', '!src/generated/**'],
  ignoreNoDocuments: false,
  generates: {
    'src/generated/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      config: {
        scalars: { Date: 'string', DateTime: 'string' },
        enumsAsTypes: true,
        useTypeImports: true,
        nonOptionalTypename: true,
        avoidOptionals: { field: true, inputValue: false, object: true, defaultValue: false },
      },
    },
  },
};

export default config;
