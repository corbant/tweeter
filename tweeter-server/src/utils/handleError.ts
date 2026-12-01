import { AppError } from "../errors/AppError";

export function handleError(error: unknown) {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: JSON.stringify({
        code: error.code,
        message: error.message
      })
    };
  }

  console.error("Unexpected server error:", error);

  return {
    statusCode: 500,
    body: JSON.stringify({
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred"
    })
  };
}
