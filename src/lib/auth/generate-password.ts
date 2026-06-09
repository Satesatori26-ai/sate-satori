// Menghasilkan kata sandi sementara yang acak & cukup kuat, untuk akun crew
// baru yang didaftarkan oleh Admin/Kepala Toko. Memakai Web Crypto API
// (tersedia di browser modern) — bukan Math.random() yang kurang aman.
//
// Format: 3 kelompok karakter dipisah strip, mis. "vb4k-9zqm-r2xt"
// — cukup kuat (>= 8 karakter, campuran huruf & angka) namun masih mudah
// dibacakan/diketik ulang secara manual saat dibagikan ke crew.

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa karakter ambigu (i, l, o, 0, 1)

export function generateTemporaryPassword(): string {
  const groups: string[] = [];
  for (let g = 0; g < 3; g++) {
    let group = "";
    const randomValues = new Uint32Array(4);
    crypto.getRandomValues(randomValues);
    for (let i = 0; i < 4; i++) {
      group += ALPHABET[randomValues[i] % ALPHABET.length];
    }
    groups.push(group);
  }
  return groups.join("-");
}
