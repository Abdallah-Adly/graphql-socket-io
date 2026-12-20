import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import type { Express } from "express";
import { typeDefs } from "./typeDefs";
import { resolvers } from "./resolvers";
import { buildGraphQLContext, GraphQLContext } from "./context";

let apolloServerInstance: ApolloServer<GraphQLContext> | null = null;

export async function initGraphQL(app: Express): Promise<ApolloServer<GraphQLContext>> {
    const server = new ApolloServer<GraphQLContext>({
        typeDefs,
        resolvers,
    });

    await server.start();

    app.use(
        "/graphql",
        expressMiddleware(server, {
            context: buildGraphQLContext,
        })
    );

    apolloServerInstance = server;
    return server;
}

export function getApolloServer(): ApolloServer<GraphQLContext> | null {
    return apolloServerInstance;
}
