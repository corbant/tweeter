import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { UserEntity } from "../db/schemas/user";

export class UserDAO {
  private TABLE_ARN: string;
  private client: DynamoDBClient;
  constructor(tableArn: string) {
    this.TABLE_ARN = tableArn;
    this.client = new DynamoDBClient();
  }

  public async createUser(
    firstName: string,
    lastName: string,
    alias: string,
    passwordHash: string,
    imageKey: string | undefined
  ): Promise<UserEntity> {}
}
