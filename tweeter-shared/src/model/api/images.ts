import * as z from "zod/mini";

export const imageUploadRequestSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  fileSize: z.int().check(z.minimum(1), z.maximum(5 * 1024 * 1024))
});

export const imageUploadResponseSchema = z.object({
  uploadUrl: z.url(),
  fields: z.record(z.string(), z.string()),
  imageKey: z.string()
});

export type ImageUploadRequest = z.infer<typeof imageUploadRequestSchema>;
export type ImageUploadResponse = z.infer<typeof imageUploadResponseSchema>;
