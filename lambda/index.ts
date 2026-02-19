import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { promises as dnsPromises } from "dns";

interface MxRecord {
  priority: number;
  exchange: string;
}

interface RequestBody {
  email: string;
}

interface CheckResult {
  email: string;
  domain: string;
  dnsExists: boolean;
  mxRecords: MxRecord[];
  hasMxRecords: boolean;
  deliverable: boolean;
  error?: string;
}

function extractDomain(email: string): string | null {
  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }
  return parts[1].toLowerCase();
}

async function checkDns(domain: string): Promise<boolean> {
  try {
    const addresses = await dnsPromises.resolve(domain);
    return addresses.length > 0;
  } catch {
    // If resolve fails, try resolveAny as a fallback — some domains
    // only have MX/CNAME records and no A/AAAA records.
    try {
      const records = await dnsPromises.resolveAny(domain);
      return records.length > 0;
    } catch {
      return false;
    }
  }
}

async function checkMx(domain: string): Promise<MxRecord[]> {
  try {
    const records = await dnsPromises.resolveMx(domain);
    // Sort by priority (lower = higher priority)
    return records.sort((a, b) => a.priority - b.priority);
  } catch {
    return [];
  }
}

export async function handler(
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> {
  const headers = {
    "Content-Type": "application/json",
  };

  // Only accept POST
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed. Use POST." }),
    };
  }

  // Parse body
  let body: RequestBody;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Invalid JSON in request body." }),
    };
  }

  if (!body.email || typeof body.email !== "string") {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        error: 'Missing or invalid "email" field in request body.',
      }),
    };
  }

  const email = body.email.trim();
  const domain = extractDomain(email);

  if (!domain) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        error: "Invalid email format. Expected user@domain.",
      }),
    };
  }

  // Run DNS and MX checks
  const dnsExists = await checkDns(domain);

  let mxRecords: MxRecord[] = [];
  let hasMxRecords = false;

  if (dnsExists) {
    mxRecords = await checkMx(domain);
    hasMxRecords = mxRecords.length > 0;
  }

  const deliverable = dnsExists && hasMxRecords;

  const result: CheckResult = {
    email,
    domain,
    dnsExists,
    mxRecords,
    hasMxRecords,
    deliverable,
  };

  if (!dnsExists) {
    result.error = `No DNS records found for domain "${domain}".`;
  } else if (!hasMxRecords) {
    result.error = `Domain "${domain}" exists but has no MX records.`;
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify(result, null, 2),
  };
}
