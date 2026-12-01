import { AppError } from "./AppError";

export class InvalidCredentialsError extends AppError {
  constructor() {
    super("Invalid alias or password", 401, "INVALID_CREDENTIALS");
  }
}
