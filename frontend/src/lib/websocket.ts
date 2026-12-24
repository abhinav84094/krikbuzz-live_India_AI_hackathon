export function connectToMatch(
  matchId: string,
  since: number,
  onMessage: (data: unknown) => void
): WebSocket {
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL;

  const socket = new WebSocket(
    `${wsUrl}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`
  );

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Invalid WebSocket message:", error);
    }
  };

  socket.onerror = () => {
    console.error("WebSocket connection failed:", {
        url: wsUrl,
        readyState: socket.readyState,
    });
    };

  return socket;
}