"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { generateTemporaryPassword } from "@/lib/auth/generate-password";
import type { Location, UserRole } from "@/lib/types/database";

interface AddCrewPanelProps {
  currentUserRole: UserRole;
  currentUserHomeBase: string | null;
  locations: Pick<Location, "id" | "name" | "type">[];
}

interface CreatedAccountInfo {
  email: string;
  password: string;
  fullName: string;
}

export function AddCrewPanel({
  currentUserRole,
  currentUserHomeBase,
  locations,
}: AddCrewPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAccount, setCreatedAccount] =
    useState<CreatedAccountInfo | null>(null);

  const isAdmin = currentUserRole === "admin";

  async function handleSubmit(formData: FormData) {
    setError(null);
    setIsSubmitting(true);

    const fullName = String(formData.get("full_name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const role = isAdmin
      ? String(formData.get("role") ?? "crew")
      : "crew";
    const homeBaseLocationId = isAdmin
      ? String(formData.get("home_base_location_id") ?? "") || null
      : currentUserHomeBase;

    if (!fullName || !email) {
      setError("Nama lengkap dan email wajib diisi.");
      setIsSubmitting(false);
      return;
    }

    const password = generateTemporaryPassword();
    const supabase = createClient();

    const { data, error: invokeError } = await supabase.functions.invoke(
      "create-crew-account",
      {
        body: {
          email,
          password,
          full_name: fullName,
          phone,
          role,
          home_base_location_id: homeBaseLocationId,
        },
      },
    );

    setIsSubmitting(false);

    if (invokeError || data?.error) {
      setError(data?.error ?? invokeError?.message ?? "Gagal membuat akun.");
      return;
    }

    setCreatedAccount({ email, password, fullName });
  }

  if (createdAccount) {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
        <p className="text-sm font-semibold text-emerald-800">
          ✅ Akun untuk {createdAccount.fullName} berhasil dibuat
        </p>
        <p className="mt-1 text-sm text-emerald-700">
          Bagikan kredensial berikut ke crew tersebut secara langsung/manual
          (kredensial ini hanya ditampilkan satu kali):
        </p>
        <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-md bg-white px-3 py-2">
            <dt className="text-xs text-zinc-500">Email</dt>
            <dd className="font-mono text-sm text-zinc-900">
              {createdAccount.email}
            </dd>
          </div>
          <div className="rounded-md bg-white px-3 py-2">
            <dt className="text-xs text-zinc-500">Kata sandi sementara</dt>
            <dd className="font-mono text-sm text-zinc-900">
              {createdAccount.password}
            </dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => {
            setCreatedAccount(null);
            setIsOpen(false);
          }}
          className="mt-4 rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700"
        >
          Selesai
        </button>
      </div>
    );
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700"
      >
        + Daftarkan akun crew baru
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="mb-3 text-sm font-semibold text-zinc-900">
        Daftarkan akun crew baru
      </p>
      <form
        action={handleSubmit}
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" name="full_name" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="No. HP" name="phone" />

          {isAdmin ? (
            <SelectField
              label="Peran"
              name="role"
              defaultValue="crew"
              options={[
                { value: "crew", label: "Crew" },
                { value: "kepala_toko", label: "Kepala Toko" },
                { value: "admin", label: "Admin Pusat" },
              ]}
            />
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-zinc-700">Peran</span>
              <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                Crew (Kepala Toko hanya dapat mendaftarkan akun crew)
              </p>
            </div>
          )}

          {isAdmin ? (
            <SelectField
              label="Home base (lokasi penugasan)"
              name="home_base_location_id"
              options={[
                { value: "", label: "— Belum ditentukan —" },
                ...locations.map((loc) => ({
                  value: loc.id,
                  label: `${loc.name} (${loc.type === "produksi" ? "Produksi" : "Cabang"})`,
                })),
              ]}
            />
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-zinc-700">
                Home base
              </span>
              <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                Otomatis ditugaskan ke cabangmu
              </p>
            </div>
          )}
        </div>

        <p className="text-xs text-zinc-500">
          Kata sandi sementara akan dibuat otomatis dan ditampilkan setelah
          akun berhasil dibuat — bagikan ke crew secara langsung/manual.
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Membuat akun…" : "Buat akun"}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="text-sm font-medium text-zinc-500 hover:text-zinc-800"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none"
      />
    </div>
  );
}

function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium text-zinc-700">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
