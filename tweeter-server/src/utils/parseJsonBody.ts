import { ValidationError } from "../errors/ValidationError";

export function parseJsonBody(body: string | undefined): unknown {
  try {
    return JSON.parse(body ?? "");
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ValidationError("Invalid JSON body");
    }
    throw error;
  }
}
