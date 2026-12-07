/**
 * Dumps GraphQL contracts into docs/schema (SPEC §7):
 *  - supergraph.graphql — API schema of the running gateway (introspection), input for web codegen;
 *  - <svc>.graphql — SDL of each subgraph, copied from apps/<svc>/src/graphql.
 * Usage: npm run schema:dump  (GATEWAY_URL defaults to http://localhost:4000/graphql)
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClientSchema, getIntrospectionQuery, type IntrospectionQuery, printSchema } from 'graphql';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'schema');
const gatewayUrl = process.env.GATEWAY_URL ?? 'http://localhost:4000/graphql';

const subgraphs = [
  ['auth', 'apps/auth-service/src/graphql/auth.graphql'],
  ['catalog', 'apps/catalog-service/src/graphql/catalog.graphql'],
  ['training', 'apps/training-service/src/graphql/training.graphql'],
  ['stats', 'apps/stats-service/src/graphql/stats.graphql'],
] as const;

mkdirSync(outDir, { recursive: true });
for (const [name, path] of subgraphs) {
  copyFileSync(join(root, path), join(outDir, `${name}.graphql`));
}

const response = await fetch(gatewayUrl, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'apollo-require-preflight': 'true' },
  body: JSON.stringify({ query: getIntrospectionQuery({ descriptions: true }) }),
});
const body = (await response.json()) as { data?: IntrospectionQuery; errors?: unknown[] };
if (!response.ok || !body.data) {
  console.error(`Introspection of ${gatewayUrl} failed (HTTP ${response.status})`, body.errors ?? '');
  process.exit(1);
}

const sdl = printSchema(buildClientSchema(body.data));
writeFileSync(join(outDir, 'supergraph.graphql'), `${sdl}\n`);
console.log(
  `Wrote docs/schema/supergraph.graphql (${sdl.split('\n').length} lines) and ${subgraphs.length} subgraph SDL files`,
);
