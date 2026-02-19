import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as apigw from "aws-cdk-lib/aws-apigateway";
import * as path from "path";
import { Construct } from "constructs";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";

export class DnsMxCheckStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const checkFn = new NodejsFunction(this, "DnsMxCheckFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      entry: path.join(__dirname, "..", "lambda", "index.ts"),
      handler: "handler",
      timeout: cdk.Duration.seconds(10),
      memorySize: 128,
      bundling: {
        minify: true,
        sourceMap: true,
      },
    });

    const api = new apigw.RestApi(this, "DnsMxCheckApi", {
      restApiName: "DNS MX Check API",
      description: "Validates email domains via DNS and MX record lookups.",
      deployOptions: {
        stageName: "prod",
      },
    });

    const checkResource = api.root.addResource("check");
    checkResource.addMethod(
      "POST",
      new apigw.LambdaIntegration(checkFn, {
        proxy: true,
      }),
    );

    new cdk.CfnOutput(this, "ApiUrl", {
      value: `${api.url}check`,
      description: "POST endpoint for email domain validation",
    });
  }
}
