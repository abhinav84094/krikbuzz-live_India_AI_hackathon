
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type MatchFormat = "T20" | "ODI";

function getLocalDateTimeValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() + 5);
  date.setSeconds(0, 0);

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function CreateMatchPage() {
  const router = useRouter();

  const [matchId, setMatchId] = useState("");
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<MatchFormat>("T20");
  const [battingTeam, setBattingTeam] = useState("");
  const [bowlingTeam, setBowlingTeam] = useState("");
  const [scheduledStartAt, setScheduledStartAt] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setScheduledStartAt(getLocalDateTimeValue());
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !matchId.trim() ||
      !title.trim() ||
      !battingTeam.trim() ||
      !bowlingTeam.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (battingTeam.trim() === bowlingTeam.trim()) {
      setError("Batting and bowling teams must be different.");
      return;
    }

    if (!scheduledStartAt) {
      setError("Please select a scheduled start time.");
      return;
    }

    const scheduledDate = new Date(scheduledStartAt);

    if (Number.isNaN(scheduledDate.getTime())) {
      setError("Please enter a valid scheduled start time.");
      return;
    }

    if (scheduledDate.getTime() <= Date.now()) {
      setError("Scheduled start time must be in the future.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/api/matches", {
        matchId: matchId.trim(),
        title: title.trim(),
        format,
        battingTeam: battingTeam.trim(),
        bowlingTeam: bowlingTeam.trim(),
        scheduledStartAt: scheduledDate.toISOString(),
      });

      setSuccess("Match created successfully.");

      setTimeout(() => {
        router.push("/admin/matches");
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "response" in err &&
        err.response &&
        typeof err.response === "object" &&
        "data" in err.response &&
        err.response.data &&
        typeof err.response.data === "object" &&
        "message" in err.response.data
          ? String(err.response.data.message)
          : "Unable to create match. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl p-4 text-white sm:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          Create New Match
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Schedule a T20 or ODI match. The match will automatically
          start at the scheduled time.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7"
      >
        <div>
          <label htmlFor="matchId" className="mb-2 block text-sm font-medium">
            Match ID
          </label>
          <input
            id="matchId"
            value={matchId}
            onChange={(e) => setMatchId(e.target.value)}
            placeholder="e.g. india-australia-t20-01"
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="title" className="mb-2 block text-sm font-medium">
            Match Title
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="India vs Australia - T20"
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="format" className="mb-2 block text-sm font-medium">
            Match Format
          </label>
          <select
            id="format"
            value={format}
            onChange={(e) => setFormat(e.target.value as MatchFormat)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="T20">T20 - 20 Overs</option>
            <option value="ODI">ODI - 50 Overs</option>
          </select>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="battingTeam" className="mb-2 block text-sm font-medium">
              First Batting Team
            </label>
            <input
              id="battingTeam"
              value={battingTeam}
              onChange={(e) => setBattingTeam(e.target.value)}
              placeholder="Team A"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="bowlingTeam" className="mb-2 block text-sm font-medium">
              First Bowling Team
            </label>
            <input
              id="bowlingTeam"
              value={bowlingTeam}
              onChange={(e) => setBowlingTeam(e.target.value)}
              placeholder="Team B"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="scheduledStartAt"
            className="mb-2 block text-sm font-medium"
          >
            Scheduled Start Time
          </label>
          <input
            id="scheduledStartAt"
            type="datetime-local"
            value={scheduledStartAt}
            onChange={(e) => setScheduledStartAt(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
          />
          <p className="mt-2 text-xs text-slate-400">
            Default start time is five minutes from page load.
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

        <button
          type="submit"
          disabled={loading || !scheduledStartAt}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creating Match..." : "Create Scheduled Match"}
        </button>
      </form>
    </main>
  );
}
