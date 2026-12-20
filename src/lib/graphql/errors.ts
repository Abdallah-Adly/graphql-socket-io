import { GraphQLError } from "graphql";
import { ZodError } from "zod";
import { AppError } from "../error/error";
import { GraphQLContext } from "./context";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function requireAuth(context: GraphQLContext) {
    if (!context.user?.id) {
        throw new GraphQLError("Authentication required. Please provide a valid JWT token.", {
            extensions: { code: "UNAUTHENTICATED", statusCode: 401 },
        });
    }
    return context.user;
}

export function assertObjectId(id: string, fieldName: string = "id") {
    if (!id || !OBJECT_ID_REGEX.test(id)) {
        throw new GraphQLError(`Invalid ${fieldName} format`, {
            extensions: { code: "BAD_USER_INPUT", statusCode: 400 },
        });
    }
    return id;
}

export function toGraphQLError(err: unknown): GraphQLError {
    if (err instanceof GraphQLError) {
        return err;
    }

    if (err instanceof ZodError) {
        const details = err.issues
            .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
            .join(", ");
        return new GraphQLError(`Validation error: ${details}`, {
            extensions: { code: "BAD_USER_INPUT", statusCode: 400 },
        });
    }

    if (err instanceof AppError) {
        const codeByStatus: Record<number, string> = {
            400: "BAD_USER_INPUT",
            401: "UNAUTHENTICATED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            409: "CONFLICT",
        };
        return new GraphQLError(err.message, {
            extensions: {
                code: codeByStatus[err.statusCode] || "INTERNAL_SERVER_ERROR",
                statusCode: err.statusCode,
            },
        });
    }

    const message = err instanceof Error ? err.message : "Something went wrong";
    return new GraphQLError(message, {
        extensions: { code: "INTERNAL_SERVER_ERROR", statusCode: 500 },
    });
}
