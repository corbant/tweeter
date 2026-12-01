import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../db/client";
import { KeyParsers, KeyPrefixes, Keys } from "../db/keys";
import { feedEntitySchema, statusEntitySchema } from "../db/schemas/status";
import { Status } from "../models/status";
import { PagedResult } from "../models/paging";

export class StatusDAO {
  private tableArn: string;

  constructor(tableArn: string) {
    this.tableArn = tableArn;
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

    await dynamo.send(
      new PutCommand({
        TableName: this.tableArn,
        Item: entity,
        ConditionExpression: "attribute_not_exists(PK)"
      })
    );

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
  ): Promise<PagedResult<Status> | null> {
    const exclusiveStartKey = cursor
      ? JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"))
      : undefined;

    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": KeyPrefixes.status
        },
        ScanIndexForward: false,
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    if (!result.Items) {
      return null;
    }

    const statuses = result.Items?.map((item) => {
      const entity = statusEntitySchema.parse(item);
      const { timestamp } = KeyParsers.status(entity.SK);
      return {
        author: alias,
        timestamp,
        content: entity.content
      };
    });

    const nextCursor = result.LastEvaluatedKey
      ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString("base64url")
      : undefined;

    return {
      items: statuses,
      nextCursor
    };
  }

  public async getFeed(
    alias: string,
    limit: number,
    cursor?: string
  ): Promise<PagedResult<Status> | null> {
    const exclusiveStartKey = cursor
      ? JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"))
      : undefined;

    const result = await dynamo.send(
      new QueryCommand({
        TableName: this.tableArn,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": Keys.user(alias).PK,
          ":prefix": KeyPrefixes.feed
        },
        ScanIndexForward: false,
        Limit: limit,
        ExclusiveStartKey: exclusiveStartKey
      })
    );

    if (!result.Items) {
      return null;
    }

    const statuses = result.Items?.map((item) => {
      const entity = feedEntitySchema.parse(item);
      const { author, timestamp } = KeyParsers.feed(entity.SK);
      return {
        author: author,
        timestamp: timestamp,
        content: entity.content
      };
    });

    const nextCursor = result.LastEvaluatedKey
      ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString("base64url")
      : undefined;

    return {
      items: statuses,
      nextCursor
    };
  }
}
