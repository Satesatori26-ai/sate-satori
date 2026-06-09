import type { AttendanceType } from "@/lib/types/database";

export interface SaveAttendanceInput {
  locationId: string;
  type: AttendanceType;
  deviceLatitude: number;
  deviceLongitude: number;
  selfiePath: string;
}

export interface SaveAttendanceResult {
  error: string | null;
  success: boolean;
  recordedAt?: string;
}
