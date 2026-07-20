import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Discord OAuth2 callback: exchanges the code, upserts the portal user. */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/support";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const meta = user.user_metadata ?? {};
        const discordId = meta.provider_id ?? meta.sub ?? user.id;
        const username =
          meta.full_name ?? meta.name ?? meta.preferred_username ?? "Player";
        const avatarUrl = meta.avatar_url ?? null;

        const { error: upsertError } = await supabase.rpc(
          "upsert_portal_user",
          {
            p_discord_id: String(discordId),
            p_username: String(username),
            p_avatar_url: avatarUrl ? String(avatarUrl) : null,
          }
        );
        if (upsertError) {
          // Surface the failure instead of silently looping back to login.
          console.error("upsert_portal_user failed:", upsertError.message);
          return NextResponse.redirect(`${origin}/?auth_error=profile`);
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=1`);
}
