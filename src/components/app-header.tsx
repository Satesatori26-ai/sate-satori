import { logout } from "@/lib/auth/actions";
import type { ProfileWithLocation } from "@/lib/types/database";

const ROLE_LABELS: Record<ProfileWithLocation["role"], string> = {
  admin: "Admin Pusat",
  kepala_toko: "Kepala Toko",
  crew: "Crew",
};

export function AppHeader({ profile }: { profile: ProfileWithLocation }) {
  return (
    <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
      <div>
        <p className="text-sm font-semibold text-zinc-900">Sate Satori</p>
        <p className="text-xs text-zinc-500">
          {profile.full_name} · {ROLE_LABELS[profile.role]}
        </p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          Keluar
        </button>
      </form>
    </header>
  );
}
