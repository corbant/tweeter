import { z } from "@zod/mini";
import { aliasSchema } from "tweeter-shared/dist/model/api/common";

export const userEntitySchema = z.object({
  PK: z.templateLiteral(["USER#", aliasSchema]),
  SK: z.literal("PROFILE"),
  firstName: z.string(),
  lastName: z.string(),
  passwordHash: z.string(),
  imageKey: z.string(),
  followerCount: z.uint32(),
  followeeCount: z.uint32()
});

export type UserEntity = z.infer<typeof userEntitySchema>;
