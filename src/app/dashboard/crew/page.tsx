import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import type { ProfileWithLocation } from "@/lib/types/database";
import { CrewRow } from "./crew-row";
import { AddCrewPanel } from "./add-crew-panel";

const ROLE_LABELS: Record<ProfileWithLocation["role"], string> = {
  admin: "Admin Pusat",
  kepala_toko: "Kepala Toko",
  crew: "Crew",
};

export default async function CrewPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");
  const { profile } = currentUser;
  if (profile.role !== "admin" && profile.role !== "kepala_toko") {
    redirect("/profil");
  }

  const supabase = await createClient();

  // Catatan: TIDAK perlu filter manual berdasarkan home_base di sini —
  // Row Level Security di database (lihat migration 0002) sudah otomatis
  // membatasi hasil query: Kepala Toko hanya menerima baris crew di
  // cabangnya, sementara Admin Pusat menerima semua baris. Ini membuktikan
  // pembatasan ditegakkan di level database, bukan hanya di tampilan.
  const { data: crewList, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, phone, role, home_base_location_id, created_at, updated_at, home_base:locations(id, name, type)",
    )
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  // Lokasi aktif untuk dropdown "home base" pada form pendaftaran crew baru.
  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, type")
    .eq("is_active", true)
    .order("name", { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Manajemen Crew</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {profile.role === "admin"
            ? "Daftar seluruh akun (crew, kepala toko, admin) lintas-cabang."
            : "Daftar crew yang berada di cabangmu — Kepala Toko tidak dapat melihat data cabang lain."}
        </p>
      </div>

      <AddCrewPanel
        currentUserRole={profile.role}
        currentUserHomeBase={profile.home_base_location_id}
        locations={locations ?? []}
      />

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Gagal memuat daftar crew: {error.message}
        </p>
      )}

      {!error && (
        <ul className="flex flex-col gap-3">
          {(crewList as unknown as ProfileWithLocation[] | null)?.map(
            (member) => (
              <CrewRow
                key={member.id}
                member={member}
                roleLabel={ROLE_LABELS[member.role]}
              />
            ),
          )}
          {crewList?.length === 0 && (
            <li className="rounded-lg border border-dashed border-zinc-300 px-5 py-8 text-center text-sm text-zinc-500">
              Belum ada akun yang terdaftar di sini.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
