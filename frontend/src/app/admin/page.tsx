
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { getMatches } from "@/lib/match-api";
import type { Match } from "@/types/match";

export default function AdminDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  const [matches, setMatches] = useState<Match[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (user?.role !== "admin") {
      router.replace("/");
      return;
    }

    async function loadDashboard() {
      try {
        const data = await getMatches();
        setMatches(data);
      } catch {
        setError("Unable to load match statistics.");
      } finally {
        setLoadingMatches(false);
      }
    }

    loadDashboard();
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || !isAuthenticated || user?.role !== "admin") {
    return (
      <div className="grid min-h-[60vh] place-items-center text-white">
        <p className="text-slate-400">Verifying admin access...</p>
      </div>
    );
  }

  const liveMatches = matches.filter(
    (match) => match.status === "live"
  ).length;

  const completedMatches = matches.filter(
    (match) => match.status === "completed"
  ).length;

  const upcomingMatches = matches.filter(
    (match) => match.status === "upcoming"
  ).length;

  const stats = [
    {
      label: "Total Matches",
      value: loadingMatches ? "..." : matches.length,
      icon: "🏏",
    },
    {
      label: "Live Matches",
      value: loadingMatches ? "..." : liveMatches,
      icon: "🔴",
    },
    {
      label: "Upcoming Matches",
      value: loadingMatches ? "..." : upcomingMatches,
      icon: "📅",
    },
    {
      label: "Completed Matches",
      value: loadingMatches ? "..." : completedMatches,
      icon: "🏆",
    },
  ];

  return (
    <main className="min-w-0 text-white">
      {/* Dashboard Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-5 md:px-8">
        <div>
          <h1 className="text-xl font-bold md:text-2xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Welcome back, {user?.name || "Administrator"}
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm transition hover:bg-slate-800"
        >
          Live Website
        </Link>
      </header>

      <div className="p-5 md:p-8">
        {/* Platform Overview */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold">
            Platform Overview
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Current match statistics from your platform.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-slate-900 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {stat.label}
                </p>
                <span className="text-2xl">{stat.icon}</span>
              </div>

              <p className="mt-4 text-3xl font-bold">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Recent Matches */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recent Matches</h2>
              <p className="mt-1 text-sm text-slate-400">
                Matches currently registered in the system.
              </p>
            </div>

            <Link
              href="/admin/matches"
              className="text-sm font-medium text-blue-400 transition hover:text-blue-300"
            >
              Manage Matches →
            </Link>
          </div>

          {loadingMatches ? (
            <p className="py-6 text-sm text-slate-400">
              Loading matches...
            </p>
          ) : matches.length === 0 ? (
            <p className="py-6 text-sm text-slate-400">
              No matches found.
            </p>
          ) : (
            <div className="space-y-3">
              {matches.slice(0, 5).map((match) => (
                <div
                  key={match.matchId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4"
                >
                  <div>
                    <p className="font-medium">{match.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {match.format} · {match.matchId}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs capitalize text-slate-300">
                    {match.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
