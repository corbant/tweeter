import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../db/client";
import { followeeEntitySchema, followerEntitySchema } from "../db/schemas/follow";
import { Keys, SortKeyPrefixes } from "../db/keys";
import { decodeCursor, encodeCursor } from "../db/pagination";
import { PagedResult } from "../models/paging";
import { Variables } from "../utils/variables";
import { TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import type { IFollowDAO } from "./interfaces";

export class FollowDAO implements IFollowDAO {
  private readonly tableArn: string;

  constructor() {
    this.tableArn = Variables.getTableArn();
  }

  public async follow(follower: string, followee: string): Promise<void> {
    const followerEntity = followerEntitySchema.parse({
      ...Keys.follower(followee, follower)
    });

    const followeeEntity = followeeEntitySchema.parse({
      ...Keys.followee(follower, followee)
    });

    try {
      await dynamo.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableArn,
                Item: followerEntity,
                ConditionExpression: "attribute_not_exists(PK)"
              }
            },
            {
              Put: {
                TableName: this.tableArn,
                Item: followeeEntity,
                ConditionExpression: "attribute_not_exists(PK)"
              }
            },
            {
              Update: {
                TableName: this.tableArn,
                Key: Keys.user(follower),
                UpdateExpression: "ADD followeeCount :one",
                ConditionExpression: "attribute_exists(PK)",
                ExpressionAttributeValues: { ":one": 1 }
              }
            },
            {
              Update: {
                TableName: this.tableArn,
                Key: Keys.user(followee),
                UpdateExpression: "ADD followerCount :one",
                ConditionExpression: "attribute_exists(PK)",
                ExpressionAttributeValues: { ":one": 1 }
              }
            }
          ]
        })
      );
    } catch (error) {
      if (
        error instanceof TransactionCanceledException &&
        (await this.isFollowing(follower, followee))
      ) {
        return;
      }

      throw error;
    }
  }

  public async unfollow(follower: string, followee: string): Promise<void> {
    const followerEntity = followerEntitySchema.parse({
      ...Keys.follower(followee, follower)
    });

    const followeeEntity = followeeEntitySchema.parse({
      ...Keys.followee(follower, followee)
    });

    try {
      await dynamo.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Delete: {
                TableName: this.tableArn,
                Key: followerEntity,
                ConditionExpression: "attribute_exists(PK)"
              }
            },
            {
              Delete: {
                TableName: this.tableArn,
                Key: followeeEntity,
                ConditionExpression: "attribute_exists(PK)"
              }
            },
            {
              Update: {
                TableName: this.tableArn,
                Key: Keys.user(follower),
                UpdateExpression: "ADD followeeCount :negativeOne",
                ConditionExpression: "attribute_exists(PK) AND followeeCount >= :one",
                ExpressionAttributeValues: { ":negativeOne": -1, ":one": 1 }
              }
            },
            {
              Update: {
                TableName: this.tableArn,
                Key: Keys.user(followee),
                UpdateExpression: "ADD followerCount :negativeOne",
                ConditionExpression: "attribute_exists(PK) AND followerCount >= :one",
                ExpressionAttributeValues: { ":negativeOne": -1, ":one": 1 }
              }
            }
          ]
        })
      );
    } catch (error) {
      if (
        error instanceof TransactionCanceledException &&
        !(await this.isFollowing(follower, followee))
      ) {
        return;
      }

      throw error;
    }
  }

  public async getFollowers(
    alias: string,
    limit: number,
    cursor?: string
  ): Promise<PagedResult<string>> {
    const exclusiveStartKey = decodeCursor(cursor);
    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": SortKeyPrefixes.follower
        },
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    const followers = (result.Items ?? []).map((item) => {
      const entity = followerEntitySchema.parse(item);
      return entity.SK.slice(SortKeyPrefixes.follower.length);
    });

    const nextCursor = encodeCursor(result.LastEvaluatedKey);

    return {
      items: followers,
      nextCursor
    };
  }

  public async getFollowees(
    alias: string,
    limit: number,
    cursor?: string
  ): Promise<PagedResult<string>> {
    const exclusiveStartKey = decodeCursor(cursor);
    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": SortKeyPrefixes.followee
        },
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    const followees = (result.Items ?? []).map((item) => {
      const entity = followeeEntitySchema.parse(item);
      return entity.SK.slice(SortKeyPrefixes.followee.length);
    });

    const nextCursor = encodeCursor(result.LastEvaluatedKey);

    return {
      items: followees,
      nextCursor
    };
  }

  public async isFollowing(followerAlias: string, followeeAlias: string): Promise<boolean> {
    const result = await dynamo.send(
      new GetCommand({
        TableName: this.tableArn,
        Key: Keys.followee(followerAlias, followeeAlias),
        ConsistentRead: true
      })
    );

    return !!result.Item;
  }
}
