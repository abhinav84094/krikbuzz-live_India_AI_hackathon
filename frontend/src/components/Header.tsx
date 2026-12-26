
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";

export default function Header() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="text-xl font-bold">
          Krikbuzz <span className="text-blue-500">Live</span>
        </Link>

        <nav className="flex items-center gap-3">
          {!isLoading && (
            <>
              {isAuthenticated && user ? (
                <>
                  {/* Admin Panel - Only visible to administrators */}
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                    >
                      Admin Panel
                    </Link>
                  )}

                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold">{user.name}</p>
                    <p className="text-xs capitalize text-slate-400">
                      {user.role}
                    </p>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium transition hover:bg-slate-800"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:text-white"
                  >
                    Login
                  </Link>

                  <Link
                    href="/signup"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
