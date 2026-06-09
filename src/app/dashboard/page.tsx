import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardHomePage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { profile } = currentUser;
  const isAdmin = profile.role === "admin";

  const supabase = await createClient();

  // ─── Data kehadiran hari ini ─────────────────────────────────────────────
  // Tanggal hari ini dalam WIB (UTC+7)
  const wibNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const todayWIB = wibNow.toISOString().slice(0, 10);
  const todayStart = `${todayWIB}T00:00:00+07:00`;

  // Crew list — RLS otomatis membatasi ke cabang kepala_toko
  const { data: crewList } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "crew")
    .order("full_name");

  // Record absen hari ini — RLS otomatis membatasi ke cabang kepala_toko
  const { data: todayAttendance } = await supabase
    .from("attendance_records")
    .select("user_id, type, recorded_at, is_late, late_minutes")
    .gte("recorded_at", todayStart);

  // Bangun peta: user_id → status kehadiran hari ini
  type AttStatus = {
    masukAt?: string;
    pulangAt?: string;
    isLate?: boolean;
    lateMinutes?: number | null;
  };
  const attMap = new Map<string, AttStatus>();

  for (const rec of todayAttendance ?? []) {
    const existing = attMap.get(rec.user_id) ?? {};
    if (rec.type === "masuk") {
      existing.masukAt = rec.recorded_at;
      existing.isLate = rec.is_late;
      existing.lateMinutes = rec.late_minutes;
    } else {
      existing.pulangAt = rec.recorded_at;
    }
    attMap.set(rec.user_id, existing);
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      {/* Salam */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">
          Halo, {profile.full_name.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isAdmin
            ? "Kamu masuk sebagai Admin Pusat — punya akses penuh ke seluruh data lintas-cabang."
            : "Kamu masuk sebagai Kepala Toko — dapat melihat & mengelola crew di cabangmu."}
        </p>
      </div>

      {/* Kehadiran hari ini */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-zinc-800">
          Kehadiran Hari Ini —{" "}
          <span className="font-normal text-zinc-500">
            {wibNow.toLocaleDateString("id-ID", {
              timeZone: "Asia/Jakarta",
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
        </h2>

        {!crewList || crewList.length === 0 ? (
          <p className="text-sm text-zinc-400">Belum ada crew terdaftar.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {crewList.map((crew) => {
              const att = attMap.get(crew.id);
              const status: "belum" | "masuk" | "selesai" = !att?.masukAt
                ? "belum"
                : !att.pulangAt
                  ? "masuk"
                  : "selesai";

              const masukTimeStr = att?.masukAt
                ? new Date(att.masukAt).toLocaleTimeString("id-ID", {
                    timeZone: "Asia/Jakarta",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : null;

              return (
                <li
                  key={crew.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-800">
                      {crew.full_name}
                    </p>
                    {masukTimeStr && (
                      <p className="text-xs text-zinc-400">
                        Masuk {masukTimeStr}
                        {att?.isLate && att.lateMinutes && (
                          <span className="ml-1 text-amber-600">
                            · Terlambat {att.lateMinutes} mnt
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

// ─── Badge status kehadiran ───────────────────────────────────────────────────

function StatusBadge({ status }: { status: "belum" | "masuk" | "selesai" }) {
  if (status === "belum") {
    return (
      <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-500">
        Belum absen
      </span>
    );
  }
  if (status === "masuk") {
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        Sudah masuk
      </span>
    );
  }
  return (
    <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-white">
      Selesai
    </span>
  );
}
