import { NextRequest, NextResponse } from "next/server";

type AzureField = { valueString?: string; valueNumber?: number; valueCurrency?: { amount?: number }; valueArray?: AzureField[]; valueObject?: Record<string, AzureField>; confidence?: number };
type AzureAnalyzeResponse = { status: string; analyzeResult?: { documents?: Array<{ fields?: Record<string, AzureField> }> } };

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_MULTIPART_BYTES = MAX_FILE_BYTES + 256 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const endpoint = process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT?.replace(/\/$/, "");
const apiKey = process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY;
const apiVersion = process.env.AZURE_DOCUMENT_INTELLIGENCE_API_VERSION || "2024-11-30";
const allowPublicUploads = process.env.AZURE_OCR_PUBLIC_UPLOADS_ENABLED === "true";

const globalForRateLimit = globalThis as typeof globalThis & { barakaOcrRateLimit?: Map<string, number[]> };
const requestTimes = globalForRateLimit.barakaOcrRateLimit ?? new Map<string, number[]>();
globalForRateLimit.barakaOcrRateLimit = requestTimes;

function fieldText(field?: AzureField) {
  return field?.valueString || "";
}

function parseResult(result: AzureAnalyzeResponse) {
  const fields = result.analyzeResult?.documents?.[0]?.fields || {};
  const items = fields.Items?.valueArray || [];
  const stock = items.map((item) => {
    const values = item.valueObject || {};
    const description = fieldText(values.Description) || fieldText(values.ProductCode);
    const quantity = values.Quantity?.valueNumber;
    return description ? (quantity ? String(quantity) + " x " : "") + description : "";
  }).filter(Boolean).join("\n");
  const fieldConfidences = [fields.VendorName?.confidence, fields.InvoiceId?.confidence, fields.InvoiceTotal?.confidence]
    .filter((value): value is number => typeof value === "number");
  const confidence = fieldConfidences.length
    ? Math.round(fieldConfidences.reduce((sum, value) => sum + value, 0) / fieldConfidences.length * 100)
    : undefined;

  return {
    supplier: fieldText(fields.VendorName) || fieldText(fields.SupplierName),
    invoiceNumber: fieldText(fields.InvoiceId),
    amount: String(fields.InvoiceTotal?.valueCurrency?.amount ?? fields.InvoiceTotal?.valueNumber ?? ""),
    stock,
    confidence,
  };
}

function hasValidImageSignature(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

async function readLimitedFormData(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) throw new Error("invalid_content_type");
  const statedLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(statedLength) && statedLength > MAX_MULTIPART_BYTES) throw new Error("payload_too_large");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing_body");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_MULTIPART_BYTES) {
      await reader.cancel();
      throw new Error("payload_too_large");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Response(body, { headers: { "content-type": contentType } }).formData();
}

function allowRequest(ip: string) {
  const now = Date.now();
  const recent = (requestTimes.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 4) return false;
  recent.push(now);
  requestTimes.set(ip, recent);
  if (requestTimes.size > 2_000) {
    for (const [key, times] of requestTimes) {
      if (times.every((time) => now - time >= 60_000)) requestTimes.delete(key);
    }
    while (requestTimes.size > 2_000) {
      const oldestKey = requestTimes.keys().next().value;
      if (oldestKey === undefined) break;
      requestTimes.delete(oldestKey);
    }
  }
  return true;
}

export async function POST(request: NextRequest) {
  // Azure processing is disabled unless deliberately enabled on the server.
  // The scanner falls back to local OCR when this route returns configured:false.
  if (!endpoint || !apiKey || !allowPublicUploads) return NextResponse.json({ configured: false });

  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedAddress = forwardedFor?.split(",").at(-1)?.trim();
  const ipHeader = request.headers.get("x-real-ip")?.trim() || forwardedAddress || "unknown";
  const clientIp = ipHeader.length <= 64 && /^[0-9a-fA-F:.]+$/.test(ipHeader) ? ipHeader : "unknown";
  if (!allowRequest(clientIp)) {
    return NextResponse.json({ error: "Too many bill scans. Wait a minute and try again." }, {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }

  let formData: FormData;
  try {
    formData = await readLimitedFormData(request);
  } catch (error) {
    if (error instanceof Error && error.message === "payload_too_large") {
      return NextResponse.json({ error: "Bill image must be 8 MB or smaller." }, { status: 413 });
    }
    return NextResponse.json({ error: "Upload a supported bill image." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "A bill image is required." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_FILE_BYTES || !ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: "Upload a JPG, PNG, or WebP image up to 8 MB." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidImageSignature(file.type, bytes)) {
    return NextResponse.json({ error: "The uploaded file does not match its image type." }, { status: 400 });
  }

  let azureOrigin: URL;
  try {
    azureOrigin = new URL(endpoint);
    if (azureOrigin.protocol !== "https:") throw new Error("HTTPS is required");
  } catch {
    return NextResponse.json({ error: "Invoice analysis is not configured correctly." }, { status: 503 });
  }

  const analyzeUrl = new URL(
    "/documentintelligence/documentModels/prebuilt-invoice:analyze?api-version=" + encodeURIComponent(apiVersion),
    azureOrigin,
  );
  const deadline = Date.now() + 9_000;
  try {
    const response = await fetch(analyzeUrl, {
      method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": apiKey, "Content-Type": file.type },
      body: bytes,
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return NextResponse.json({ error: "Invoice analysis could not start." }, { status: 502 });

    const operationLocation = response.headers.get("Operation-Location");
    if (!operationLocation) return NextResponse.json({ error: "Invoice analysis did not return a result location." }, { status: 502 });
    const operationUrl = new URL(operationLocation);
    if (operationUrl.protocol !== "https:" || operationUrl.origin !== azureOrigin.origin) {
      return NextResponse.json({ error: "Invoice analysis returned an invalid result location." }, { status: 502 });
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await new Promise((resolve) => setTimeout(resolve, Math.min(500, remaining)));
      const resultResponse = await fetch(operationUrl, {
        headers: { "Ocp-Apim-Subscription-Key": apiKey },
        signal: AbortSignal.timeout(Math.max(1_000, Math.min(4_000, deadline - Date.now()))),
      });
      if (!resultResponse.ok) return NextResponse.json({ error: "Invoice analysis result could not be read." }, { status: 502 });
      const result = await resultResponse.json() as AzureAnalyzeResponse;
      if (result.status === "succeeded") return NextResponse.json({ configured: true, ...parseResult(result) });
      if (result.status === "failed") return NextResponse.json({ error: "The bill could not be read. Review its details manually." }, { status: 422 });
    }
    return NextResponse.json({ error: "Invoice analysis timed out. Try the local scan again." }, { status: 504 });
  } catch {
    return NextResponse.json({ error: "Invoice analysis is temporarily unavailable." }, { status: 502 });
  }
}
