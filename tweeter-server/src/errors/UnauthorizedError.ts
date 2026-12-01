import { AppError } from "./AppError";

export class UnauthorizedError extends AppError {
  constructor() {
    super("Invalid authorization token", 401, "INVALID_AUTH");
  }
}
