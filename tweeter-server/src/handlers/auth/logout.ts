import { type ErrorResponse, AuthResponse } from "tweeter-shared";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";
import UserService from "../../services/UserService";
import { UserDAO } from "../../dao/UserDAO";

export const handler: APIGatewayProxyHandlerV2<null> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<null>> => {
  const userService = new UserService(new UserDAO());

  await userService.logout();

  return {
    statusCode: 204
  };
};
