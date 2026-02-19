#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { DnsMxCheckStack } from "../lib/dns-mx-check-stack";

const app = new cdk.App();
new DnsMxCheckStack(app, "DnsMxCheckStack", {
  description: "Email domain DNS and MX record validation service",
});
