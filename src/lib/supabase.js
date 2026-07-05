import { createClient } from "@supabase/supabase-js";

// Configured via .env (see .env.example). When the keys are missing the app
// falls back to browser-only storage, so it keeps working without Supabase.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;
