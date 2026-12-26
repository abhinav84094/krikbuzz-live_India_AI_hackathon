
"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { Send, Sparkles, Bot, User, Loader2 } from "lucide-react";

interface Props {
  matchId: string;
}

interface AskResponse {
  success: boolean;
  data: {
    answer: string;
    supported: boolean;
  };
}

interface ConversationMessage {
  id: number;
  question: string;
  answer: string;
  supported: boolean;
}

const suggestions = [
  "What is the current score?",
  "What is the current run rate?",
  "How many wickets have fallen?",
  "How many overs have been bowled?",
  "How many runs in the last over?",
];

export default function AskMatchPanel({ matchId }: Props) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (trimmedQuestion.length < 3) {
      setError("Please enter a question with at least 3 characters.");
      return;
    }

    if (trimmedQuestion.length > 500) {
      setError("Question cannot exceed 500 characters.");
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");
    setQuestion("");

    try {
      const response = await api.post<AskResponse>(
        `/api/matches/${encodeURIComponent(matchId)}/ask`,
        {
          question: trimmedQuestion,
        }
      );

      const result = response.data.data;

      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          question: trimmedQuestion,
          answer: result.answer,
          supported: result.supported,
        },
      ]);
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (err as {
              response?: {
                data?: { message?: string };
              };
            }).response?.data?.message
          : undefined;

      setError(
        message || "Unable to get an answer. Please try again."
      );

      setQuestion(trimmedQuestion);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-violet-500/20 bg-slate-900">
      <div className="border-b border-slate-800 bg-violet-500/5 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Sparkles size={21} />
          </div>

          <div>
            <h3 className="font-bold text-white">
              Ask the Match
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Ask questions about match statistics.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="py-3">
            <div className="mb-4 flex items-center gap-2 text-sm text-slate-300">
              <Bot size={18} className="text-violet-300" />
              <span>
                Hello! What would you like to know about this match?
              </span>
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Suggested questions
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={loading}
                  onClick={() => setQuestion(suggestion)}
                  className="rounded-full border border-slate-700 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-violet-500/50 hover:text-white disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            className="max-h-96 space-y-5 overflow-y-auto pr-1"
            aria-live="polite"
          >
            {messages.map((message) => (
              <div key={message.id} className="space-y-3">
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 rounded-lg bg-blue-500/10 p-2 text-blue-300">
                    <User size={15} />
                  </div>

                  <div className="min-w-0 rounded-xl rounded-tl-none bg-slate-800 p-3">
                    <p className="text-sm leading-6 text-white">
                      {message.question}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="mt-0.5 rounded-lg bg-violet-500/10 p-2 text-violet-300">
                    <Bot size={15} />
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl rounded-tl-none border border-slate-700 bg-slate-950 p-3">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">
                      {message.answer}
                    </p>

                    <p
                      className={`mt-3 text-[10px] font-semibold uppercase tracking-wider ${
                        message.supported
                          ? "text-green-400"
                          : "text-amber-400"
                      }`}
                    >
                      {message.supported
                        ? "Match data response"
                        : "Unsupported by available match data"}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Loader2 size={17} className="animate-spin" />
                Checking match data...
              </div>
            )}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-500/10 p-3 text-xs text-red-400"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor={`ask-match-${matchId}`} className="sr-only">
            Ask a question about this match
          </label>

          <input
            id={`ask-match-${matchId}`}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about the match..."
            maxLength={500}
            disabled={loading}
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            aria-label="Send question"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <Loader2 size={19} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </form>

        <p className="text-center text-[10px] text-slate-500">
          Answers are based on available stored match data.
        </p>
      </div>
    </section>
  );
}
