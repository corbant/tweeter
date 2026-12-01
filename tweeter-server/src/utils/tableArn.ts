export const getTableArn = () => {
  const tableArn = process.env.TABLE_ARN;
  if (!tableArn) {
    throw new Error("TABLE_ARN env variable not configured");
  }
  return tableArn;
};
