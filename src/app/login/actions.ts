"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { homeRouteForRole } from "@/lib/auth/current-user";
import type { UserRole } from "@/lib/types/database";

export interface LoginState {
  error: string | null;
}

export const initialLoginState: LoginState = { error: null };

/**
 * Server Action untuk proses login. Menerima `redirectTo` opsional (dikirim
 * lewat hidden field) supaya pengguna yang diarahkan ke /login dari halaman
 * terproteksi bisa kembali ke halaman tujuannya semula setelah berhasil masuk.
 */
export async function login(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "");

  if (!email || !password) {
    return { error: "Email dan kata sandi wajib diisi." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Email atau kata sandi salah. Silakan coba lagi." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    return {
      error:
        "Akun ditemukan tetapi profil belum lengkap. Hubungi Admin Pusat.",
    };
  }

  const destination =
    redirectTo && redirectTo.startsWith("/")
      ? redirectTo
      : homeRouteForRole(profile.role as UserRole);

  redirect(destination);
}
