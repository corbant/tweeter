import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { userEntitySchema } from "../db/schemas/user";
import { dynamo } from "../db/client";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { User, UserCredentials } from "../models/user";
import { Keys } from "../db/keys";

export class UserDAO {
  private readonly tableArn: string;
  private readonly client: DynamoDBClient;
  constructor(tableArn: string) {
    this.tableArn = tableArn;
    this.client = new DynamoDBClient();
  }

  public async createUser(user: {
    firstName: string;
    lastName: string;
    alias: string;
    passwordHash: string;
    imageKey: string;
  }): Promise<User> {
    const { alias, firstName, lastName, passwordHash, imageKey } = user;
    const followerCount = 0,
      followeeCount = 0;
    const entity = userEntitySchema.parse({
      ...Keys.user(alias),
      firstName: firstName,
      lastName: lastName,
      passwordHash,
      imageKey,
      followerCount,
      followeeCount
    });

    await dynamo.send(
      new PutCommand({
        TableName: this.tableArn,
        Item: entity,
        ConditionExpression: "attribute_not_exists(PK)"
      })
    );

    return {
      alias,
      firstName,
      lastName,
      imageKey,
      followerCount,
      followeeCount
    };
  }

  public async getUser(alias: string): Promise<User | null> {
    const response = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          ...Keys.user(alias)
        }
      })
    );

    if (!response.Item) {
      return null;
    }

    const entity = userEntitySchema.parse(response.Item);

    return {
      alias,
      firstName: entity.firstName,
      lastName: entity.lastName,
      imageKey: entity.imageKey,
      followerCount: entity.followerCount,
      followeeCount: entity.followeeCount
    };
  }

  public async getUserCredentials(alias: string): Promise<UserCredentials | null> {
    const response = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          ...Keys.user(alias)
        }
      })
    );

    if (response.Item) {
      return null;
    }

    const entity = userEntitySchema.parse(response.Item);

    return {
      alias,
      passwordHash: entity.passwordHash
    };
  }
}
