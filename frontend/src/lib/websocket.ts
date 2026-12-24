import type { MatchSocketEvent } from "@/types/ball";

interface WebSocketOptions {
  matchId: string;
  getLastSequence: () => number;
  onMessage: (data: MatchSocketEvent) => void;
  onConnectionChange: (status: "connecting" | "connected" | "disconnected") => void;
}

export function connectToMatch({
  matchId,
  getLastSequence,
  onMessage,
  onConnectionChange,
}: WebSocketOptions) {
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let manuallyClosed = false;
  let reconnectAttempts = 0;

  const connect = () => {
    if (manuallyClosed) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL;

    if (!wsUrl) {
      console.error("NEXT_PUBLIC_WS_URL is not configured");
      onConnectionChange("disconnected");
      return;
    }

    onConnectionChange("connecting");

    const since = getLastSequence();

    socket = new WebSocket(
      `${wsUrl}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`
    );

    socket.onopen = () => {
      reconnectAttempts = 0;
      onConnectionChange("connected");
      console.log("WebSocket connected:", matchId);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as MatchSocketEvent;

        onMessage(data);
      } catch (error) {
        console.error("Invalid WebSocket message:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket connection error:", error);
    };

    socket.onclose = () => {
      onConnectionChange("disconnected");

      if (manuallyClosed) return;

      reconnectAttempts++;

      const delay = Math.min(
        1000 * 2 ** (reconnectAttempts - 1),
        10000
      );

      console.log(`Reconnecting in ${delay / 1000} seconds...`);

      reconnectTimer = setTimeout(connect, delay);
    };
  };

  connect();

  return {
    disconnect: () => {
      manuallyClosed = true;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }

      socket?.close();
    },
  };
}