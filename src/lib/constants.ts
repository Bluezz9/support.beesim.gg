// Links replicated from the main BeeSim site (constants.ts).
export const SERVER_IP = "play.beesim.gg";
export const DISCORD_URL = "https://discord.gg/hTMzyJgt7a";
export const TIKTOK_URL = "https://www.tiktok.com/@bee_sim_mc";
export const STORE_URL = "https://beesim.tebex.io/";
export const MAIN_SITE_URL =
  process.env.NEXT_PUBLIC_MAIN_SITE_URL ?? "https://beesim.gg";
export const LOGO_URL =
  "https://i.ibb.co/RpBmmz7t/beesim-logo-idea-last-one.png";

/** Max size for ticket message attachments (enforced client + server side). */
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB
