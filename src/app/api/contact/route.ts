// POST /api/contact — save a contact message
import { NextRequest } from "next/server";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { EMAIL_RE } from "@/lib/utils";
import { jsonError } from "@/lib/server-utils";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const subject = String(body.subject ?? "").trim();
  const text = String(body.body ?? "").trim();

  if (name.length < 2) return jsonError("Please tell us your name", 422);
  if (!EMAIL_RE.test(email)) return jsonError("Enter a valid email address", 422);
  if (subject.length < 3) return jsonError("Subject is too short", 422);
  if (text.length < 10) return jsonError("Message must be at least 10 characters", 422);

  await db.insert(messages).values({ name, email, subject, body: text });
  return Response.json({ ok: true });
}
