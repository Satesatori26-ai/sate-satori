"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { LocationType } from "@/lib/types/database";

export interface LocationFormState {
  error: string | null;
  success: boolean;
}

export const initialLocationFormState: LocationFormState = {
  error: null,
  success: false,
};

interface ParsedLocationInput {
  name: string;
  type: LocationType;
  latitude: number;
  longitude: number;
  radius_meters: number;
  check_in_time: string;
  check_out_time: string;
}

/**
 * Validasi & parsing input form lokasi. Mengembalikan pesan error (string)
 * jika tidak valid, atau objek input yang sudah bersih jika valid.
 *
 * Catatan: validasi juga ditegakkan ulang oleh database (kolom `not null`,
 * tipe data) — ini lapisan validasi UX di sisi server agar pesan error lebih
 * ramah sebelum sampai ke database.
 */
function parseLocationInput(
  formData: FormData,
): ParsedLocationInput | string {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const latitude = Number(formData.get("latitude"));
  const longitude = Number(formData.get("longitude"));
  const radiusMeters = Number(formData.get("radius_meters"));
  const checkInTime = String(formData.get("check_in_time") ?? "");
  const checkOutTime = String(formData.get("check_out_time") ?? "");

  if (!name) return "Nama lokasi wajib diisi.";
  if (type !== "cabang" && type !== "produksi")
    return "Tipe lokasi tidak valid.";
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
    return "Latitude harus berupa angka antara -90 dan 90.";
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    return "Longitude harus berupa angka antara -180 dan 180.";
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0)
    return "Radius geofence harus berupa angka positif (meter).";
  if (!checkInTime) return "Jam masuk standar wajib diisi.";
  if (!checkOutTime) return "Jam tutup standar wajib diisi.";

  return {
    name,
    type,
    latitude,
    longitude,
    radius_meters: Math.round(radiusMeters),
    check_in_time: checkInTime,
    check_out_time: checkOutTime,
  };
}

export async function createLocation(
  _prevState: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const parsed = parseLocationInput(formData);
  if (typeof parsed === "string") return { error: parsed, success: false };

  const supabase = await createClient();
  const { error } = await supabase.from("locations").insert(parsed);

  if (error) {
    return {
      error: `Gagal menyimpan lokasi: ${error.message}`,
      success: false,
    };
  }

  revalidatePath("/dashboard/lokasi");
  return { error: null, success: true };
}

export async function updateLocation(
  _prevState: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "ID lokasi tidak ditemukan.", success: false };

  const parsed = parseLocationInput(formData);
  if (typeof parsed === "string") return { error: parsed, success: false };

  const supabase = await createClient();
  const { error } = await supabase
    .from("locations")
    .update(parsed)
    .eq("id", id);

  if (error) {
    return {
      error: `Gagal memperbarui lokasi: ${error.message}`,
      success: false,
    };
  }

  revalidatePath("/dashboard/lokasi");
  return { error: null, success: true };
}

export async function toggleLocationActive(id: string, nextActive: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("locations")
    .update({ is_active: nextActive })
    .eq("id", id);

  if (error) {
    throw new Error(`Gagal mengubah status lokasi: ${error.message}`);
  }

  revalidatePath("/dashboard/lokasi");
}
