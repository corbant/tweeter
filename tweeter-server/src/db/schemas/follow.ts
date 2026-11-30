import { z } from "@zod/mini";
import { aliasSchema } from "tweeter-shared/dist/model/api/common";

export const followerEntitySchema = z.object({
  PK: z.templateLiteral(["USER#", aliasSchema]),
  SK: z.templateLiteral(["FOLLOWER#", aliasSchema])
});

export const followeeEntitySchema = z.object({
  PK: z.templateLiteral(["USER#", aliasSchema]),
  SK: z.templateLiteral(["FOLLOWEE#", aliasSchema])
});

export type FollowerEntity = z.infer<typeof followerEntitySchema>;
export type FOlloweeEntity = z.infer<typeof followeeEntitySchema>;
