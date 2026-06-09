"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { isInRadius } from "@/lib/geo/haversine";
import { createClient } from "@/lib/supabase/client";
import { saveAttendance } from "./actions";
import type {
  Location,
  AttendanceType,
  ProfileWithLocation,
} from "@/lib/types/database";

// ─── State machine ────────────────────────────────────────────────────────────

type Step =
  | { name: "idle" }
  | { name: "getting-gps" }
  | { name: "gps-error"; message: string }
  | { name: "camera"; location: Location; coords: GeolocationCoordinates }
  | { name: "camera-error"; message: string }
  | {
      name: "reviewing";
      location: Location;
      coords: GeolocationCoordinates;
      blob: Blob;
      preview: string;
    }
  | { name: "submitting" }
  | {
      name: "success";
      type: AttendanceType;
      locationName: string;
      recordedAt: string;
      isLate: boolean;
    }
  | { name: "error"; message: string };

// ─── Props ────────────────────────────────────────────────────────────────────

interface AbsenScreenProps {
  profile: ProfileWithLocation;
  activeLocations: Location[];
  nextType: AttendanceType;
  todayDone: boolean;
}

// ─── Komponen utama ───────────────────────────────────────────────────────────

export function AbsenScreen({
  profile,
  activeLocations,
  nextType,
  todayDone,
}: AbsenScreenProps) {
  const [step, setStep] = useState<Step>({ name: "idle" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Hentikan kamera saat komponen di-unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Pasang stream ke video element setiap kali masuk ke step "camera"
  useEffect(() => {
    if (step.name === "camera" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [step.name]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // ── Langkah 1: Minta GPS ──────────────────────────────────────────────────
  const startFlow = useCallback(async () => {
    setStep({ name: "getting-gps" });

    if (!navigator.geolocation) {
      setStep({
        name: "gps-error",
        message: "Browser ini tidak mendukung GPS. Gunakan Chrome atau Safari versi terbaru.",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;

        // Cari lokasi yang radius geofence-nya mencakup posisi perangkat
        const matched = activeLocations.find((loc) =>
          isInRadius(latitude, longitude, loc.latitude, loc.longitude, loc.radius_meters),
        );

        if (!matched) {
          setStep({
            name: "gps-error",
            message:
              "Anda tidak berada di sekitar lokasi manapun yang terdaftar. " +
              "Pastikan GPS aktif & sudah di lokasi kerja, atau hubungi Kepala Toko.",
          });
          return;
        }

        openCamera(matched, pos.coords);
      },
      (err) => {
        const msgs: Record<number, string> = {
          1: "Akses lokasi ditolak. Izinkan akses GPS di pengaturan browser Anda, lalu coba lagi.",
          2: "Sinyal GPS tidak tersedia. Pastikan GPS aktif dan coba di tempat lebih terbuka.",
          3: "Waktu pencarian GPS habis. Pastikan sinyal GPS kuat dan coba lagi.",
        };
        setStep({
          name: "gps-error",
          message: msgs[err.code] ?? "Gagal mendapatkan lokasi GPS.",
        });
      },
      { timeout: 15_000, enableHighAccuracy: true, maximumAge: 0 },
    );
  }, [activeLocations]);

  // ── Langkah 2: Buka kamera selfie ────────────────────────────────────────
  const openCamera = useCallback(
    async (location: Location, coords: GeolocationCoordinates) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setStep({ name: "camera", location, coords });
      } catch {
        setStep({
          name: "camera-error",
          message:
            "Akses kamera ditolak. Izinkan akses kamera di pengaturan browser Anda, lalu coba lagi.",
        });
      }
    },
    [],
  );

  // ── Langkah 3: Ambil foto dari video stream ───────────────────────────────
  const capturePhoto = useCallback(() => {
    if (step.name !== "camera") return;
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const preview = URL.createObjectURL(blob);
        stopCamera();
        setStep({
          name: "reviewing",
          location: step.location,
          coords: step.coords,
          blob,
          preview,
        });
      },
      "image/jpeg",
      0.85,
    );
  }, [step, stopCamera]);

  // ── Langkah 3b: Foto ulang ────────────────────────────────────────────────
  const retake = useCallback(() => {
    if (step.name !== "reviewing") return;
    const { location, coords, preview } = step;
    URL.revokeObjectURL(preview);
    openCamera(location, coords);
  }, [step, openCamera]);

  // ── Langkah 4: Upload foto & simpan record ────────────────────────────────
  const submit = useCallback(async () => {
    if (step.name !== "reviewing") return;
    const { location, coords, blob, preview } = step;

    setStep({ name: "submitting" });
    URL.revokeObjectURL(preview);

    try {
      const supabase = createClient();
      const filePath = `${profile.id}/${Date.now()}-${nextType}.jpg`;

      // Upload selfie ke Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("selfies")
        .upload(filePath, blob, { contentType: "image/jpeg", upsert: false });

      if (uploadError) {
        setStep({
          name: "error",
          message: `Gagal mengunggah foto: ${uploadError.message}`,
        });
        return;
      }

      // Simpan record absensi via Server Action (timestamp dari server)
      const result = await saveAttendance({
        locationId: location.id,
        type: nextType,
        deviceLatitude: coords.latitude,
        deviceLongitude: coords.longitude,
        selfiePath: filePath,
      });

      if (result.error) {
        // Hapus foto yang sudah terlanjur ter-upload agar tidak menumpuk
        await supabase.storage.from("selfies").remove([filePath]);
        setStep({ name: "error", message: result.error });
        return;
      }

      // Hitung isLate dari recordedAt yang dikembalikan server
      const isLate =
        nextType === "masuk" &&
        !!result.recordedAt &&
        !!location.check_in_time &&
        (() => {
          const recorded = new Date(result.recordedAt!);
          const wibMinutes =
            ((recorded.getUTCHours() + 7) % 24) * 60 + recorded.getUTCMinutes();
          const [h, m] = location.check_in_time.split(":").map(Number);
          return wibMinutes > h * 60 + m;
        })();

      setStep({
        name: "success",
        type: nextType,
        locationName: location.name,
        recordedAt: result.recordedAt ?? new Date().toISOString(),
        isLate,
      });
    } catch {
      setStep({
        name: "error",
        message: "Terjadi kesalahan koneksi. Periksa internet dan coba lagi.",
      });
    }
  }, [step, profile.id, nextType]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center p-4">
      {/* Canvas tersembunyi untuk mengambil frame dari video */}
      <canvas ref={canvasRef} className="hidden" />

      {todayDone && step.name === "idle" && <DoneCard />}
      {!todayDone && step.name === "idle" && (
        <IdleCard
          type={nextType}
          homeBase={profile.home_base}
          onStart={startFlow}
        />
      )}
      {step.name === "getting-gps" && <SpinnerCard label="Mencari lokasi GPS…" />}
      {step.name === "gps-error" && (
        <ErrorCard
          message={step.message}
          onRetry={startFlow}
          retryLabel="Coba lagi"
        />
      )}
      {step.name === "camera" && (
        <CameraView
          videoRef={videoRef}
          locationName={step.location.name}
          onCapture={capturePhoto}
        />
      )}
      {step.name === "camera-error" && (
        <ErrorCard
          message={step.message}
          onRetry={() => setStep({ name: "idle" })}
          retryLabel="Kembali"
        />
      )}
      {step.name === "reviewing" && (
        <ReviewCard
          preview={step.preview}
          type={nextType}
          onRetake={retake}
          onSubmit={submit}
        />
      )}
      {step.name === "submitting" && <SpinnerCard label="Menyimpan absen…" />}
      {step.name === "success" && (
        <SuccessCard
          type={step.type}
          locationName={step.locationName}
          recordedAt={step.recordedAt}
          isLate={step.isLate}
        />
      )}
      {step.name === "error" && (
        <ErrorCard
          message={step.message}
          onRetry={() => setStep({ name: "idle" })}
          retryLabel="Coba lagi"
        />
      )}
    </div>
  );
}

// ─── Sub-komponen UI ──────────────────────────────────────────────────────────

function IdleCard({
  type,
  homeBase,
  onStart,
}: {
  type: AttendanceType;
  homeBase: { id: string; name: string; type: string } | null;
  onStart: () => void;
}) {
  const isMasuk = type === "masuk";
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl bg-white p-8 shadow-lg">
      <div className="text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
          Home base
        </p>
        <p className="mt-1 text-base font-semibold text-zinc-800">
          {homeBase?.name ?? "Belum ditetapkan"}
        </p>
      </div>
      <button
        onClick={onStart}
        className={`w-full rounded-xl py-4 text-lg font-bold text-white transition-colors ${
          isMasuk
            ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
            : "bg-rose-600 hover:bg-rose-700 active:bg-rose-800"
        }`}
      >
        {isMasuk ? "📍 Absen Masuk" : "🏠 Absen Pulang"}
      </button>
      <p className="text-center text-xs text-zinc-400">
        GPS dan kamera akan diminta untuk memverifikasi kehadiran Anda
      </p>
    </div>
  );
}

function DoneCard() {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow-lg text-center">
      <span className="text-5xl">✅</span>
      <h2 className="text-xl font-bold text-zinc-800">Absen selesai hari ini!</h2>
      <p className="text-sm text-zinc-500">
        Anda sudah melakukan absen masuk dan pulang. Sampai jumpa besok!
      </p>
    </div>
  );
}

