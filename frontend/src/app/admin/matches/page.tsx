
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { getMatches } from "@/lib/match-api";
import type { Match } from "@/types/match";

type MatchFilter = "all" | "upcoming" | "live" | "completed";

export default function AdminMatchesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<MatchFilter>("all");

  const loadMatches = useCallback(async () => {
    try {
      setError("");
      const data = await getMatches();
      setMatches(data);
    } catch {
      setError("Unable to load matches. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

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

    void loadMatches();
  }, [isLoading, isAuthenticated, user, router, loadMatches]);

  const filteredMatches = useMemo(() => {
    if (filter === "all") return matches;
    return matches.filter((match) => match.status === filter);
  }, [matches, filter]);

  async function controlSimulator(
    matchId: string,
    action: "start" | "stop"
  ) {
    if (action === "stop") {
      const confirmed = window.confirm(
        "Emergency stop this match simulator? This will stop ball generation but will not mark the match completed."
      );

      if (!confirmed) return;
    }

    try {
      setActionLoading(matchId);
      setError("");
      setMessage("");

      const response = await api.post(
        `/api/matches/${encodeURIComponent(matchId)}/simulate`,
        { action }
      );

      setMessage(
        response.data?.message ||
          (action === "start"
            ? "Match simulator started successfully."
            : "Emergency stop command sent successfully.")
      );

      await loadMatches();
    } catch (err: unknown) {
      const errorMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "data" in err.response &&
        typeof err.response.data === "object" &&
        err.response.data !== null &&
        "message" in err.response.data
          ? String(err.response.data.message)
          : "Simulator operation failed.";

      setError(errorMessage);
    } finally {
      setActionLoading(null);
    }
  }

  if (isLoading || !isAuthenticated || user?.role !== "admin") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 text-white">
        Verifying admin access...
      </main>
    );
  }

  const counts = {
    all: matches.length,
    upcoming: matches.filter((m) => m.status === "upcoming").length,
    live: matches.filter((m) => m.status === "live").length,
    completed: matches.filter((m) => m.status === "completed").length,
  };

  const filters: { label: string; value: MatchFilter; count: number }[] = [
    { label: "All Matches", value: "all", count: counts.all },
    { label: "Upcoming", value: "upcoming", count: counts.upcoming },
    { label: "Live", value: "live", count: counts.live },
    { label: "Completed", value: "completed", count: counts.completed },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="flex flex-col justify-between gap-5 border-b border-slate-800 px-5 py-6 sm:flex-row sm:items-center md:px-8">
        <div>
          <Link href="/admin" className="text-sm text-blue-400 hover:text-blue-300">
            ← Admin Dashboard
          </Link>

          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
            Match Management
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Create matches and manage their lifecycle.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              setLoading(true);
              void loadMatches();
            }}
            disabled={loading}
            className="rounded-lg border border-slate-700 px-4 py-3 text-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>

          <Link
            href="/admin/matches/create"
            className="rounded-lg bg-blue-600 px-5 py-3 text-center text-sm font-semibold hover:bg-blue-500"
          >
            + Create New Match
          </Link>
        </div>
      </header>

      <section className="space-y-7 p-5 md:p-8">
        {message && (
          <div
            role="status"
            className="rounded-lg border border-green-800 bg-green-950/30 p-4 text-sm text-green-300"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-800 bg-red-950/30 p-4 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Total Matches" value={counts.all} />
          <Stat label="Upcoming" value={counts.upcoming} />
          <Stat label="Live Matches" value={counts.live} />
          <Stat label="Completed" value={counts.completed} />
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-5">
            <h2 className="text-lg font-semibold">Manage Matches</h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a match to manage its operations.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto border-b border-slate-800 p-4">
            {filters.map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  filter === item.value
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {item.label}
                <span className="ml-2 opacity-75">{item.count}</span>
              </button>
            ))}
          </div>

          {loading ? (
            <p className="p-8 text-sm text-slate-400">Loading matches...</p>
          ) : filteredMatches.length === 0 ? (
            <div className="p-10 text-center">
              <h3 className="font-semibold">No matches found</h3>
              <p className="mt-2 text-sm text-slate-400">
                {filter === "all"
                  ? "Create your first match to get started."
                  : `There are no ${filter} matches currently.`}
              </p>

              {filter === "all" && (
                <Link
                  href="/admin/matches/create"
                  className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
                >
                  + Create New Match
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {filteredMatches.map((match) => {
                const busy = actionLoading === match.matchId;
                const overs = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

                return (
                  <article
                    key={match.matchId}
                    className="space-y-5 p-5 transition hover:bg-slate-800/30 lg:flex lg:items-center lg:justify-between lg:space-y-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-semibold">
                          {match.title}
                        </h3>
                        <Status status={match.status} />
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        {match.format} · ID: {match.matchId}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                        <span className="font-semibold text-white">
                          {match.battingTeam}: {match.totalRuns}/{match.wickets}
                        </span>
                        <span className="text-slate-400">{overs} overs</span>
                        <span className="text-slate-400">
                          Innings {match.innings}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {match.status === "upcoming" && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            controlSimulator(match.matchId, "start")
                          }
                          className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold hover:bg-green-500 disabled:opacity-50"
                        >
                          {busy ? "Please wait..." : "▶ Start Match"}
                        </button>
                      )}

                      {match.status === "live" && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            controlSimulator(match.matchId, "stop")
                          }
                          className="rounded-lg border border-red-700 px-4 py-2.5 text-sm font-medium text-red-300 hover:bg-red-950/40 disabled:opacity-50"
                        >
                          {busy ? "Please wait..." : "Emergency Stop"}
                        </button>
                      )}

                      <Link
                        href={`/admin/matches/${encodeURIComponent(match.matchId)}`}
                        className="rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-medium text-blue-300 hover:bg-blue-950/40"
                      >
                        Manage Match →
                      </Link>

                      <Link
                        href="/"
                        className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm hover:bg-slate-800"
                      >
                        View Public Page
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}

function Status({ status }: { status: string }) {
  const styles: Record<string, string> = {
    live: "bg-green-950 text-green-400",
    upcoming: "bg-blue-950 text-blue-400",
    completed: "bg-slate-800 text-slate-400",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs capitalize ${
        styles[status] || "bg-slate-800 text-slate-300"
      }`}
    >
      {status}
    </span>
  );
}
