import * as z from "zod/mini";
import { InvalidCursorError } from "../errors/InvalidCursorError";

const DynamoCursorSchema = z.object({
  PK: z.string(),
  SK: z.string()
});

export type DynamoCursor = z.infer<typeof DynamoCursorSchema>;

export function encodeCursor(key?: Record<string, unknown>): string | undefined {
  if (!key) return undefined;

  const validated = z.parse(DynamoCursorSchema, key);

  return Buffer.from(JSON.stringify(validated)).toString("base64url");
}

export function decodeCursor(cursor?: string): DynamoCursor | undefined {
  if (!cursor) return undefined;

  if (cursor.length > 2048) {
    throw new InvalidCursorError();
  }

  try {
    const decoded: unknown = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));

    return z.parse(DynamoCursorSchema, decoded);
  } catch {
    throw new InvalidCursorError();
  }
}
