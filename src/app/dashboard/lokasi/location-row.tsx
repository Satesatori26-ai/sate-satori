"use client";

import { useState, useTransition } from "react";
import { LocationForm } from "./location-form";
import { toggleLocationActive } from "./actions";
import type { Location } from "@/lib/types/database";

const TYPE_LABELS: Record<Location["type"], string> = {
  cabang: "Cabang",
  produksi: "Rumah Produksi",
};

export function LocationRow({ location }: { location: Location }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isToggling, startToggle] = useTransition();

  if (isEditing) {
    return (
      <li className="rounded-lg border border-zinc-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-zinc-900">
          Edit lokasi: {location.name}
        </p>
        <LocationForm
          mode="edit"
          location={location}
          onSaved={() => setIsEditing(false)}
        />
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          className="mt-3 text-sm font-medium text-zinc-500 hover:text-zinc-800"
        >
          Batal
        </button>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-zinc-900">
            {location.name}
          </p>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
            {TYPE_LABELS[location.type]}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              location.is_active
                ? "bg-emerald-100 text-emerald-700"
                : "bg-zinc-200 text-zinc-500"
            }`}
          >
            {location.is_active ? "Aktif" : "Nonaktif"}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Koordinat: {location.latitude}, {location.longitude} · Radius:{" "}
          {location.radius_meters}m · Jam: {location.check_in_time.slice(0, 5)}–
          {location.check_out_time.slice(0, 5)}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          Edit
        </button>
        <button
          type="button"
          disabled={isToggling}
          onClick={() =>
            startToggle(async () => {
              await toggleLocationActive(location.id, !location.is_active);
            })
          }
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {location.is_active ? "Nonaktifkan" : "Aktifkan"}
        </button>
      </div>
    </li>
  );
}
