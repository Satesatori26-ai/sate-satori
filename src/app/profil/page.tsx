import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppHeader } from "@/components/app-header";
import { CrewNav } from "@/components/crew-nav";

const LOCATION_TYPE_LABELS: Record<string, string> = {
  cabang: "Cabang",
  produksi: "Rumah Produksi",
};

export default async function ProfilPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { profile, email } = { profile: currentUser.profile, email: currentUser.email };
  const homeBase = profile.home_base;

  const isCrew = profile.role === "crew";

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50">
      <AppHeader profile={profile} />

      <main className={`mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-8 ${isCrew ? "pb-24" : ""}`}>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Profil Saya</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Data diri dan lokasi tempat kamu ditugaskan (home base).
          </p>
        </div>

        <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Data Diri
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap" value={profile.full_name} />
            <Field label="Email" value={email ?? "—"} />
            <Field label="No. HP" value={profile.phone ?? "—"} />
            <Field
              label="Peran"
              value={
                profile.role === "admin"
                  ? "Admin Pusat"
                  : profile.role === "kepala_toko"
                    ? "Kepala Toko"
                    : "Crew"
              }
            />
          </dl>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Lokasi Home Base
          </h2>
          {homeBase ? (
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama lokasi" value={homeBase.name} />
              <Field
                label="Tipe lokasi"
                value={LOCATION_TYPE_LABELS[homeBase.type] ?? homeBase.type}
              />
            </dl>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">
              Belum ada lokasi home base yang ditugaskan. Hubungi Admin Pusat
              atau Kepala Toko untuk mengaturnya.
            </p>
          )}
        </section>
      </main>
      {isCrew && <CrewNav />}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-zinc-900">{value}</dd>
    </div>
  );
}