function SpinnerCard({ label }: { label: string }) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow-lg text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-700" />
      <p className="text-sm text-zinc-600">{label}</p>
    </div>
  );
}

function ErrorCard({
  message,
  onRetry,
  retryLabel,
}: {
  message: string;
  onRetry: () => void;
  retryLabel: string;
}) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow-lg">
      <span className="text-4xl">⚠️</span>
      <p className="text-center text-sm text-zinc-700">{message}</p>
      <button
        onClick={onRetry}
        className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white hover:bg-zinc-700"
      >
        {retryLabel}
      </button>
    </div>
  );
}

function CameraView({
  videoRef,
  locationName,
  onCapture,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  locationName: string;
  onCapture: () => void;
}) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <p className="text-sm text-zinc-600">
        📍 <span className="font-medium">{locationName}</span>{" "}
        <span className="text-emerald-600">— terdeteksi</span>
      </p>
      <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-lg aspect-[3/4]">
        {/* Mirror video untuk selfie agar tidak terbalik */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
          style={{ transform: "scaleX(-1)" }}
        />
      </div>
      <button
        onClick={onCapture}
        aria-label="Ambil foto selfie"
        className="h-16 w-16 rounded-full border-4 border-zinc-900 bg-white shadow-lg transition-transform active:scale-90"
      />
      <p className="text-xs text-zinc-400">
        Ketuk lingkaran putih untuk mengambil foto
      </p>
    </div>
  );
}

