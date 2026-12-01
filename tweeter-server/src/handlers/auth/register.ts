import {
  type ErrorResponse,
  authResponseSchema,
  AuthResponse,
  registerRequestSchema
} from "tweeter-shared";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";
import UserService from "../../services/UserService";
import { UserDAO } from "../../dao/UserDAO";
import { handleError } from "../../utils/handleError";
import { ImageService } from "../../services/ImageService";
import { ImageDAO } from "../../dao/ImageDAO";

export const handler: APIGatewayProxyHandlerV2<AuthResponse | ErrorResponse> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<AuthResponse | ErrorResponse>> => {
  const body = JSON.parse(event.body ?? "");
  const bodyResult = registerRequestSchema.safeParse(body);

  if (!bodyResult.success) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ error: "Invalid body", issues: bodyResult.error?.issues })
    };
  }

  const { alias, firstName, lastName, password, imageKey } = bodyResult.data;

  try {
    const userService = new UserService(new UserDAO(), new ImageService(new ImageDAO()));

    const [user, authToken] = await userService.register(
      firstName,
      lastName,
      alias,
      password,
      imageKey
    );

    const result = {
      authToken,
      user
    };

    const response = authResponseSchema.parse(result);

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
