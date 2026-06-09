import { getCurrentUser } from "@/lib/auth/current-user";
import { redirect } from "next/navigation";

export default async function DashboardHomePage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { profile } = currentUser;

  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-bold text-zinc-900">
        Halo, {profile.full_name.split(" ")[0]} 👋
      </h1>
      <p className="text-sm text-zinc-500">
        {profile.role === "admin"
          ? "Kamu masuk sebagai Admin Pusat — punya akses penuh ke seluruh data lintas-cabang."
          : "Kamu masuk sebagai Kepala Toko — dapat melihat & mengelola crew di cabangmu."}
      </p>
      <p className="mt-4 text-sm text-zinc-400">
        Ringkasan operasional (status kehadiran, antrian review, dsb.) akan
        tersedia di fase berikutnya. Saat ini gunakan menu di samping untuk
        mengelola{" "}
        {profile.role === "admin" ? "data lokasi & " : ""}akun crew.
      </p>
    </div>
  );
}
