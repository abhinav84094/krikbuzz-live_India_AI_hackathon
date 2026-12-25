
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send, MessageCircle, RefreshCw } from "lucide-react";
import { getChatMessages, sendChatMessage } from "@/lib/chat-api";
import type { ChatMessage } from "@/types/chat";

interface ChatPanelProps {
  matchId: string;
  incomingMessage: ChatMessage | null;
}

export default function ChatPanel({
  matchId,
  incomingMessage,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const addMessage = useCallback((newMessage: ChatMessage) => {
    setMessages((previous) => {
      if (previous.some((item) => item._id === newMessage._id)) {
        return previous;
      }

      return [...previous, newMessage];
    });
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      setError("");
      const data = await getChatMessages(matchId);
      setMessages(data);
    } catch {
      setError("Unable to load chat messages.");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (incomingMessage?.matchId === matchId) {
      addMessage(incomingMessage);
    }
  }, [incomingMessage, matchId, addMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || sending) return;

    try {
      setSending(true);
      setError("");

      const sentMessage = await sendChatMessage(matchId, trimmedMessage);

      addMessage(sentMessage);
      setMessage("");
    } catch (err: unknown) {
      const errorMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (err as {
              response?: {
                data?: { message?: string };
                status?: number;
              };
            }).response
          : undefined;

      if (errorMessage?.status === 429) {
        setError("You are sending messages too quickly. Please wait.");
      } else if (errorMessage?.status === 422) {
        setError(
          errorMessage.data?.message || "This message was rejected."
        );
      } else {
        setError(
          errorMessage?.data?.message || "Failed to send message."
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MessageCircle size={20} />
          Fan Chat
        </h2>

        <button
          type="button"
          onClick={() => void loadMessages()}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Refresh chat"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div
        className="mb-4 h-72 space-y-3 overflow-y-auto rounded-xl bg-slate-950 p-3"
        role="log"
        aria-label="Live match chat"
        aria-live="polite"
        aria-relevant="additions"
      >
        {loading && (
          <p className="text-center text-sm text-slate-400">
            Loading messages...
          </p>
        )}

        {!loading && error && messages.length === 0 && (
          <div className="text-center text-sm text-red-400">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadMessages()}
              className="mt-2 underline"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((item) => (
          <div key={item._id} className="rounded-lg bg-slate-900 p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-blue-400">
                {item.userId?.name || "Fan"}
              </span>

              <time className="text-xs text-slate-500">
                {new Date(item.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>

            <p className="break-words text-sm text-slate-200">
              {item.message}
            </p>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {error && messages.length > 0 && (
        <p className="mb-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Share your thoughts..."
          maxLength={500}
          disabled={sending}
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={sending || !message.trim()}
          aria-label="Send message"
          className="rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </form>

      <p className="mt-2 text-xs text-slate-500">
        Maximum 5 messages per 10 seconds.
      </p>
    </section>
  );
}
