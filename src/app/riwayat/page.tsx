import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/app-header";
import { CrewNav } from "@/components/crew-nav";
import type { AttendanceRecordWithLocation } from "@/lib/types/database";

export const metadata = { title: "Riwayat Absensi — Sate Satori" };

export default async function RiwayatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.profile.role !== "crew") redirect("/dashboard");

  const supabase = await createClient();

  const { data: records } = await supabase
    .from("attendance_records")
    .select("*, location:locations(id, name, type)")
    .eq("user_id", user.id)
    .order("recorded_at", { ascending: false })
    .limit(60);

  const typedRecords = (records ?? []) as AttendanceRecordWithLocation[];

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 pb-20">
      <AppHeader profile={user.profile} />
      <main className="mx-auto w-full max-w-lg px-4 py-6">
        <h1 className="mb-5 text-xl font-bold text-zinc-800">Riwayat Absensi</h1>

        {typedRecords.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-zinc-400">Belum ada riwayat absensi.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {typedRecords.map((r) => (
              <AttendanceRow key={r.id} record={r} />
            ))}
          </ul>
        )}
      </main>
      <CrewNav />
    </div>
  );
}

// ─── Baris riwayat ────────────────────────────────────────────────────────────

function AttendanceRow({ record }: { record: AttendanceRecordWithLocation }) {
  const isMasuk = record.type === "masuk";
  const isLate = isMasuk && record.is_late;

  const dateStr = new Date(record.recorded_at).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeStr = new Date(record.recorded_at).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <li className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      {/* Indikator tipe */}
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
          isMasuk ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
        }`}
      >
        {isMasuk ? "↑" : "↓"}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              isMasuk
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700"
            }`}
          >
            {isMasuk ? "Masuk" : "Pulang"}
          </span>
          <span className="shrink-0 text-xs text-zinc-400">{timeStr}</span>
        </div>

        <p className="mt-1 truncate text-sm font-medium text-zinc-800">
          {record.location?.name ?? "Lokasi tidak diketahui"}
        </p>
        <p className="text-xs text-zinc-400">{dateStr}</p>

        {isLate && (
          <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
            Terlambat {record.late_minutes} menit
          </span>
        )}
      </div>
    </li>
  );
}
