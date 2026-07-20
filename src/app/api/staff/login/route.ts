import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStaffSession } from "@/lib/staff-auth";
import { rateLimit } from "@/lib/rate-limit";
import type { StaffAccount } from "@/lib/types";

const INVALID_MSG =
  "Invalid or expired password. Use !password in the BeeSimulator Discord to get a new one.";

export async function POST(req: NextRequest) {
  try {
    // Rate limit: 5 attempts per IP per 15 minutes.
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const { allowed, retryAfterSeconds } = rateLimit(
      `staff-login:${ip}`,
      5,
      15 * 60 * 1000
    );
    if (!allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password || password.length > 128) {
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: candidates } = await admin
      .from("staff_accounts")
      .select("*")
      .not("password_hash", "is", null)
      .gt("password_expires_at", new Date().toISOString());

    // bcrypt-compare against every unexpired OTP (the set of staff is small).
    const match = (candidates as StaffAccount[] | null)?.find(
      (account) =>
        account.password_hash && bcrypt.compareSync(password, account.password_hash)
    );

    if (!match) {
      return NextResponse.json({ error: INVALID_MSG }, { status: 401 });
    }

    // The cached session may only live until the passcode's own expiry —
    // capture it before the OTP is wiped.
    const passcodeExpiresAt = match.password_expires_at;

    // Single-use: invalidate the OTP immediately on successful login.
    await admin
      .from("staff_accounts")
      .update({ password_hash: null, password_expires_at: null })
      .eq("id", match.id);

    await createStaffSession(match.id, passcodeExpiresAt);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
