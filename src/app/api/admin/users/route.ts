import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const ALLOWED_ROLES = new Set([
  "Finance Manager",
  "Procurement Manager",
  "Inventory Manager",
  "Operations Employee",
  "Accountant",
]);
const MAX_BODY_BYTES = 16 * 1024;

async function readBoundedJson(request: NextRequest): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") || "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) throw new Error("invalid_content_type");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing_body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("payload_too_large");
    }
    chunks.push(part.value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const parsed: unknown = JSON.parse(new TextDecoder().decode(body));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid_json_shape");
  return parsed as Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !supabaseUrl) {
    return NextResponse.json({ error: "User administration is not configured on the server." }, { status: 503 });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "The user details are too large." }, { status: 413 });
  }

  let sessionClient;
  try {
    sessionClient = await createClient();
  } catch {
    return NextResponse.json({ error: "Sign-in is not configured." }, { status: 503 });
  }

  const { data: { user }, error: userError } = await sessionClient.auth.getUser();
  if (userError || !user) return NextResponse.json({ error: "You must be signed in." }, { status: 401 });

  const { data: profile, error: profileError } = await sessionClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profileError || !profile || !["Administrator", "Executive Management"].includes(profile.role)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error instanceof Error && error.message === "payload_too_large") {
      return NextResponse.json({ error: "The user details are too large." }, { status: 413 });
    }
    return NextResponse.json({ error: "Provide valid JSON user details." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const role = typeof body.role === "string" ? body.role : "Operations Employee";

  if (!email || !password || !fullName) {
    return NextResponse.json({ error: "Full name, email, and password are required." }, { status: 400 });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid work email address." }, { status: 400 });
  }
  if (fullName.length > 120) {
    return NextResponse.json({ error: "Full name must be 120 characters or fewer." }, { status: 400 });
  }
  if (password.length < 12 || password.length > 128) {
    return NextResponse.json({ error: "Password must be between 12 and 128 characters." }, { status: 400 });
  }
  if (!ALLOWED_ROLES.has(role)) {
    return NextResponse.json({ error: "Choose an allowed operational role." }, { status: 400 });
  }

  const admin = createSupabaseClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    return NextResponse.json({ error: "The user could not be created with these details." }, { status: 400 });
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update({ full_name: fullName, role })
    .eq("id", data.user.id)
    .select("id")
    .single();
  if (updateError) {
    const { error: rollbackError } = await admin.auth.admin.deleteUser(data.user.id);
    return NextResponse.json({
      error: rollbackError
        ? "The profile could not be saved and account cleanup needs administrator review."
        : "The user profile could not be saved. No account was created.",
    }, { status: 500 });
  }

  return NextResponse.json({ user: { id: data.user.id, email: data.user.email } }, { status: 201 });
}
