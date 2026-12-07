import { GraphQLScalarType } from 'graphql';
import { LocalDateResolver } from 'graphql-scalars';

/**
 * SDL `scalar Date` = calendar day "YYYY-MM-DD". The graphql-scalars instance is named "LocalDate";
 * passing it as-is would rename the type in the executable schema while the federated SDL still says
 * "Date", so the gateway's operations fail with `Unknown type "Date"`.
 */
export const DateScalar = new GraphQLScalarType({ ...LocalDateResolver.toConfig(), name: 'Date' });
