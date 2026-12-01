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
import { ValidationError } from "../../errors/ValidationError";
import { parseJsonBody } from "../../utils/parseJsonBody";
import { ImageService } from "../../services/ImageService";
import { ImageDAO } from "../../dao/ImageDAO";

export const handler: APIGatewayProxyHandlerV2<AuthResponse | ErrorResponse> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<AuthResponse | ErrorResponse>> => {
  try {
    const body = parseJsonBody(event.body);
    const bodyResult = registerRequestSchema.safeParse(body);

    if (!bodyResult.success) {
      throw new ValidationError("Invalid body", bodyResult.error.issues);
    }

    const { alias, firstName, lastName, password, imageKey } = bodyResult.data;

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
