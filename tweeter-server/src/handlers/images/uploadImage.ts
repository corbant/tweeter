import {
  APIGatewayProxyEventV2,
  APIGatewayProxyHandlerV2,
  APIGatewayProxyResultV2
} from "aws-lambda";
import {
  ErrorResponse,
  imageUploadRequestSchema,
  ImageUploadResponse,
  imageUploadResponseSchema
} from "tweeter-shared";
import { handleError } from "../../utils/handleError";
import { ValidationError } from "../../errors/ValidationError";
import { parseJsonBody } from "../../utils/parseJsonBody";
import { ImageService } from "../../services/ImageService";
import { ImageDAO } from "../../dao/ImageDAO";

export const handler: APIGatewayProxyHandlerV2<ImageUploadResponse | ErrorResponse> = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2<ImageUploadResponse | ErrorResponse>> => {
  try {
    const body = parseJsonBody(event.body);
    const bodyResult = imageUploadRequestSchema.safeParse(body);

    if (!bodyResult.success) {
      throw new ValidationError("Invalid body", bodyResult.error.issues);
    }

    const { contentType, fileSize } = bodyResult.data;

    const imageService = new ImageService(new ImageDAO());
    const result = await imageService.createUpload(contentType, fileSize);
    const response = imageUploadResponseSchema.parse(result);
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
