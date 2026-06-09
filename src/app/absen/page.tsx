import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/app-header";
import { CrewNav } from "@/components/crew-nav";
import { AbsenScreen } from "./absen-screen";
import type { AttendanceType } from "@/lib/types/database";

export const metadata = { title: "Absen — Sate Satori" };

export default async function AbsenPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Halaman ini khusus crew — manajemen masuk lewat /dashboard
  if (user.profile.role !== "crew") redirect("/dashboard");

  const supabase = await createClient();

  // Ambil semua lokasi aktif untuk geofence validation
  const { data: locations } = await supabase
    .from("locations")
    .select("*")
    .eq("is_active", true)
    .order("name");

  // Ambil record absen terakhir untuk menentukan nextType (masuk/pulang)
  const { data: lastRecord } = await supabase
    .from("attendance_records")
    .select("type, recorded_at")
    .eq("user_id", user.id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextType: AttendanceType =
    lastRecord?.type === "masuk" ? "pulang" : "masuk";

  // Cek apakah hari ini (WIB) sudah ada masuk + pulang
  const wibNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const todayWIB = wibNow.toISOString().slice(0, 10); // "YYYY-MM-DD"
  const todayStart = `${todayWIB}T00:00:00+07:00`;

  const { data: todayRecords } = await supabase
    .from("attendance_records")
    .select("type")
    .eq("user_id", user.id)
    .gte("recorded_at", todayStart);

  const hasMasuk = todayRecords?.some((r) => r.type === "masuk") ?? false;
  const hasPulang = todayRecords?.some((r) => r.type === "pulang") ?? false;
  const todayDone = hasMasuk && hasPulang;

  return (
    <div className="flex min-h-full flex-col bg-zinc-50">
      <AppHeader profile={user.profile} />
      <AbsenScreen
        profile={user.profile}
        activeLocations={locations ?? []}
        nextType={nextType}
        todayDone={todayDone}
      />
      <CrewNav />
    </div>
  );
}
