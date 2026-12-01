import { type ErrorResponse, AuthResponse } from "tweeter-shared";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";
import UserService from "../../services/UserService";
import { UserDAO } from "../../dao/UserDAO";
import { ImageService } from "../../services/ImageService";
import { ImageDAO } from "../../dao/ImageDAO";

export const handler: APIGatewayProxyHandlerV2<null> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<null>> => {
  const userService = new UserService(new UserDAO(), new ImageService(new ImageDAO()));

  await userService.logout();

  return {
    statusCode: 204
  };
};
