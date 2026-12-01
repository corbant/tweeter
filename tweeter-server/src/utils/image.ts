import { Variables } from "./variables";

export function getImageUrl(imageKey: string): string {
  const bucketName = Variables.getImageBucketName();
  const region = Variables.getAwsRegion();
  const encodedKey = imageKey.split("/").map(encodeURIComponent).join("/");

  return `https://${bucketName}.s3.${region}.amazonaws.com/${encodedKey}`;
}
