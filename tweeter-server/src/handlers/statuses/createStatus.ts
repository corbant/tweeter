import { createStatusRequestSchema } from "tweeter-shared";
import StatusService from "../../services/StatusService";
import type {
  APIGatewayProxyHandlerV2WithLambdaAuthorizer,
  APIGatewayProxyResultV2
} from "aws-lambda";
import { handleError } from "../../utils/handleError";
import { StatusDAO } from "../../dao/StatusDAO";
import { UserDAO } from "../../dao/UserDAO";

interface AuthorizerContext {
  alias: string;
}

export const handler: APIGatewayProxyHandlerV2WithLambdaAuthorizer<AuthorizerContext> = async (
  event
): Promise<APIGatewayProxyResultV2> => {
  const body = JSON.parse(event.body ?? "");
  const bodyResult = createStatusRequestSchema.safeParse(body);

  if (!bodyResult.success) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ error: "Invalid body", issues: bodyResult.error?.issues })
    };
  }

  const alias = event.requestContext.authorizer.lambda.alias;

  const { content } = bodyResult.data;

  try {
    const statusService = new StatusService(new StatusDAO(), new UserDAO());
    await statusService.postStatus(alias, content);

    return {
      statusCode: 204
    };
  } catch (error) {
    return handleError(error);
  }
};
