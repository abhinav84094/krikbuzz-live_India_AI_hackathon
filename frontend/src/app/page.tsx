import { Suspense } from "react";
import { getMatches } from "@/lib/match-api";
import LiveMatchCard from "@/components/LiveMatchCard";

async function LiveMatches() {
  const matches = await getMatches();

  if (matches.length === 0) {
    return <p className="text-slate-400">No matches available.</p>;
  }

  return (
    <div className="grid gap-5">
      {matches.map((match) => (
        <LiveMatchCard key={match.matchId} initialMatch={match} />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <h1 className="mb-8 text-3xl font-bold">Krikbuzz Live</h1>
      <h2 className="mb-5 text-xl font-semibold">Live Matches</h2>

      <Suspense fallback={<p className="text-slate-400">Loading matches...</p>}>
        <LiveMatches />
      </Suspense>
    </main>
  );
}