import { AppError } from "../errors/AppError";
import { ValidationError } from "../errors/ValidationError";
import type { ErrorResponse } from "tweeter-shared";

export function handleError(error: unknown) {
  if (error instanceof AppError) {
    const response: ErrorResponse = {
      code: error.code,
      message: error.message,
      ...(error instanceof ValidationError && error.issues !== undefined
        ? { issues: error.issues }
        : {})
    };

    return {
      statusCode: error.statusCode,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(response)
    };
  }

  console.error("Unexpected server error:", error);

  const response: ErrorResponse = {
    code: "INTERNAL_SERVER_ERROR",
    message: "An unexpected error occurred"
  };

  return {
    statusCode: 500,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(response)
  };
}
