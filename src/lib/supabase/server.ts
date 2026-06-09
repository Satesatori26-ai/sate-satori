// Klien Supabase untuk dipakai di Server Components, Server Actions, dan Route Handlers.
// Membaca & menulis cookie sesi lewat Next.js `cookies()`.
// Lihat: https://supabase.com/docs/guides/auth/server-side/nextjs

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // `setAll` dipanggil dari Server Component — boleh diabaikan
            // selama middleware juga me-refresh sesi pengguna.
          }
        },
      },
    },
  );
}
