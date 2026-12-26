
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  PlusCircle,
  MonitorPlay,
  ShieldCheck,
} from "lucide-react";

const navigation = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Match Management",
    href: "/admin/matches",
    icon: Trophy,
  },
  {
    label: "Create New Match",
    href: "/admin/matches/create",
    icon: PlusCircle,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/admin") {
      return pathname === "/admin";
    }

    if (href === "/admin/matches") {
      return (
        pathname === "/admin/matches" ||
        /^\/admin\/matches\/[^/]+$/.test(pathname)
      );
    }

    return pathname === href;
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden min-h-screen w-64 shrink-0 border-r border-slate-800 bg-slate-900/80 lg:flex lg:flex-col">
        <div className="border-b border-slate-800 p-6">
          <Link href="/" className="text-2xl font-bold">
            Krikbuzz <span className="text-blue-500">Live</span>
          </Link>

          <div className="mt-5 flex items-center gap-2">
            <ShieldCheck className="text-blue-400" size={18} />
            <span className="text-sm font-semibold text-slate-300">
              Administration
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-2 p-4">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main Menu
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-blue-600/15 text-blue-400"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <MonitorPlay size={19} />
            Public Live Matches
          </Link>
        </div>
      </aside>

      {/* Mobile Navigation */}
      <div className="border-b border-slate-800 bg-slate-900 lg:hidden">
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-bold">
            Krikbuzz <span className="text-blue-500">Live</span>
          </Link>

          <span className="flex items-center gap-2 text-xs font-semibold text-blue-400">
            <ShieldCheck size={16} />
            Admin
          </span>
        </div>

        <nav className="flex gap-2 overflow-x-auto px-4 pb-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  active
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Icon size={15} />
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-400"
          >
            <MonitorPlay size={15} />
            Public Site
          </Link>
        </nav>
      </div>
    </>
  );
}
