const bucketName = process.env.IMAGE_BUCKET_NAME!;
const region = process.env.AWS_REGION!;

export function getImageUrl(imageKey: string): string {
  const encodedKey = imageKey.split("/").map(encodeURIComponent).join("/");

  return `https://${bucketName}.s3.${region}.amazonaws.com/${encodedKey}`;
}
