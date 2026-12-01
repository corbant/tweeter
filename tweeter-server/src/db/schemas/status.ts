import { z } from "@zod/mini";
import { aliasSchema } from "tweeter-shared/dist/model/api/common";
export const statusEntitySchema = z.object({
  PK: z.templateLiteral(["USER#", aliasSchema]),
  SK: z.templateLiteral(["STATUS#", z.int().check(z.nonnegative())]),
  content: z.string()
});

export const feedEntitySchema = z.object({
  PK: z.templateLiteral(["USER#", aliasSchema]),
  SK: z.templateLiteral([
    "FEED#",
    z.int().check(z.nonnegative()),
    "#",
    z.string().check(z.minLength(1))
  ]),
  content: z.string()
});

export type StatusEntity = z.infer<typeof statusEntitySchema>;
