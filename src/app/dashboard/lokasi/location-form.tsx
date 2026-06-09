"use client";

import { useActionState, useEffect } from "react";
import { createLocation, updateLocation } from "./actions";
import {
  initialLocationFormState,
  type LocationFormState,
} from "./types";
import type { Location } from "@/lib/types/database";

interface LocationFormProps {
  mode: "create" | "edit";
  location?: Location;
  onSaved?: () => void;
}

export function LocationForm({ mode, location, onSaved }: LocationFormProps) {
  const action = mode === "edit" ? updateLocation : createLocation;
  const [state, formAction, isPending] = useActionState<
    LocationFormState,
    FormData
  >(action, initialLocationFormState);

  useEffect(() => {
    if (state.success) onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {mode === "edit" && location && (
        <input type="hidden" name="id" value={location.id} />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Nama lokasi"
          name="name"
          defaultValue={location?.name}
          placeholder="Sate Satori Cabang Kebon Jeruk"
          required
        />
        <SelectField
          label="Tipe lokasi"
          name="type"
          defaultValue={location?.type ?? "cabang"}
          options={[
            { value: "cabang", label: "Cabang" },
            { value: "produksi", label: "Rumah Produksi" },
          ]}
        />
        <TextField
          label="Latitude"
          name="latitude"
          type="number"
          step="any"
          defaultValue={location?.latitude}
          placeholder="-6.200000"
          required
        />
        <TextField
          label="Longitude"
          name="longitude"
          type="number"
          step="any"
          defaultValue={location?.longitude}
          placeholder="106.816666"
          required
        />
        <TextField
          label="Radius geofence (meter)"
          name="radius_meters"
          type="number"
          min={1}
          defaultValue={location?.radius_meters ?? 100}
          required
        />
        <div />
        <TextField
          label="Jam masuk standar"
          name="check_in_time"
          type="time"
          defaultValue={location?.check_in_time?.slice(0, 5)}
          required
        />
        <TextField
          label="Jam tutup standar"
          name="check_out_time"
          type="time"
          defaultValue={location?.check_out_time?.slice(0, 5)}
          required
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Menyimpan…"
            : mode === "edit"
              ? "Simpan perubahan"
              : "Tambah lokasi"}
        </button>
      </div>
    </form>
  );
}

function TextField({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required,
  step,
  min,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  placeholder?: string;
  required?: boolean;
  step?: string;
  min?: number;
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
        step={step}
        min={min}
        defaultValue={defaultValue}
        placeholder={placeholder}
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
