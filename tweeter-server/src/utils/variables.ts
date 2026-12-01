export const Variables = {
  getTableArn: () => {
    const tableArn = process.env.TABLE_ARN;
    if (!tableArn) {
      throw new Error("TABLE_ARN env variable not configured");
    }
    return tableArn;
  },
  getImageBucketName: () => {
    const bucketName = process.env.IMAGE_BUCKET_NAME;
    if (!bucketName) {
      throw new Error("IMAGE_BUCKET_NAME env variable not configured");
    }
    return bucketName;
  },
  getAwsRegion: () => {
    const region = process.env.AWS_REGION;
    if (!region) {
      throw new Error("AWS_REGION env variable not configured");
    }
    return region;
  }
};
