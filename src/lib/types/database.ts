// Tipe-tipe domain inti, selaras dengan skema di supabase/migrations/0001_initial_schema.sql
// Ditulis manual untuk Fase 1 (ringkas & fokus). Bisa digantikan oleh tipe hasil
// `supabase gen types` saat skema bertambah kompleks di fase-fase berikutnya.

export type UserRole = "crew" | "kepala_toko" | "admin";
export type LocationType = "cabang" | "produksi";

export interface Location {
  id: string;
  name: string;
  type: LocationType;
  latitude: number;
  longitude: number;
  radius_meters: number;
  check_in_time: string; // format "HH:MM:SS"
  check_out_time: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  home_base_location_id: string | null;
  created_at: string;
  updated_at: string;
}

// Profil yang sudah digabung (join) dengan data lokasi home base-nya —
// dipakai di halaman profil & daftar crew.
export interface ProfileWithLocation extends Profile {
  home_base: Pick<Location, "id" | "name" | "type"> | null;
}

// ─── Absensi (Phase 2) ───────────────────────────────────────────────────────

export type AttendanceType = "masuk" | "pulang";

export interface AttendanceRecord {
  id: string;
  user_id: string;
  location_id: string;
  type: AttendanceType;
  recorded_at: string;
  device_latitude: number;
  device_longitude: number;
  selfie_path: string;
  is_exception: boolean;
  exception_reason: string | null;
  exception_review_status: "pending" | "approved" | "rejected" | null;
  exception_reviewed_by: string | null;
  exception_reviewed_at: string | null;
  exception_review_note: string | null;
  is_late: boolean;
  late_minutes: number | null;
  created_at: string;
  updated_at: string;
}

// Record absensi yang sudah digabung dengan data lokasi — dipakai di /riwayat.
export interface AttendanceRecordWithLocation extends AttendanceRecord {
  location: Pick<Location, "id" | "name" | "type"> | null;
}
