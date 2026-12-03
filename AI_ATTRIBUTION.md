# AI Attribution Log

## Project

Tweeter

## AI Assistance

GitHub Copilot was used as an AI coding assistant. It provided both code edits and technical guidance. The sections below distinguish those activities.

## Code Directly Edited by AI

Copilot directly edited or created the following files during the session:

- Created this [AI_ATTRIBUTION.md](./AI_ATTRIBUTION.md).
- Readded frontend service classes:
  - [UserService.ts](./tweeter-web/src/model/service/UserService.ts)
  - [StatusService.ts](./tweeter-web/src/model/service/StatusService.ts)
  - [FollowService.ts](./tweeter-web/src/model/service/FollowService.ts)
- Added and later removed temporary compatibility and test-environment changes in shared/frontend model and service files.
- Updated [ServerFacade.ts](./tweeter-web/src/lib/ServerFacade.ts) for URL handling and constructor injection.
- Updated [ClientCommunicator.ts](./tweeter-web/src/lib/ClientCommunicator.ts) to handle empty successful responses and report HTTP failures. The student later undid these changes.
- Updated [AuthStorage.ts](./tweeter-web/src/lib/AuthStorage.ts) while separating bearer-token storage from React user state.
- Updated [UserInfoProvider.tsx](./tweeter-web/src/components/userInfo/UserInfoProvider.tsx) to remove auth-token state and revise profile storage.
- Updated [userNavigation.ts](./tweeter-web/src/userNavigation.ts) to remove auth-token arguments.
- Updated [UserItem.tsx](./tweeter-web/src/components/userItem/UserItem.tsx) to use `UserSummary`.
- Updated login, register, and status-creation Lambda handlers to parse JSON request bodies before Zod validation.
- Updated [vite.config.ts](./tweeter-web/vite.config.ts) to load and define environment variables.
- Updated Jest configuration and setup for `babel-jest`, `isomorphic-fetch`, and `dotenv`.
- Updated existing navbar, post-status, and post-status component tests after the `AuthToken` object was removed.
- Created:
  - [ServerFacade.integration.test.ts](./tweeter-web/test/lib/ServerFacade.integration.test.ts)
  - [StatusService.integration.test.ts](./tweeter-web/test/presenter/StatusService.integration.test.ts)
- Updated [tweeter-server-stack.ts](./cdk/lib/tweeter-server-stack.ts) to configure the image bucket, upload route, Lambda environment, and scoped S3 permissions.
- Updated [ImageDAO.ts](./tweeter-server/src/dao/ImageDAO.ts), [ImageService.ts](./tweeter-server/src/services/ImageService.ts), and [uploadImage.ts](./tweeter-server/src/handlers/images/uploadImage.ts) for default AWS region resolution, image-key extensions, and awaiting upload URL creation.
- Updated [UserService.ts](./tweeter-server/src/services/UserService.ts) and its auth/profile handlers to provide the image service where required.
- Updated [image.ts](./tweeter-server/src/utils/image.ts) and [variables.ts](./tweeter-server/src/utils/variables.ts) to build image URLs using the configured bucket name and `AWS_REGION`.
- Updated [tweeter-server-stack.ts](./cdk/lib/tweeter-server-stack.ts) to allow public reads only for `profiles/*`, keep temporary uploads private, and allow pre-registration uploads without JWT authorization.
- Updated [ServerFacade.ts](./tweeter-web/src/lib/ServerFacade.ts), frontend [UserService.ts](./tweeter-web/src/model/service/UserService.ts), [RegisterPresenter.ts](./tweeter-web/src/presenter/RegisterPresenter.ts), and [Register.tsx](./tweeter-web/src/components/authentication/register/Register.tsx) to upload images to S3 using a presigned POST before registration.
- Updated [ServerFacade.integration.test.ts](./tweeter-web/test/lib/ServerFacade.integration.test.ts) and created [ServerFacade.uploadImage.test.ts](./tweeter-web/test/lib/ServerFacade.uploadImage.test.ts) for the upload-before-registration flow.
- Created [seedHighFollower.ts](./tweeter-server/src/scripts/seedHighFollower.ts) and added the `seed:high-follower` command to [cdk/package.json](./cdk/package.json).
- Updated [batchRetry.ts](./tweeter-server/src/dao/batchRetry.ts) so retry callbacks can inspect the request that produced a partial failure, and applied it to retry failed SQS send-batch entries in the feed dispatcher (now named [dispatchFeedWrites.ts](./tweeter-server/src/handlers/statuses/dispatchFeedWrites.ts)).
- Updated [tweeter-server-stack.ts](./cdk/lib/tweeter-server-stack.ts) to configure the feed-write queue's dead-letter queue, visibility timeout, and worker concurrency cap.

