import { createClient } from "@/lib/supabase/server";
import type { PortalUser } from "@/lib/types";

/** Returns the currently signed-in portal user, or null. */
export async function getPortalUser(): Promise<PortalUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (data) return data as PortalUser;

  // Self-heal: a valid auth session exists but the portal profile row does
  // not (e.g. the upsert failed during the OAuth callback). Retry it here
  // from the auth metadata so the user isn't stuck in a login loop.
  const meta = user.user_metadata ?? {};
  const discordId = meta.provider_id ?? meta.sub ?? user.id;
  const username =
    meta.full_name ?? meta.name ?? meta.preferred_username ?? "Player";
  const avatarUrl = meta.avatar_url ?? null;

  const { data: upserted, error } = await supabase.rpc("upsert_portal_user", {
    p_discord_id: String(discordId),
    p_username: String(username),
    p_avatar_url: avatarUrl ? String(avatarUrl) : null,
  });
  if (error) {
    console.error("Failed to upsert portal user:", error.message);
    return null;
  }

  return (upserted as PortalUser | null) ?? null;
}
