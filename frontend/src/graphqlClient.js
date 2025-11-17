import { ApolloClient, InMemoryCache, split, HttpLink } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';

const HTTP_URL =
  process.env.REACT_APP_GRAPHQL_HTTP || 'http://localhost:4000/graphql';
const WS_URL =
  process.env.REACT_APP_GRAPHQL_WS || 'ws://localhost:4000/graphql';

const httpLink = new HttpLink({ uri: HTTP_URL });

const wsLink = new GraphQLWsLink(createClient({ url: WS_URL }));

const splitLink = split(
  ({ query }) => {
    const def = getMainDefinition(query);
    return (
      def.kind === 'OperationDefinition' && def.operation === 'subscription'
    );
  },
  wsLink,
  httpLink
);

export const client = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache(),
});
