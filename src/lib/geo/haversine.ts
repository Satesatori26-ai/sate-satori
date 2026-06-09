/**
 * Menghitung jarak antara dua titik koordinat (lintang/bujur) dalam satuan meter,
 * menggunakan formula Haversine. Akurat untuk jarak pendek (< beberapa ratus km).
 */
export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000; // radius bumi dalam meter
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Mengembalikan true jika titik perangkat berada di dalam radius geofence. */
export function isInRadius(
  deviceLat: number,
  deviceLon: number,
  centerLat: number,
  centerLon: number,
  radiusMeters: number,
): boolean {
  return distanceMeters(deviceLat, deviceLon, centerLat, centerLon) <= radiusMeters;
}
