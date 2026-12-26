
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

type MatchFormat = "T20" | "ODI" | "TEST";

export default function CreateMatchPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const [matchId, setMatchId] = useState("");
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<MatchFormat>("T20");
  const [battingTeam, setBattingTeam] = useState("");
  const [bowlingTeam, setBowlingTeam] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (isLoading) {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-white">
        Loading...
      </main>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-white">
        <p>Access denied. Admin access required.</p>
        <Link href="/" className="mt-4 inline-block text-blue-400">
          Back to home
        </Link>
      </main>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (battingTeam.trim().toLowerCase() === bowlingTeam.trim().toLowerCase()) {
      setError("Batting and bowling teams must be different.");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/api/matches", {
        matchId: matchId.trim(),
        title: title.trim(),
        format,
        battingTeam: battingTeam.trim(),
        bowlingTeam: bowlingTeam.trim(),
      });

      setSuccess("Match created successfully!");

      setTimeout(() => {
        router.push("/admin/matches");
        router.refresh();
      }, 800);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to create match. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500";

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin/matches"
          className="mb-6 inline-flex text-sm text-slate-400 hover:text-white"
        >
          ← Back to Match Management
        </Link>

        <div className="mb-8">
          <p className="text-sm font-medium text-blue-400">ADMIN PANEL</p>
          <h1 className="mt-2 text-3xl font-bold">Create New Match</h1>
          <p className="mt-2 text-slate-400">
            Add a new cricket match to Krikbuzz Live.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-8"
        >
          <div>
            <label htmlFor="matchId" className="text-sm font-medium">
              Match ID
            </label>
            <input
              id="matchId"
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
              placeholder="india-vs-australia-2027"
              className={inputClass}
              required
              minLength={3}
              maxLength={100}
            />
            <p className="mt-1 text-xs text-slate-500">
              Unique identifier. Use lowercase letters, numbers and hyphens.
            </p>
          </div>

          <div>
            <label htmlFor="title" className="text-sm font-medium">
              Match Title
            </label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="India vs Australia"
              className={inputClass}
              required
              maxLength={150}
            />
          </div>

          <div>
            <label htmlFor="format" className="text-sm font-medium">
              Match Format
            </label>
            <select
              id="format"
              value={format}
              onChange={(e) => setFormat(e.target.value as MatchFormat)}
              className={inputClass}
            >
              <option value="T20">T20</option>
              <option value="ODI">ODI</option>
              <option value="TEST">Test Match</option>
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="battingTeam" className="text-sm font-medium">
                Batting Team
              </label>
              <input
                id="battingTeam"
                value={battingTeam}
                onChange={(e) => setBattingTeam(e.target.value)}
                placeholder="India"
                className={inputClass}
                required
                maxLength={80}
              />
            </div>

            <div>
              <label htmlFor="bowlingTeam" className="text-sm font-medium">
                Bowling Team
              </label>
              <input
                id="bowlingTeam"
                value={bowlingTeam}
                onChange={(e) => setBowlingTeam(e.target.value)}
                placeholder="Australia"
                className={inputClass}
                required
                maxLength={80}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
            <h3 className="font-semibold">Initial Match State</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-slate-500">Status</p>
                <p className="mt-1 font-semibold text-amber-400">Upcoming</p>
              </div>
              <div>
                <p className="text-slate-500">Score</p>
                <p className="mt-1 font-semibold">0/0</p>
              </div>
              <div>
                <p className="text-slate-500">Overs</p>
                <p className="mt-1 font-semibold">0.0</p>
              </div>
              <div>
                <p className="text-slate-500">Innings</p>
                <p className="mt-1 font-semibold">1</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Initial values are controlled by the backend. Creating a match
              does not start the simulator.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
              {success}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              href="/admin/matches"
              className="rounded-lg border border-slate-700 px-5 py-3 text-center text-sm font-medium hover:bg-slate-800"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Creating Match..." : "Create Match"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
