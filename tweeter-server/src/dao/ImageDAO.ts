import {
  S3Client,
  HeadObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand
} from "@aws-sdk/client-s3";

import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { Variables } from "../utils/variables";

export class ImageDAO {
  private readonly s3: S3Client;
  private readonly bucketName: string;
  constructor() {
    this.s3 = new S3Client({});
    this.bucketName = Variables.getImageBucketName();
  }

  public async createPresignedUpload(key: string, contentType: string, maxSize: number) {
    return createPresignedPost(this.s3, {
      Bucket: this.bucketName,
      Key: key,
      Expires: 300,
      Fields: {
        "Content-Type": contentType
      },
      Conditions: [
        ["content-length-range", 1, maxSize],
        ["eq", "$Content-Type", contentType]
      ]
    });
  }

  public async getImageMetadata(key: string) {
    const response = await this.s3.send(
      new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key
      })
    );

    return {
      contentType: response.ContentType,
      size: response.ContentLength
    };
  }

  public async copyImage(sourceKey: string, destinationKey: string): Promise<void> {
    await this.s3.send(
      new CopyObjectCommand({
        Bucket: this.bucketName,
        CopySource: `${this.bucketName}/${sourceKey.split("/").map(encodeURIComponent).join("/")}`,
        Key: destinationKey
      })
    );
  }

  public async deleteImage(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key
      })
    );
  }
}
