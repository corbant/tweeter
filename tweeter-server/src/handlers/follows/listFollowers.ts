import {
  userAliasParamsSchema,
  type ErrorResponse,
  followListResponseSchema,
  type FollowListResponse
} from "tweeter-shared";
import FollowService from "../../services/FollowService";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import type { APIGatewayProxyHandlerV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { paginationSchema } from "tweeter-shared/dist/model/api/common";
import { DEFAULT_LIST_LIMIT } from "../common";
import { handleError } from "../../utils/handleError";
import { ValidationError } from "../../errors/ValidationError";
import { FollowDAO } from "../../dao/FollowDAO";
import { UserDAO } from "../../dao/UserDAO";

export const handler: APIGatewayProxyHandlerV2<FollowListResponse | ErrorResponse> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<FollowListResponse | ErrorResponse>> => {
  const pathResult = userAliasParamsSchema.safeParse(event.pathParameters);

  if (!pathResult.success) {
    return handleError(new ValidationError("Invalid path parameters", pathResult.error.issues));
  }

  const queryResult = paginationSchema.safeParse(event.queryStringParameters);

  if (!queryResult.success) {
    return handleError(
      new ValidationError("Invalid query parameters", queryResult.error.issues)
    );
  }

  const { alias } = pathResult.data;
  const { limit, cursor } = queryResult.data;

  try {
    const followService = new FollowService(new FollowDAO(), new UserDAO());
    const [items, nextCursor] = await followService.loadMoreFollowers(
      alias,
      limit ?? DEFAULT_LIST_LIMIT,
      cursor
    );

    const result = {
      nextCursor,
      items
    };

    const response = followListResponseSchema.parse(result);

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
