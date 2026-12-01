import { userEntitySchema } from "../db/schemas/user";
import { dynamo } from "../db/client";
import { BatchGetCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { User } from "../models/user";
import { Keys, PartitionKeyPrefix } from "../db/keys";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { ConflictError } from "../errors/ConflictError";
import { Variables } from "../utils/variables";

export class UserDAO {
  private readonly tableArn: string;

  constructor() {
    this.tableArn = Variables.getTableArn();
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

    try {
      await dynamo.send(
        new PutCommand({
          TableName: this.tableArn,
          Item: entity,
          ConditionExpression: "attribute_not_exists(PK)"
        })
      );
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        throw new ConflictError("User already exists");
      }

      throw error;
    }

    return {
      alias,
      firstName,
      lastName,
      imageKey,
      followerCount,
      followeeCount,
      passwordHash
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
      followeeCount: entity.followeeCount,
      passwordHash: entity.passwordHash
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
}
