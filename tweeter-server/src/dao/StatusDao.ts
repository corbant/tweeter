import {
  BatchWriteCommand,
  PutCommand,
  QueryCommand,
  type BatchWriteCommandInput
} from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../db/client";
import { SortKeyParsers, SortKeyPrefixes, Keys } from "../db/keys";
import { feedEntitySchema, statusEntitySchema } from "../db/schemas/status";
import { Status } from "../models/status";
import { PagedResult } from "../models/paging";
import { decodeCursor, encodeCursor } from "../db/pagination";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { ConflictError } from "../errors/ConflictError";
import { Variables } from "../utils/variables";
import { retryUnprocessed } from "./batchRetry";
import type { IStatusDAO } from "./interfaces";

export class StatusDAO implements IStatusDAO {
  private readonly tableArn: string;

  constructor() {
    this.tableArn = Variables.getTableArn();
  }

  public async createStatus(status: {
    alias: string;
    content: string;
    timestamp: number;
  }): Promise<Status> {
    const { alias, content, timestamp } = status;
    const entity = statusEntitySchema.parse({
      ...Keys.status(alias, timestamp),
      content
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
        throw new ConflictError("Status already exists");
      }

      throw error;
    }

    return {
      author: alias,
      timestamp,
      content
    };
  }

  public async getStatuses(
    alias: string,
    limit: number,
    cursor?: string
  ): Promise<PagedResult<Status>> {
    const exclusiveStartKey = decodeCursor(cursor);

    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": SortKeyPrefixes.status
        },
        ScanIndexForward: false,
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    const statuses = (result.Items ?? []).map((item) => {
      const entity = statusEntitySchema.parse(item);
      const { timestamp } = SortKeyParsers.status(entity.SK);
      return {
        author: alias,
        timestamp,
        content: entity.content
      };
    });

    const nextCursor = encodeCursor(result.LastEvaluatedKey);

    return {
      items: statuses,
      nextCursor
    };
  }

  public async getFeed(
    alias: string,
    limit: number,
    cursor?: string
  ): Promise<PagedResult<Status>> {
    const exclusiveStartKey = decodeCursor(cursor);

    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": SortKeyPrefixes.feed
        },
        ScanIndexForward: false,
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    const statuses = (result.Items ?? []).map((item) => {
      const entity = feedEntitySchema.parse(item);
      const { author, timestamp } = SortKeyParsers.feed(entity.SK);
      return {
        author: author,
        timestamp: timestamp,
        content: entity.content
      };
    });

    const nextCursor = encodeCursor(result.LastEvaluatedKey);

    return {
      items: statuses,
      nextCursor
    };
  }

  public async addStatusToFeeds(followers: string[], status: Status): Promise<void> {
    for (let i = 0; i < followers.length; i += 25) {
      const batch = followers.slice(i, i + 25);

      const requestItems: NonNullable<BatchWriteCommandInput["RequestItems"]> = {
        [this.tableArn]: batch.map((alias) => {
          const entity = feedEntitySchema.parse({
            ...Keys.feed(alias, status.timestamp, status.author),
            content: status.content
          });

          return {
            PutRequest: {
              Item: entity
            }
          };
        })
      };

      await retryUnprocessed(
        requestItems,
        (request) => dynamo.send(new BatchWriteCommand({ RequestItems: request })),
        (response) => {
          const unprocessedItems = response.UnprocessedItems?.[this.tableArn];
          return unprocessedItems?.length
            ? { [this.tableArn]: unprocessedItems }
            : undefined;
        },
        "DynamoDB BatchWrite"
      );
    }
  }
}
