import { randomUUID } from "node:crypto";
import { ValidationError } from "../errors/ValidationError";
import type { IImageDAO } from "../dao/interfaces";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const IMAGE_TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp"
} as const;

export const TEMP_IMAGE_PREFIX = "temp/profile-images/";

export class ImageService {
  private readonly imageDao: IImageDAO;
  constructor(imageDao: IImageDAO) {
    this.imageDao = imageDao;
  }

  public async createUpload(contentType: string, fileSize: number) {
    if (fileSize <= 0 || fileSize > MAX_IMAGE_SIZE) {
      throw new ValidationError("Invalid image size");
    }

    const extension = Object.entries(IMAGE_TYPES).find(
      ([, supportedContentType]) => supportedContentType === contentType
    )?.[0];

    if (!extension) {
      throw new ValidationError("Invalid image content type");
    }

    const key = `temp/profile-images/${randomUUID()}.${extension}`;

    const upload = await this.imageDao.createPresignedUpload(key, contentType, MAX_IMAGE_SIZE);

    return {
      uploadUrl: upload.url,
      fields: upload.fields,
      imageKey: key
    };
  }

  public async finalizeImage(tempKey: string, alias: string): Promise<string> {
    // Validate the key and determine expected content type
    const { filename, contentType } = this.validateTempKey(tempKey);

    // Retrieve S3 metadata
    let metadata;

    try {
      metadata = await this.imageDao.getImageMetadata(tempKey);
    } catch (error) {
      if (error instanceof Error && (error.name === "NotFound" || error.name === "NoSuchKey")) {
        throw new ValidationError("Uploaded image not found");
      }

      throw error;
    }

    // Validate size
    if (metadata.size === undefined || metadata.size <= 0 || metadata.size > MAX_IMAGE_SIZE) {
      throw new ValidationError("Invalid image size");
    }

    // Validate content type
    if (metadata.contentType !== contentType) {
      throw new ValidationError("Invalid image content type");
    }

    const permanentKey = `profiles/${alias}/${filename}`;

    await this.imageDao.copyImage(tempKey, permanentKey);

    // Temporary image removed later by S3 Lifecycle.
    return permanentKey;
  }

  private validateTempKey(tempKey: string): {
    filename: string;
    contentType: string;
  } {
    const match =
      /^temp\/profile-images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/.exec(
        tempKey
      );

    if (!match) {
      throw new ValidationError("Invalid temporary image key");
    }

    const extension = match[2] as keyof typeof IMAGE_TYPES;

    return {
      filename: `${match[1]}.${extension}`,
      contentType: IMAGE_TYPES[extension]
    };
  }
}
