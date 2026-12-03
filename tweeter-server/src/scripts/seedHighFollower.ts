import bcrypt from "bcryptjs";
import {
  BatchWriteCommand,
  UpdateCommand,
  type BatchWriteCommandInput
} from "@aws-sdk/lib-dynamodb";
import { dynamo } from "../db/client";
import { Keys } from "../db/keys";
import { followeeEntitySchema, followerEntitySchema } from "../db/schemas/follow";
import { retryUnprocessed } from "../dao/batchRetry";
import { UserDAO } from "../dao/UserDAO";
import { Variables } from "../utils/variables";

const BATCH_SIZE = 25;
const DEFAULT_FOLLOWER_COUNT = 10_000;
const DEFAULT_WRITE_RATE = 20;

type WriteRequest = NonNullable<BatchWriteCommandInput["RequestItems"]>[string][number];

const readPositiveInteger = (name: string, value: string | undefined, fallback?: number) => {
  const parsed = value === undefined && fallback !== undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
};

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const seedHighFollower = async () => {
  const tableArn = Variables.getTableArn();
  const targetAlias = process.env.SEED_FOLLOW_TARGET?.trim();
  const password = process.env.SEED_USER_PASSWORD;
  const count = readPositiveInteger(
    "SEED_FOLLOWER_COUNT",
    process.env.SEED_FOLLOWER_COUNT,
    DEFAULT_FOLLOWER_COUNT
  );
  const writeRate = Number(process.env.SEED_WRITE_RATE ?? DEFAULT_WRITE_RATE);

  if (!targetAlias || targetAlias.startsWith("@")) {
    throw new Error("Set SEED_FOLLOW_TARGET to an existing raw alias without an @ prefix");
  }
  if (!password) {
    throw new Error("Set SEED_USER_PASSWORD to the password for the generated test users");
  }
  if (!Number.isFinite(writeRate) || writeRate <= 0) {
    throw new Error("SEED_WRITE_RATE must be a positive number");
  }

  const userDao = new UserDAO();
  const targetUser = await userDao.getUser(targetAlias);
  if (!targetUser) {
    throw new Error(`Follow target ${targetAlias} does not exist`);
  }

  const aliases = Array.from({ length: count }, (_, index) => `testuser${index + 1}`);
  if (aliases.includes(targetAlias)) {
    throw new Error("Generated test user aliases unexpectedly include the follow target");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const relationships: WriteRequest[] = aliases.flatMap((alias) => [
    {
      PutRequest: {
        Item: followerEntitySchema.parse(Keys.follower(targetAlias, alias))
      }
    },
    {
      PutRequest: {
        Item: followeeEntitySchema.parse(Keys.followee(alias, targetAlias))
      }
    }
  ]);

  let lastBatchStartedAt = 0;
  const waitForWriteRate = async (itemCount: number) => {
    const minimumIntervalMs = (itemCount / writeRate) * 1000;
    const elapsedMs = Date.now() - lastBatchStartedAt;
    if (lastBatchStartedAt > 0 && elapsedMs < minimumIntervalMs) {
      await sleep(minimumIntervalMs - elapsedMs);
    }
  };

  const writeUsers = async () => {
    for (let index = 0; index < aliases.length; index++) {
      await waitForWriteRate(1);
      await userDao.createUser({
        firstName: "Test",
        lastName: `User ${index + 1}`,
        alias: aliases[index],
        passwordHash,
        imageKey: targetUser.imageKey
      });
      lastBatchStartedAt = Date.now();

      const completed = index + 1;
      if (completed % 1_000 === 0 || completed === aliases.length) {
        console.log(`Test users: ${completed}/${aliases.length} created`);
      }
    }
  };

  const writeBatches = async (items: WriteRequest[], operation: string) => {
    for (let index = 0; index < items.length; index += BATCH_SIZE) {
      const batch = items.slice(index, index + BATCH_SIZE);
      await waitForWriteRate(batch.length);

      const requestItems: NonNullable<BatchWriteCommandInput["RequestItems"]> = {
        [tableArn]: batch
      };
      await retryUnprocessed(
        requestItems,
        (request) => dynamo.send(new BatchWriteCommand({ RequestItems: request })),
        (response) => {
          const unprocessedItems = response.UnprocessedItems?.[tableArn];
          return unprocessedItems?.length ? { [tableArn]: unprocessedItems } : undefined;
        },
        operation
      );
      lastBatchStartedAt = Date.now();

      const completed = Math.min(index + batch.length, items.length);
      if (completed % 1_000 === 0 || completed === items.length) {
        console.log(`${operation}: ${completed}/${items.length} items written`);
      }
    }
  };

  console.log(
    `Creating ${count} test users and following ${targetAlias} (up to ${writeRate} writes/sec)`
  );
  await writeUsers();
  await writeBatches(relationships, "Follow relationships");

  await dynamo.send(
    new UpdateCommand({
      TableName: tableArn,
      Key: Keys.user(targetAlias),
      UpdateExpression: "ADD followerCount :count",
      ConditionExpression: "attribute_exists(PK)",
      ExpressionAttributeValues: { ":count": count }
    })
  );

  console.log(`Created ${count} test users following ${targetAlias}: testuser1-testuser${count}`);
};

seedHighFollower().catch((error: unknown) => {
  console.error("Failed to seed high-follower test data:", error);
  process.exitCode = 1;
});
