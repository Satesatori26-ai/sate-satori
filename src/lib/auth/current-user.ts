// Helper server-side: mengambil pengguna yang sedang login beserta profilnya
// (termasuk lokasi home base-nya). Dipakai di Server Components/Pages untuk
// menentukan apa yang boleh ditampilkan & ke mana harus diarahkan (redirect).

import { createClient } from "@/lib/supabase/server";
import type { ProfileWithLocation } from "@/lib/types/database";

export interface CurrentUser {
  id: string;
  email: string | null;
  profile: ProfileWithLocation;
}

/**
 * Mengembalikan pengguna yang sedang login beserta profilnya, atau `null`
 * jika belum login ATAU profilnya belum terbentuk (mis. trigger gagal).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, role, home_base_location_id, created_at, updated_at, home_base:locations(id, name, type)",
    )
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) return null;

  return {
    id: user.id,
    email: user.email ?? null,
    profile: profile as unknown as ProfileWithLocation,
  };
}

/** Path tujuan default setelah login, ditentukan berdasarkan role pengguna. */
export function homeRouteForRole(role: ProfileWithLocation["role"]): string {
  switch (role) {
    case "admin":
    case "kepala_toko":
      return "/dashboard";
    case "crew":
    default:
      return "/profil";
  }
}
