import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function createAnonClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

export function createAdminClient() {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });
}

export async function getAuthenticatedUser(req) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { error: "Sesi login tidak ditemukan.", user: null };
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient.auth.getUser(token);

  if (error || !data?.user) {
    return { error: "Sesi login tidak valid atau kedaluwarsa.", user: null };
  }

  if (!data.user.email_confirmed_at) {
    return {
      error: "Email akun belum diverifikasi. Silakan cek kotak masuk email kamu.",
      user: null,
    };
  }

  return { error: null, user: data.user };
}
