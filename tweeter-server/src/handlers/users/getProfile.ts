import {
  type ErrorResponse,
  type UserProfileResponse,
  userProfileResponseSchema,
  userAliasParamsSchema
} from "tweeter-shared";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";
import UserService from "../../services/UserService";
import { handleError } from "../../utils/handleError";
import { UserDAO } from "../../dao/UserDAO";
import { ImageService } from "../../services/ImageService";
import { ImageDAO } from "../../dao/ImageDAO";

export const handler: APIGatewayProxyHandlerV2<UserProfileResponse | ErrorResponse> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<UserProfileResponse | ErrorResponse>> => {
  const pathResult = userAliasParamsSchema.safeParse(event.pathParameters);

  if (!pathResult.success) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ error: "Invalid path parameters", issues: pathResult.error?.issues })
    };
  }

  const { alias } = pathResult.data;

  try {
    const userService = new UserService(new UserDAO(), new ImageService(new ImageDAO()));

    const user = await userService.getUserByAlias(alias);

    if (!user) {
      return {
        statusCode: 404
      };
    }

    const response = userProfileResponseSchema.parse(user);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(response)
    };
  } catch (error) {
    return handleError(error);
  }
};
