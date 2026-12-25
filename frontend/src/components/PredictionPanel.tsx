
"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { submitPrediction } from "@/lib/prediction-api";
import type { PredictionBucket } from "@/types/prediction";

interface PredictionPanelProps {
  matchId: string;
  innings: number;
  overNumber: number;
}

const buckets: PredictionBucket[] = ["0-5", "6-10", "11+"];

export default function PredictionPanel({
  matchId,
  innings,
  overNumber,
}: PredictionPanelProps) {
  const { user, isAuthenticated } = useAuth();

  const [selected, setSelected] = useState<PredictionBucket | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit() {
    if (!selected || !isAuthenticated || loading || submitted) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await submitPrediction(matchId, innings, overNumber, selected);

      setSubmitted(true);
      setMessage(`Prediction submitted for over ${overNumber}!`);
    } catch (err: unknown) {
      console.error("Prediction submission failed:", err);

      setError(
        "Prediction could not be submitted. The over may have started or you may already have predicted."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-white">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">Predict Next Over</h3>
          <p className="mt-1 text-sm text-slate-400">
            Over {overNumber}
          </p>
        </div>

        <span className="rounded-full bg-blue-950 px-3 py-1 text-xs font-semibold text-blue-400">
          +10 points
        </span>
      </div>

      {!isAuthenticated ? (
        <div className="rounded-lg bg-slate-950 p-4 text-center">
          <p className="text-sm text-slate-300">
            Login to participate in predictions.
          </p>
          <a
            href="/login"
            className="mt-3 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500"
          >
            Login
          </a>
        </div>
      ) : user?.role !== "fan" ? (
        <p className="text-sm text-slate-400">
          Predictions are available to fans only.
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-400">
            How many runs will be scored in the next over?
          </p>

          <div className="grid grid-cols-3 gap-2">
            {buckets.map((bucket) => (
              <button
                key={bucket}
                type="button"
                disabled={submitted || loading}
                onClick={() => setSelected(bucket)}
                aria-pressed={selected === bucket}
                className={`rounded-lg border px-2 py-4 text-sm font-bold transition ${
                  selected === bucket
                    ? "border-blue-500 bg-blue-600 text-white"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:border-blue-500"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {bucket}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selected || submitted || loading}
            className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Submitting..."
              : submitted
                ? "Prediction Locked"
                : "Submit Prediction"}
          </button>

          {message && (
            <p role="status" className="mt-3 text-sm text-green-400">
              {message}
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
