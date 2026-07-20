import "server-only";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StaffRole, StaffSession } from "@/lib/types";

export const STAFF_COOKIE = "beesim_staff_session";
const SESSION_HOURS = 24;

/** Validates the staff session cookie. Returns null when missing/expired. */
export async function getStaffSession(): Promise<StaffSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE)?.value;
  if (!token) return null;

  const admin = createAdminClient();
  const { data: session } = await admin
    .from("staff_sessions")
    .select("staff_id, session_token, expires_at")
    .eq("session_token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!session) return null;

  const { data: staff } = await admin
    .from("staff_accounts")
    .select("id, role")
    .eq("id", session.staff_id)
    .maybeSingle();

  if (!staff) return null;

  return {
    staff_id: staff.id,
    role: staff.role as StaffRole,
    token: session.session_token,
    expires_at: session.expires_at,
  };
}

/**
 * Issues a new staff session and sets the httpOnly cookie. The cached
 * auto-login lives ONLY until the passcode's own expiry — never a fresh
 * 24h window beyond it. Falls back to 24h when no expiry is supplied.
 */
export async function createStaffSession(
  staffId: string,
  passcodeExpiresAt?: string | null
): Promise<void> {
  const admin = createAdminClient();
  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  const expires = passcodeExpiresAt
    ? new Date(passcodeExpiresAt)
    : new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);

  await admin.from("staff_sessions").insert({
    staff_id: staffId,
    session_token: token,
    expires_at: expires.toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(STAFF_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires,
    path: "/",
  });
}

/** Destroys the current staff session (db row + cookie). */
export async function destroyStaffSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE)?.value;
  if (token) {
    const admin = createAdminClient();
    await admin.from("staff_sessions").delete().eq("session_token", token);
  }
  cookieStore.delete(STAFF_COOKIE);
}
