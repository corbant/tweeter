import { DynamoDBStreamHandler } from "aws-lambda";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { statusEntitySchema } from "../../db/schemas/status";
import { Status } from "../../models/status";
import { PartitionKeyPrefix, SortKeyParsers } from "../../db/keys";
import { FollowDAO } from "../../dao/FollowDAO";
import { AttributeValue } from "@aws-sdk/client-dynamodb";
import { SendMessageBatchCommand, SQSClient } from "@aws-sdk/client-sqs";
import { retryUnprocessed } from "../../dao/batchRetry";

const client = new SQSClient({});
const QUEUE_URL = process.env.QUEUE_URL;

export const handler: DynamoDBStreamHandler = async (event) => {
  if (!QUEUE_URL) {
    throw new Error("QUEUE_URL environment variable is not configured");
  }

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

    let cursor: string | undefined;
    do {
      const page = await followDao.getFollowers(author, 25 * 10, cursor);

      const followerBatches: string[][] = [];

      for (let i = 0; i < page.items.length; i += 25) {
        followerBatches.push(page.items.slice(i, i + 25));
      }

      if (followerBatches.length > 0) {
        const entries = followerBatches.map((followers, index) => ({
          Id: String(index),
          MessageBody: JSON.stringify({ status, followers })
        }));

        await retryUnprocessed(
          { QueueUrl: QUEUE_URL, Entries: entries },
          (request) => client.send(new SendMessageBatchCommand(request)),
          (response, request) => {
            const failed = response.Failed ?? [];
            if (failed.length === 0) {
              return undefined;
            }

            if (failed.some((entry) => entry.SenderFault)) {
              throw new Error("SQS rejected one or more feed-write messages");
            }

            const failedIds = new Set(
              failed.map((entry) => entry.Id).filter((id): id is string => id !== undefined)
            );
            const failedEntries = (request.Entries ?? []).filter(
              (entry) => entry.Id !== undefined && failedIds.has(entry.Id)
            );

            if (failedEntries.length !== failed.length) {
              throw new Error("SQS returned failures that could not be matched to sent messages");
            }

            return { QueueUrl: QUEUE_URL, Entries: failedEntries };
          },
          "SQS SendMessageBatch"
        );
      }

      cursor = page.nextCursor;
    } while (cursor);
  }
};
