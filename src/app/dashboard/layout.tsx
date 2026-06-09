import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppHeader } from "@/components/app-header";

// Dashboard hanya untuk Admin Pusat & Kepala Toko. Crew diarahkan ke /profil
// (halaman utamanya) — lihat homeRouteForRole().
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { profile } = currentUser;
  if (profile.role !== "admin" && profile.role !== "kepala_toko") {
    redirect("/profil");
  }

  const navItems = [
    { href: "/dashboard", label: "Ringkasan" },
    // Manajemen lokasi: hanya Admin Pusat (sesuai RLS — kepala_toko tidak
    // boleh menulis ke tabel locations)
    ...(profile.role === "admin"
      ? [{ href: "/dashboard/lokasi", label: "Lokasi" }]
      : []),
    { href: "/dashboard/crew", label: "Crew" },
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50">
      <AppHeader profile={profile} />
      <div className="flex flex-1">
        <nav className="w-48 shrink-0 border-r border-zinc-200 bg-white px-3 py-6">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex-1 px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