Several edits were later changed or reversed by the student or corrected based on later requirements.

## Guidance and Discussion Provided by AI

Copilot provided the following guidance but did not necessarily edit the corresponding code:

- Compared keeping service adapters against replacing them with direct facade calls.
- Explained constructor injection and shared facade instances.
- Recommended how `UserInfoPresenter` could fetch one profile instead of separate follow-count requests.
- Explained the design of local profile storage and separate bearer-token storage.
- Explained Vite `.env` loading and `VITE_*` browser variables.
- Diagnosed invalid relative URL construction and explained correct endpoint construction.
- Explained that API Gateway request bodies arrive as JSON strings and must be parsed before Zod validation.
- Explained Zod query-parameter coercion for numeric `limit` values.
- Explained that TypeScript generic response types cannot be inspected at runtime.
- Reviewed the CDK HTTP API stack and identified CORS, authorizer, route, CfnOutput, and upload considerations.
- Explained why HTTP API `HttpLambdaIntegration` does not expose REST API integration responses.
- Explained AWS OpenAPI extensions, API export/re-import behavior, and HTTP API import limitations.
- Discussed stateful fake-data behavior across separate Lambda instances.
- Explained Jest/jsdom `fetch` needs and helped configure `isomorphic-fetch`.
- Discussed Jest compatibility with `import.meta.env`, dotenv loading, constructor injection, and mocking options.
- Explained the benefits and drawbacks of a window-based environment variable and recommended against it.
- Reviewed recent authorizer changes and identified that unexpected token-verification errors were being converted into unauthorized responses.
- Discussed S3 permissions and Lambda environment configuration, including the distinction between Lambda IAM permissions and browser access to objects in a private bucket.
- Discussed dependency injection for image handling and the AWS SDK's default region provider.
- Discussed public profile-image access versus private temporary uploads, including bucket policy scope and browser upload CORS.
- Discussed the status fan-out performance targets, DynamoDB capacity tradeoffs, fan-out-on-read, and the choice to use DynamoDB Streams with SQS for chunked feed writes.
- Explained SQS batch sending, partial failures, retries, Powertools batch processing, and the distinction between Lambda concurrency limits and strict WCU rate limiting.

## Human Contributions

The student:

- Made final implementation decisions.
- Reviewed, applied, modified, or rejected AI-generated edits.
- Selected API endpoints and deployment settings.
- Integrated and revised the SQS feed dispatcher and worker wiring, and chose the pass-off concurrency settings.
- Provided AWS credentials and deployment context.
- Ran Vite builds, Jest tests, CDK commands, and API Gateway operations.
- Made final changes to their code and tests.

## Verification

At different points, Copilot ran or discussed:

- Frontend Vite/TypeScript builds.
- CDK build and synthesis.
- Jest integration tests.
- AWS CDK and API Gateway CLI operations.
- Frontend production build, focused image-upload test, server TypeScript check, CDK build, and CDK synthesis for the image-upload integration; these checks passed at the time they were run. The synthesized bucket policy limits public reads to `profiles/*`.
- Server TypeScript check, CDK build, and CDK synthesis after the SQS retry and queue configuration changes; these checks passed at the time they were run.

Verification is not a guarantee that every change listed above remains in the final project because the student changed the code throughout the milestone.

## ChatGPT Guidance and Discussion

ChatGPT discussed design choices and provided examples. This was guidance only; ChatGPT did not directly edit project files. The student decided what to apply and made any resulting code changes.

Topics included:

- **Authentication:** JWTs in cookies or `localStorage`, cross-origin behavior, `jose`, `bcryptjs`, and SSM.
- **Data design:** DynamoDB single-table keys and entities, DAOs, domain models, and response DTOs.
- **Validation and services:** Zod Mini, request parsing, service responsibilities, and error handling.
- **Pagination and relationships:** Limits, opaque cursors, follow records, and atomic DynamoDB transactions.
- **Feeds:** Fan-out-on-write and `BatchGetItem` reads.
- **Images and AWS:** Presigned POST uploads, image validation and finalization, CDK bucket setup, separate API/S3 CORS, and scoped IAM permissions.

Examples and recommendations were not necessarily implemented.
