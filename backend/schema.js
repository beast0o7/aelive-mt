const { gql } = require("apollo-server-express");

const typeDefs = gql`
  type Substitution {
    id: ID!
    outName: String!
    outNumber: String!
    inName: String!
    inNumber: String!
    time: String! # ISO string
  }

  type Query {
    recentSubs: [Substitution!]!
  }

  type Mutation {
    sendSub(
      outName: String!
      outNumber: String!
      inName: String!
      inNumber: String!
    ): Substitution!
  }

  type Subscription {
    subEvent: Substitution!
  }
`;

module.exports = typeDefs;
