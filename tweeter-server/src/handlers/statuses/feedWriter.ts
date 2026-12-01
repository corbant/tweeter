import { DynamoDBStreamHandler } from "aws-lambda";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { statusEntitySchema } from "../../db/schemas/status";
import { Status } from "../../models/status";
import { PartitionKeyPrefix, SortKeyParsers } from "../../db/keys";
import { FollowDAO } from "../../dao/FollowDAO";
import { StatusDAO } from "../../dao/StatusDAO";
import { AttributeValue } from "@aws-sdk/client-dynamodb";

export const handler: DynamoDBStreamHandler = async (event) => {
  for (const record of event.Records) {
    if (record.eventName !== "INSERT") continue;

    const image = record.dynamodb?.NewImage;
    if (!image) continue;

    const entity = statusEntitySchema.parse(unmarshall(image as Record<string, AttributeValue>));

    const author = entity.PK.slice(PartitionKeyPrefix.length);
    const { timestamp } = SortKeyParsers.status(entity.SK);

    const status: Status = {
      author,
      timestamp,
      content: entity.content
    };

    const followDao = new FollowDAO();
    const statusDao = new StatusDAO();

    let cursor: string | undefined;

    do {
      const page = await followDao.getFollowers(author, 100, cursor);

      await statusDao.addStatusToFeeds(page.items, status);

      cursor = page.nextCursor;
    } while (cursor);
  }
};
