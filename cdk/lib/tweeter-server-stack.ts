import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import * as path from "path";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Architecture, Runtime } from "aws-cdk-lib/aws-lambda";
import * as apigateway from "aws-cdk-lib/aws-apigatewayv2";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sources from "aws-cdk-lib/aws-lambda-event-sources";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import {
  HttpLambdaAuthorizer,
  HttpLambdaResponseType
} from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { Duration } from "aws-cdk-lib/core";
import { HttpNoneAuthorizer } from "aws-cdk-lib/aws-apigatewayv2";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as ssm from "aws-cdk-lib/aws-ssm";

interface Props extends cdk.StackProps {
  projectRoot?: string;
}

export class TweeterServerStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: Props) {
    super(scope, id, props);

    const table = new dynamodb.Table(this, "TweeterTable", {
      partitionKey: {
        name: "PK",
        type: dynamodb.AttributeType.STRING
      },
      sortKey: {
        name: "SK",
        type: dynamodb.AttributeType.STRING
      },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      writeCapacity: 25,
      readCapacity: 25,
      stream: dynamodb.StreamViewType.NEW_IMAGE
    });

    new cdk.CfnOutput(this, "TweeterTableArn", {
      value: table.tableArn,
      description: "DynamoDB table ARN for administrative scripts"
    });

    const imageBucket = new s3.Bucket(this, "ImageBucket", {
      blockPublicAccess: new s3.BlockPublicAccess({
        blockPublicAcls: true,
        ignorePublicAcls: true,
        blockPublicPolicy: false,
        restrictPublicBuckets: false
      }),
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,

      cors: [
        {
          allowedOrigins: ["http://localhost:5173"],
          allowedMethods: [s3.HttpMethods.POST],
          allowedHeaders: ["*"],
          maxAge: 300
        }
      ],

      lifecycleRules: [
        {
          prefix: "temp/profile-images/",
          expiration: cdk.Duration.days(1)
        }
      ]
    });

    imageBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ["s3:GetObject"],
        resources: [imageBucket.arnForObjects("profiles/*")],
        principals: [new iam.AnyPrincipal()]
      })
    );

    const projectRoot = props?.projectRoot;
    const jwtSecretParameterName = "/tweeter/jwt-secret";
    const jwtSecretParameter = ssm.StringParameter.fromStringParameterName(
      this,
      "JwtSecretParameter",
      jwtSecretParameterName
    );
    const jwtEnvironment = {
      JWT_SECRET_PARAM: jwtSecretParameterName
    };
    const grantJwtSecretAccess = (fn: NodejsFunction) => {
      jwtSecretParameter.grantRead(fn);
      fn.addToRolePolicy(
        new iam.PolicyStatement({
          actions: ["kms:Decrypt"],
          resources: ["*"],
          conditions: {
            StringEquals: {
              "kms:ViaService": `ssm.${this.region}.${this.urlSuffix}`,
              "kms:EncryptionContext:PARAMETER_ARN": `arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${jwtSecretParameterName}`
            }
          }
        })
      );
    };

    const imageEnvironment = {
      IMAGE_BUCKET_NAME: imageBucket.bucketName
    };
    const defaultLambdaConfig = {
      memorySize: 256,
      timeout: Duration.seconds(30)
    };

    const getProfileLambda = new NodejsFunction(this, "ProfileLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/users/getProfile.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    table.grantReadData(getProfileLambda);

    const getFolloweesLambda = new NodejsFunction(this, "FolloweesLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/follows/listFollowees.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    table.grantReadData(getFolloweesLambda);

    const getFollowersLambda = new NodejsFunction(this, "FollowersLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/follows/listFollowers.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    table.grantReadData(getFollowersLambda);

    const getIsFollowingLambda = new NodejsFunction(this, "IsFollowingLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(
        __dirname,
        "../../tweeter-server/src/handlers/follows/getFollowingStatus.ts"
      ),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn
      }
    });

    table.grantReadData(getIsFollowingLambda);

    const followLambda = new NodejsFunction(this, "FollowLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/follows/follow.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn
      }
    });

    table.grantWriteData(followLambda);
    table.grant(followLambda, "dynamodb:TransactWriteItems");

    const unfollowLambda = new NodejsFunction(this, "UnfollowLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/follows/unfollow.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn
      }
    });

    table.grantWriteData(unfollowLambda);
    table.grant(unfollowLambda, "dynamodb:TransactWriteItems");

    const getFeedLambda = new NodejsFunction(this, "FeedLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/statuses/listFeed.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    table.grantReadData(getFeedLambda);

    const getStoryLambda = new NodejsFunction(this, "StoryLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/statuses/listStatuses.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    table.grantReadData(getStoryLambda);

    const createStatusLambda = new NodejsFunction(this, "StatusLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/statuses/createStatus.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: {
        TABLE_ARN: table.tableArn
      }
    });

    table.grantWriteData(createStatusLambda);

    const loginLambda = new NodejsFunction(this, "LoginLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/auth/login.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 512,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment,
        ...jwtEnvironment
      }
    });

    table.grantReadData(loginLambda);
    grantJwtSecretAccess(loginLambda);

    const logoutLambda = new NodejsFunction(this, "LogoutLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/auth/logout.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 128,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment
      }
    });

    const registerLambda = new NodejsFunction(this, "RegisterLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/auth/register.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 512,
      environment: {
        TABLE_ARN: table.tableArn,
        ...imageEnvironment,
        ...jwtEnvironment
      }
    });

    table.grantWriteData(registerLambda);
    imageBucket.grantRead(registerLambda, "temp/profile-images/*");
    imageBucket.grantPut(registerLambda, "profiles/*");
    grantJwtSecretAccess(registerLambda);

    const uploadImageLambda = new NodejsFunction(this, "UploadImageLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/images/uploadImage.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      environment: imageEnvironment
    });

    imageBucket.grantPut(uploadImageLambda, "temp/profile-images/*");

    const feedWriteDlq = new sqs.Queue(this, "FeedWriteDlq", {
      retentionPeriod: Duration.days(14)
    });

    const feedWriteQueue = new sqs.Queue(this, "FeedWriteQueue", {
      visibilityTimeout: Duration.seconds(180),
      deadLetterQueue: {
        queue: feedWriteDlq,
        maxReceiveCount: 5
      }
    });

    const dispatchFeedWritesLambda = new NodejsFunction(this, "DispatchFeedWritesLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(
        __dirname,
        "../../tweeter-server/src/handlers/statuses/dispatchFeedWrites.ts"
      ),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 512,
      environment: {
        TABLE_ARN: table.tableArn,
        QUEUE_URL: feedWriteQueue.queueUrl
      }
    });

    table.grantReadData(dispatchFeedWritesLambda);
    feedWriteQueue.grantSendMessages(dispatchFeedWritesLambda);

    dispatchFeedWritesLambda.addEventSource(
      new sources.DynamoEventSource(table, {
        startingPosition: lambda.StartingPosition.LATEST,
        batchSize: 10,
        retryAttempts: 3,
        bisectBatchOnError: true,
        filters: [
          lambda.FilterCriteria.filter({
            eventName: lambda.FilterRule.isEqual("INSERT"),
            dynamodb: {
              Keys: {
                SK: {
                  S: lambda.FilterRule.beginsWith("STATUS#")
                }
              }
            }
          })
        ]
      })
    );

    const feedWriterLambda = new NodejsFunction(this, "FeedWriterLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/statuses/feedWriter.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 512,
      environment: {
        TABLE_ARN: table.tableArn
      }
    });

    feedWriteQueue.grantConsumeMessages(feedWriterLambda);
    table.grantWriteData(feedWriterLambda);

    feedWriterLambda.addEventSource(
      new sources.SqsEventSource(feedWriteQueue, {
        batchSize: 3,
        maxConcurrency: 2,
        reportBatchItemFailures: true
      })
    );

    const authorizerLambda = new NodejsFunction(this, "AuthorizerLambda", {
      runtime: Runtime.NODEJS_LATEST,
      entry: path.join(__dirname, "../../tweeter-server/src/handlers/auth/authorizer.ts"),
      handler: "handler",
      projectRoot,
      architecture: Architecture.ARM_64,
      ...defaultLambdaConfig,
      memorySize: 256,
      timeout: Duration.seconds(10),
      environment: jwtEnvironment
    });
    grantJwtSecretAccess(authorizerLambda);

    const authorizer = new HttpLambdaAuthorizer("ApiAuthorizer", authorizerLambda, {
      responseTypes: [HttpLambdaResponseType.SIMPLE],
      identitySource: ["$request.header.Authorization"],
      resultsCacheTtl: Duration.seconds(0)
    });

    const noAuthorizer = new HttpNoneAuthorizer();

    const httpApi = new apigateway.HttpApi(this, "TweeterApi", {
      corsPreflight: {
        allowHeaders: ["Authorization", "Content-Type"],
        allowMethods: [
          apigateway.CorsHttpMethod.GET,
          apigateway.CorsHttpMethod.POST,
          apigateway.CorsHttpMethod.PUT,
          apigateway.CorsHttpMethod.DELETE
        ],
        allowOrigins: ["*"],
        maxAge: cdk.Duration.days(10)
      },
      defaultAuthorizer: authorizer
    });

    const httpApiUrl = new cdk.CfnOutput(this, "TweeterApiUrl", {
      value: httpApi.url!,
      description: "Base URL for the Tweeter API"
    });

    // GET /users/{alias}
    const getProfileRoute = httpApi.addRoutes({
      path: "/users/{alias}",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("ProfileLambdaIntegration", getProfileLambda)
    });
    // GET /users/{alias}/followers
    const getFollowersRoute = httpApi.addRoutes({
      path: "/users/{alias}/followers",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("FollowersLambdaIntegration", getFollowersLambda)
    });

    // GET /users/{alias}/followees
    const getFolloweesRoute = httpApi.addRoutes({
      path: "/users/{alias}/followees",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("FolloweesLambdaIntegration", getFolloweesLambda)
    });
    // GET /me/following/{alias}
    const getIsFollowingRoute = httpApi.addRoutes({
      path: "/me/following/{alias}",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("IsFollowingLambdaIntegration", getIsFollowingLambda)
    });
    // PUT /me/following/{alias}
    const followUserRoute = httpApi.addRoutes({
      path: "/me/following/{alias}",
      methods: [apigateway.HttpMethod.PUT],
      integration: new HttpLambdaIntegration("FollowUserLambdaIntegration", followLambda)
    });
    // DELETE /me/following/{alias}
    const unfollowUserRoute = httpApi.addRoutes({
      path: "/me/following/{alias}",
      methods: [apigateway.HttpMethod.DELETE],
      integration: new HttpLambdaIntegration("UnfollowUserLambdaIntegration", unfollowLambda)
    });
    // GET /users/{alias}/feed
    const getFeedRoute = httpApi.addRoutes({
      path: "/users/{alias}/feed",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("FeedLambdaIntegration", getFeedLambda)
    });
    // GET /users/{alias}/story
    const getStoryRoute = httpApi.addRoutes({
      path: "/users/{alias}/story",
      methods: [apigateway.HttpMethod.GET],
      integration: new HttpLambdaIntegration("StoryLambdaIntegration", getStoryLambda)
    });
    // POST /me/statuses
    const postStatusRoute = httpApi.addRoutes({
      path: "/me/statuses",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("StatusLambdaIntegration", createStatusLambda)
    });

    // POST /auth/login
    const loginRoute = httpApi.addRoutes({
      path: "/auth/login",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("LoginLambdaIntegration", loginLambda),
      authorizer: noAuthorizer
    });
    // POST /auth/register
    const registerRoute = httpApi.addRoutes({
      path: "/auth/register",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("RegisterLambdaIntegration", registerLambda),
      authorizer: noAuthorizer
    });
    // POST /auth/logout
    const logoutRoute = httpApi.addRoutes({
      path: "/auth/logout",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("LogoutLambdaIntegration", logoutLambda)
    });
    // POST /images/upload
    const uploadImageRoute = httpApi.addRoutes({
      path: "/images/upload",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration("UploadImageLambdaIntegration", uploadImageLambda),
      authorizer: noAuthorizer
    });
  }
}
