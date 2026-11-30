import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

export class FollowDAO {
  private TABLE_ARN: string;
  private client: DynamoDBClient;
  constructor(tableArn: string) {
    this.TABLE_ARN = tableArn;
    this.client = new DynamoDBClient();
  }
}