function ReviewCard({
  preview,
  type,
  onRetake,
  onSubmit,
}: {
  preview: string;
  type: AttendanceType;
  onRetake: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <p className="text-sm font-medium text-zinc-700">
        Periksa foto selfie Anda
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={preview}
        alt="Preview selfie"
        className="w-full rounded-2xl shadow-lg"
        style={{ transform: "scaleX(-1)" }}
      />
      <div className="flex w-full gap-3">
        <button
          onClick={onRetake}
          className="flex-1 rounded-xl border border-zinc-300 py-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 active:bg-zinc-100"
        >
          Foto ulang
        </button>
        <button
          onClick={onSubmit}
          className={`flex-1 rounded-xl py-3 text-sm font-semibold text-white ${
            type === "masuk"
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-rose-600 hover:bg-rose-700"
          }`}
        >
          Kirim absen
        </button>
      </div>
    </div>
  );
}

function SuccessCard({
  type,
  locationName,
  recordedAt,
  isLate,
}: {
  type: AttendanceType;
  locationName: string;
  recordedAt: string;
  isLate: boolean;
}) {
  const timeStr = new Date(recordedAt).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow-lg text-center">
      <span className="text-5xl">{type === "masuk" ? "👋" : "🏠"}</span>
      <h2 className="text-xl font-bold text-zinc-800">
        {type === "masuk" ? "Absen masuk berhasil!" : "Absen pulang berhasil!"}
      </h2>
      {isLate && (
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
          Tercatat terlambat
        </span>
      )}
      <div className="w-full rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">
        <p className="font-medium text-zinc-800">{locationName}</p>
        <p className="mt-1 text-xs">{timeStr}</p>
      </div>
      <p className="text-xs text-zinc-400">
        {type === "masuk"
          ? "Semangat kerja hari ini! Jangan lupa absen pulang."
          : "Terima kasih atas kerja keras hari ini. Istirahat yang cukup!"}
      </p>
    </div>
  );
}
