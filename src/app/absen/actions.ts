"use server";

import { createClient } from "@/lib/supabase/server";
import type { SaveAttendanceInput, SaveAttendanceResult } from "./types";

/**
 * Menyimpan record absensi ke database.
 * Timestamp diambil dari server (default now() di DB) bukan dari perangkat crew.
 * Keterlambatan dihitung berdasarkan jam masuk standar lokasi (zona waktu WIB/UTC+7).
 */
export async function saveAttendance(
  input: SaveAttendanceInput,
): Promise<SaveAttendanceResult> {
  const { locationId, type, deviceLatitude, deviceLongitude, selfiePath } = input;

  if (!locationId || !type || !selfiePath) {
    return { error: "Data absen tidak lengkap.", success: false };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sesi berakhir. Silakan login ulang.", success: false };
  }

  // Ambil jam masuk standar lokasi (untuk hitung keterlambatan)
  const { data: location } = await supabase
    .from("locations")
    .select("check_in_time")
    .eq("id", locationId)
    .single();

  let isLate = false;
  let lateMinutes: number | null = null;

  if (type === "masuk" && location?.check_in_time) {
    // Waktu server sekarang dalam WIB (UTC+7)
    const wibDate = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const actualMinutes = wibDate.getUTCHours() * 60 + wibDate.getUTCMinutes();

    const [h, m] = location.check_in_time.split(":").map(Number);
    const scheduledMinutes = h * 60 + m;

    if (actualMinutes > scheduledMinutes) {
      isLate = true;
      lateMinutes = actualMinutes - scheduledMinutes;
    }
  }

  const { data: record, error } = await supabase
    .from("attendance_records")
    .insert({
      user_id: user.id,
      location_id: locationId,
      type,
      device_latitude: deviceLatitude,
      device_longitude: deviceLongitude,
      selfie_path: selfiePath,
      is_late: isLate,
      late_minutes: lateMinutes,
    })
    .select("recorded_at")
    .single();

  if (error) {
    return {
      error: `Gagal menyimpan absen: ${error.message}`,
      success: false,
    };
  }

  return { error: null, success: true, recordedAt: record.recorded_at };
}
