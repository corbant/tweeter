import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";

export const handler: APIGatewayProxyHandlerV2<null> = async (): Promise<
  APIGatewayProxyResultV2<null>
> => {
  return {
    statusCode: 204
  };
};
