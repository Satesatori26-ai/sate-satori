import type { ProfileWithLocation } from "@/lib/types/database";

export function CrewRow({
  member,
  roleLabel,
}: {
  member: ProfileWithLocation;
  roleLabel: string;
}) {
  return (
    <li className="flex flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-zinc-900">
            {member.full_name}
          </p>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
            {roleLabel}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {member.phone ? `${member.phone} · ` : ""}
          Home base:{" "}
          {member.home_base ? member.home_base.name : "Belum ditugaskan"}
        </p>
      </div>
    </li>
  );
}
