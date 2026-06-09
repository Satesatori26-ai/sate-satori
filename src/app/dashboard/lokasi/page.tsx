import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import type { Location } from "@/lib/types/database";
import { LocationRow } from "./location-row";
import { AddLocationPanel } from "./add-location-panel";

// Hanya Admin Pusat yang boleh mengelola data master lokasi (lihat RLS:
// locations_insert_admin / locations_update_admin di migration 0002).
export default async function LokasiPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");
  if (currentUser.profile.role !== "admin") redirect("/dashboard");

  const supabase = await createClient();
  const { data: locations, error } = await supabase
    .from("locations")
    .select("*")
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Data Master Lokasi</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Kelola titik lokasi (cabang & rumah produksi) — koordinat, radius
          geofence, dan jam kerja standar yang menjadi dasar validasi absensi.
        </p>
      </div>

      <AddLocationPanel />

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Gagal memuat data lokasi: {error.message}
        </p>
      )}

      {!error && (
        <ul className="flex flex-col gap-3">
          {(locations as Location[] | null)?.map((location) => (
            <LocationRow key={location.id} location={location} />
          ))}
          {locations?.length === 0 && (
            <li className="rounded-lg border border-dashed border-zinc-300 px-5 py-8 text-center text-sm text-zinc-500">
              Belum ada lokasi terdaftar. Tambahkan lokasi pertama dengan
              tombol di atas.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
