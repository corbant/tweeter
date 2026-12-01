import { userEntitySchema } from "../db/schemas/user";
import { dynamo } from "../db/client";
import {
  BatchGetCommand,
  GetCommand,
  PutCommand,
  type BatchGetCommandInput
} from "@aws-sdk/lib-dynamodb";
import { User } from "../models/user";
import { Keys, PartitionKeyPrefix } from "../db/keys";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { ConflictError } from "../errors/ConflictError";
import { Variables } from "../utils/variables";
import { retryUnprocessed } from "./batchRetry";
import type { IUserDAO, UserSummary } from "./interfaces";

export class UserDAO implements IUserDAO {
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
    const keys = uniqueAliases.map((alias) => Keys.user(alias));
    const items: Record<string, unknown>[] = [];

    for (let i = 0; i < keys.length; i += 100) {
      const requestItems: NonNullable<BatchGetCommandInput["RequestItems"]> = {
        [this.tableArn]: {
          Keys: keys.slice(i, i + 100)
        }
      };

      await retryUnprocessed(
        requestItems,
        async (request) => {
          const response = await dynamo.send(new BatchGetCommand({ RequestItems: request }));
          items.push(...(response.Responses?.[this.tableArn] ?? []));
          return response;
        },
        (response) => {
          const unprocessedKeys = response.UnprocessedKeys?.[this.tableArn]?.Keys;
          return unprocessedKeys?.length ? response.UnprocessedKeys : undefined;
        },
        "DynamoDB BatchGet"
      );
    }

    const usersByAlias = new Map<string, UserSummary>();
    for (const item of items) {
      const entity = userEntitySchema.parse(item);
      const alias = entity.PK.slice(PartitionKeyPrefix.length);
      usersByAlias.set(alias, {
        alias,
        firstName: entity.firstName,
        lastName: entity.lastName,
        imageKey: entity.imageKey
      });
    }

    return uniqueAliases.flatMap((alias) => {
      const user = usersByAlias.get(alias);
      return user ? [user] : [];
    });
  }
}
