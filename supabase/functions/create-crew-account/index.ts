// Edge Function: create-crew-account
//
// Tujuan: memungkinkan Admin Pusat / Kepala Toko mendaftarkan akun login baru
// untuk crew TANPA pernah mengekspos `service_role key` ke aplikasi frontend.
//
// Kunci `SUPABASE_SERVICE_ROLE_KEY` di sini disediakan OTOMATIS oleh Supabase
// di lingkungan Edge Function — tidak pernah disalin manual oleh siapa pun,
// dan tidak pernah ada di kode/.env aplikasi Next.js kita.
//
// Aturan otorisasi (ditegakkan ULANG di sini, selaras dengan RLS migration 0002):
//   - Admin Pusat   : boleh membuat akun dengan role apa pun & home base mana pun
//   - Kepala Toko   : hanya boleh membuat akun ber-role "crew" dengan
//                     home_base_location_id == cabangnya sendiri
//   - Selain itu    : ditolak (403)

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Metode tidak didukung." }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Tidak terautentikasi." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Klien atas nama PEMANGGIL (memakai token JWT-nya) — dipakai untuk
  // mengetahui siapa dia & apa role-nya, melalui RLS yang sudah ada.
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user: caller },
  } = await callerClient.auth.getUser();

  if (!caller) {
    return jsonResponse({ error: "Sesi tidak valid." }, 401);
  }

  const { data: callerProfile, error: callerProfileError } = await callerClient
    .from("profiles")
    .select("role, home_base_location_id")
    .eq("id", caller.id)
    .maybeSingle();

  if (callerProfileError || !callerProfile) {
    return jsonResponse({ error: "Profil pemanggil tidak ditemukan." }, 403);
  }

  if (callerProfile.role !== "admin" && callerProfile.role !== "kepala_toko") {
    return jsonResponse(
      { error: "Hanya Admin Pusat atau Kepala Toko yang dapat mendaftarkan akun." },
      403,
    );
  }

  let payload: {
    email?: string;
    password?: string;
    full_name?: string;
    phone?: string;
    role?: string;
    home_base_location_id?: string;
  };

  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "Format permintaan tidak valid." }, 400);
  }

  const email = (payload.email ?? "").trim();
  const password = payload.password ?? "";
  const fullName = (payload.full_name ?? "").trim();
  const phone = (payload.phone ?? "").trim() || null;
  const role = payload.role ?? "crew";
  const homeBaseLocationId = payload.home_base_location_id || null;

  if (!email || !password || !fullName) {
    return jsonResponse(
      { error: "Email, kata sandi, dan nama lengkap wajib diisi." },
      400,
    );
  }

  if (password.length < 8) {
    return jsonResponse(
      { error: "Kata sandi minimal 8 karakter." },
      400,
    );
  }

  if (!["crew", "kepala_toko", "admin"].includes(role)) {
    return jsonResponse({ error: "Role tidak valid." }, 400);
  }

  // --- Aturan tambahan untuk Kepala Toko (selaras dengan RLS profiles_insert_kepala_toko_crew_same_location) ---
  if (callerProfile.role === "kepala_toko") {
    if (role !== "crew") {
      return jsonResponse(
        { error: "Kepala Toko hanya dapat mendaftarkan akun dengan peran Crew." },
        403,
      );
    }
    if (
      !callerProfile.home_base_location_id ||
      homeBaseLocationId !== callerProfile.home_base_location_id
    ) {
      return jsonResponse(
        {
          error:
            "Kepala Toko hanya dapat menugaskan crew baru ke cabangnya sendiri.",
        },
        403,
      );
    }
  }

  // Klien admin (service_role) — HANYA dipakai di sini, di lingkungan Edge
  // Function milik Supabase. Tidak pernah bocor ke frontend.
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: created, error: createError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone,
        role,
        home_base_location_id: homeBaseLocationId,
      },
    });

  if (createError || !created.user) {
    const message = createError?.message ?? "Gagal membuat akun.";
    const isDuplicate = /already|registered|exists/i.test(message);
    return jsonResponse(
      {
        error: isDuplicate
          ? "Email tersebut sudah terdaftar."
          : `Gagal membuat akun: ${message}`,
      },
      400,
    );
  }

  return jsonResponse({
    user: { id: created.user.id, email: created.user.email },
  });
});
