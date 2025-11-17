const express = require('express');
const cors = require('cors');
const http = require('http');
const { ApolloServer } = require('apollo-server-express');
const { WebSocketServer } = require('ws');
const { useServer } = require('graphql-ws/lib/use/ws');
const { makeExecutableSchema } = require('@graphql-tools/schema');

const typeDefs = require('./schema');
const { resolvers } = require('./resolvers');

async function start() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Build executable schema and give it to both Apollo and graphql-ws
  const schema = makeExecutableSchema({ typeDefs, resolvers });

  // Create ApolloServer with the executable schema
  const apolloServer = new ApolloServer({ schema });
  await apolloServer.start();
  apolloServer.applyMiddleware({ app, path: '/graphql' });

  // Create HTTP server and attach WS server for subscriptions (graphql-ws)
  const httpServer = http.createServer(app);

  // Note: path must match the Apollo GraphQL path (here '/graphql')
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql',
  });

  // useServer accepts the same executable schema
  const serverCleanup = useServer({ schema }, wsServer);

  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => {
    console.log(`GraphQL HTTP server ready at http://localhost:${PORT}${apolloServer.graphqlPath}`);
    console.log(`GraphQL WebSocket server ready at ws://localhost:${PORT}${apolloServer.graphqlPath}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
