# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   type-check the project
* `npm run watch`   watch for changes and type-check
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

## Tweeter deployment configuration

Create an SSM Parameter Store `SecureString` containing a strong random JWT secret
in the stack's AWS account and region. The default parameter name is
`/tweeter/jwt-secret`. The secret value is read at runtime and is not embedded in
the CloudFormation template.

S3 profile-image uploads are configured for the local Vite origin,
`http://localhost:5173`. No production web origin is needed for this project.

## Preparing the scrolling passoff data

The stack does not create demo users or statuses automatically. To populate an
existing user's Story tab with more than ten items, set `TABLE_ARN` to the
`TweeterTableArn` stack output and `SEED_USER_ALIAS` to that user's raw alias,
then run `npm run seed:statuses` from this directory. This opt-in command creates
12 scrolling test statuses and does not run during deployment.
