import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../db/client";
import { Keys } from "../db/keys";
import { statusEntitySchema } from "../db/schemas/status";
import { Status } from "../models/status";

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
}
