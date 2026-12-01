import { createStatusRequestSchema } from "tweeter-shared";
import StatusService from "../../services/StatusService";
import type {
  APIGatewayProxyHandlerV2WithLambdaAuthorizer,
  APIGatewayProxyResultV2
} from "aws-lambda";
import { handleError } from "../../utils/handleError";
import { ValidationError } from "../../errors/ValidationError";
import { parseJsonBody } from "../../utils/parseJsonBody";
import { StatusDAO } from "../../dao/StatusDAO";
import { UserDAO } from "../../dao/UserDAO";

interface AuthorizerContext {
  alias: string;
}

export const handler: APIGatewayProxyHandlerV2WithLambdaAuthorizer<AuthorizerContext> = async (
  event
): Promise<APIGatewayProxyResultV2> => {
  try {
    const body = parseJsonBody(event.body);
    const bodyResult = createStatusRequestSchema.safeParse(body);

    if (!bodyResult.success) {
      throw new ValidationError("Invalid body", bodyResult.error.issues);
    }

    const alias = event.requestContext.authorizer.lambda.alias;

    const { content } = bodyResult.data;

    const statusService = new StatusService(new StatusDAO(), new UserDAO());
    await statusService.postStatus(alias, content);

    return {
      statusCode: 204
    };
  } catch (error) {
    return handleError(error);
  }
};
