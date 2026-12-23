
const SUPABASE_URL = "https://mnotbwumzpqcfdgwwtms.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_eE-Rp41ucpGxYJYvs_ZFpg_-o6Cs5Ww";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

window.supabaseClient = supabaseClient;

console.log("RenTata Supabase client initialized.");
