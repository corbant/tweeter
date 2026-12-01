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
  }
};
