import type { APIGatewayRequestSimpleAuthorizerHandlerV2WithContext, Handler } from "aws-lambda";
import { verifyToken } from "../../utils/jwt";
import { UnauthorizedError } from "../../errors/UnauthorizedError";

interface AuthorizerContext {
  alias: string;
}

export const handler: APIGatewayRequestSimpleAuthorizerHandlerV2WithContext<
  AuthorizerContext
> = async (event) => {
  const authorization = event.headers?.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return unauthorizedResponse;
  }

  // remove "Bearer "
  const token = authorization.slice(7).trim();

  if (!token) {
    return unauthorizedResponse;
  }

  let alias;
  try {
    alias = await verifyToken(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return unauthorizedResponse;
    }

    throw error;
  }

  if (!alias) {
    return unauthorizedResponse;
  }

  return {
    isAuthorized: true,
    context: {
      alias
    }
  };
};

const unauthorizedResponse = { isAuthorized: false, context: { alias: "" } };
