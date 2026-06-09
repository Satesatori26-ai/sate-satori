"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/absen", label: "Absen", icon: "📍" },
  { href: "/riwayat", label: "Riwayat", icon: "📋" },
  { href: "/profil", label: "Profil", icon: "👤" },
] as const;

export function CrewNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-lg justify-around">
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors ${
                active ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-700"
              }`}
            >
              <span className="text-xl leading-none">{icon}</span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
