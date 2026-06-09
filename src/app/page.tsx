import { redirect } from "next/navigation";
import { getCurrentUser, homeRouteForRole } from "@/lib/auth/current-user";

// Halaman root tidak menampilkan apa pun — tugasnya murni mengarahkan
// pengguna ke tujuan yang sesuai: /login (belum masuk) atau halaman utama
// sesuai role-nya (sudah masuk).
export default async function HomePage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  redirect(homeRouteForRole(currentUser.profile.role));
}
