
"use client";

import { useEffect, useState } from "react";
import LiveMatchCard from "@/components/LiveMatchCard";
import { getMatches } from "@/lib/match-api";
import type { Match } from "@/types/match";

export default function Home() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadMatches() {
      try {
        setLoading(true);
        setError("");

        const data = await getMatches();

        if (mounted) {
          setMatches(data);
          setActiveIndex(0);
        }
      } catch (err) {
        console.error("Failed to load matches:", err);

        if (mounted) {
          setError("Unable to load matches. Please try again.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadMatches();

    return () => {
      mounted = false;
    };
  }, []);

  const activeMatch = matches[activeIndex];

  const goToPrevious = () => {
    setActiveIndex((current) =>
      current === 0 ? matches.length - 1 : current - 1
    );
  };

  const goToNext = () => {
    setActiveIndex((current) =>
      current === matches.length - 1 ? 0 : current + 1
    );
  };

  return (
    <main className="min-h-screen bg-slate-950 px-3 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-screen-2xl">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              Live Matches
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Follow your favourite cricket matches live.
            </p>
          </div>

          {!loading && matches.length > 0 && (
            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300">
              Match {activeIndex + 1} of {matches.length}
            </span>
          )}
        </div>

        {loading && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
            <p className="text-slate-400">Loading matches...</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-900 bg-red-950/30 p-6 text-center">
            <p className="text-red-400">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-500"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && matches.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
            <p className="text-slate-400">No matches available right now.</p>
          </div>
        )}

        {!loading && !error && activeMatch && (
          <>
            {/* Only ONE match dashboard is mounted at a time */}
            <div className="w-full">
              <LiveMatchCard
                key={activeMatch.matchId}
                initialMatch={activeMatch}
              />
            </div>

            {/* Match navigation */}
            {matches.length > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:p-4">

                <button
                  onClick={goToPrevious}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 sm:px-5"
                >
                  <span aria-hidden="true">←</span>
                  <span className="hidden sm:inline">Previous</span>
                  <span className="sm:hidden">Prev</span>
                </button>

                <div className="flex items-center gap-2">
                  {matches.map((match, index) => (
                    <button
                      key={match.matchId}
                      onClick={() => setActiveIndex(index)}
                      aria-label={`Show match ${index + 1}: ${match.title}`}
                      aria-current={index === activeIndex ? "true" : undefined}
                      className={`h-2.5 rounded-full transition-all ${
                        index === activeIndex
                          ? "w-7 bg-blue-500"
                          : "w-2.5 bg-slate-600 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={goToNext}
                  className="flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 sm:px-5"
                >
                  <span className="hidden sm:inline">Next</span>
                  <span className="sm:hidden">Next</span>
                  <span aria-hidden="true">→</span>
                </button>

              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
