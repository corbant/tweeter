import { userEntitySchema } from "../db/schemas/user";
import { dynamo } from "../db/client";
import { BatchGetCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { User, UserCredentials } from "../models/user";
import { Keys, PartitionKeyPrefix } from "../db/keys";

export class UserDAO {
  private readonly tableArn: string;

  constructor(tableArn: string) {
    this.tableArn = tableArn;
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
    const result = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          ...Keys.user(alias)
        }
      })
    );

    if (!result.Item) {
      return null;
    }

    const entity = userEntitySchema.parse(result.Item);

    return {
      alias,
      firstName: entity.firstName,
      lastName: entity.lastName,
      imageKey: entity.imageKey,
      followerCount: entity.followerCount,
      followeeCount: entity.followeeCount
    };
  }

  public async getUsers(aliases: string[]) {
    if (aliases.length === 0) {
      return [];
    }

    const uniqueAliases = [...new Set(aliases)];

    const result = await dynamo.send(
      new BatchGetCommand({
        RequestItems: {
          [this.tableArn]: {
            Keys: [uniqueAliases.map((alias) => Keys.user(alias))]
          }
        }
      })
    );

    const items = result.Responses?.[this.tableArn] ?? [];

    return items.map((item) => {
      const entity = userEntitySchema.parse(item);

      return {
        alias: entity.PK.slice(PartitionKeyPrefix.length),
        firstName: entity.firstName,
        lastName: entity.lastName,
        imageKey: entity.imageKey
      };
    });
  }

  public async getUserCredentials(alias: string): Promise<UserCredentials | null> {
    const result = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: {
          ...Keys.user(alias)
        }
      })
    );

    if (result.Item) {
      return null;
    }

    const entity = userEntitySchema.parse(result.Item);

    return {
      alias,
      passwordHash: entity.passwordHash
    };
  }
}
