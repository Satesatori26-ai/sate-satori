"use client";

import { useState } from "react";
import { LocationForm } from "./location-form";

export function AddLocationPanel() {
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700"
      >
        + Tambah lokasi baru
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="mb-3 text-sm font-semibold text-zinc-900">
        Tambah lokasi baru
      </p>
      <LocationForm mode="create" onSaved={() => setIsOpen(false)} />
      <button
        type="button"
        onClick={() => setIsOpen(false)}
        className="mt-3 text-sm font-medium text-zinc-500 hover:text-zinc-800"
      >
        Batal
      </button>
    </div>
  );
}
