import { Status } from "../../models/status";
import { StatusDAO } from "../../dao/StatusDAO";
import { BatchProcessor, EventType, processPartialResponse } from "@aws-lambda-powertools/batch";
import type { SQSHandler, SQSRecord } from "aws-lambda";

const processor = new BatchProcessor(EventType.SQS);

const statusDao = new StatusDAO();

const recordHandler = async (record: SQSRecord): Promise<void> => {
  const message: { status: Status; followers: string[] } = JSON.parse(record.body);
  const { status, followers } = message;

  await statusDao.addStatusToFeeds(followers, status);
};

export const handler: SQSHandler = async (event, context) =>
  processPartialResponse(event, recordHandler, processor, {
    context,
    throwOnFullBatchFailure: false
  });
