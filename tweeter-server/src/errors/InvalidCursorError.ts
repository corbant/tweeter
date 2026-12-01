import { AppError } from "./AppError";

export class InvalidCursorError extends AppError {
  constructor() {
    super("Invalid pagination cursor", 400, "INVALID_CURSOR");
  }
}
