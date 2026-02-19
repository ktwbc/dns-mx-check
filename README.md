# dns-mx-check

An AWS Lambda service that validates whether an email address is likely deliverable by checking the domain's DNS and MX records. Deployed with CDK.

## How It Works

Given an email address, the service:

1. **Extracts the domain** from the email (everything after `@`)
2. **DNS check** — resolves the domain to confirm it exists at all
3. **MX check** — if DNS exists, looks up MX (mail exchange) records to confirm the domain can receive email
4. **`deliverable`** — `true` only if both checks pass

## API

**POST** `/check`

### Request

```json
{
  "email": "user@gmail.com"
}
```

### Response

```json
{
  "email": "user@gmail.com",
  "domain": "gmail.com",
  "dnsExists": true,
  "mxRecords": [
    { "priority": 5, "exchange": "gmail-smtp-in.l.google.com" },
    { "priority": 10, "exchange": "alt1.gmail-smtp-in.l.google.com" }
  ],
  "hasMxRecords": true,
  "deliverable": true
}
```

When a check fails, an `error` field is included:

```json
{
  "email": "user@fakedomain12345.xyz",
  "domain": "fakedomain12345.xyz",
  "dnsExists": false,
  "mxRecords": [],
  "hasMxRecords": false,
  "deliverable": false,
  "error": "No DNS records found for domain \"fakedomain12345.xyz\"."
}
```

## Project Structure

```
bin/app.ts                 # CDK app entry point
lib/dns-mx-check-stack.ts  # CDK stack (Lambda + API Gateway)
lambda/index.ts            # Lambda handler
```

## Prerequisites

- Node.js 20+
- AWS CLI configured with credentials
- CDK bootstrapped in target account/region (`npx cdk bootstrap`)

## Setup

```bash
npm install
```

## Deploy

```bash
npm run deploy
```

After deployment, the `ApiUrl` output will print the endpoint URL. Use it like:

```bash
curl -X POST https://<api-id>.execute-api.<region>.amazonaws.com/prod/check \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

## Other Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Type-check TypeScript |
| `npm run synth` | Synthesize CloudFormation template |
| `npm run diff` | Compare deployed stack with local changes |
| `npm run deploy` | Deploy stack to AWS |
