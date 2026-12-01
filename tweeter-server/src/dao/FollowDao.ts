import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

export class FollowDAO {
  private readonly tableArn: string;

  constructor(tableArn: string) {
    this.tableArn = tableArn;
  }
}
