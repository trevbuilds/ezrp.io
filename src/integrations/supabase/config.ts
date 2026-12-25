// The Supabase project ezrp.io runs on. It is our own project, not the one
// Lovable Cloud manages, so the address is fixed here: Lovable injects its own
// SUPABASE_* values into builds and the server, and those must not win.
// Both values below are public by design; row level security guards the data.
export const SUPABASE_PROJECT_ID = "bebccifxpufhwmxffmsm";
export const SUPABASE_URL = `https://${SUPABASE_PROJECT_ID}.supabase.co`;
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ti3xitOgOGmM2pbl6FDWkw_oUvOuQ4W";

/** Server only. Set as a secret in Lovable; never put the value in the repo. */
export const SUPABASE_SECRET_ENV = "EZRP_SUPABASE_SECRET_KEY";
