import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { userEntitySchema } from "../db/schemas/user";
import { dynamo } from "../db/client";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { User, UserCredentials } from "../models/user";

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
    imageKey?: string;
  }): Promise<User> {
    const { alias, firstName, lastName, passwordHash, imageKey } = user;
    const entity = userEntitySchema.parse({
      PK: `USER#${alias}`,
      SK: "PROFILE",
      firstName: firstName,
      lastName: lastName,
      passwordHash,
      imageKey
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
      imageKey
    };
  }

  public async getUser(alias: string): Promise<User | null> {
    const response = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          PK: `USER#${alias}`,
          SK: `PROFILE`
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
      imageKey: entity.imageKey
    };
  }

  public async getUserCredentials(alias: string): Promise<UserCredentials | null> {
    const response = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          PK: `USER#${alias}`,
          SK: `PROFILE`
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
