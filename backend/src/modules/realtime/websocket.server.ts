
import { WebSocket, WebSocketServer } from "ws";
import type { Server } from "http";
import type { IncomingMessage } from "http";
import { URL } from "url";

import { Ball } from "../match/models/ball.model.js";

interface BallEvent {
  type: "ball";
  matchId: string;
  seq: number;
  [key: string]: unknown;
}

interface ClientState {
  matchId: string;
  isReplaying: boolean;
  buffer: BallEvent[];
}

export type MatchLifecycleEvent = {
  type:
    | "match_started"
    | "innings_started"
    | "innings_completed"
    | "match_completed";
  matchId: string;
  innings: number;
  reason?: string;
  [key: string]: unknown;
};

const clients = new Map<WebSocket, ClientState>();

let wss: WebSocketServer;

function sendEvent(
  ws: WebSocket,
  event: BallEvent
): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}

async function handleConnection(
  ws: WebSocket,
  request: IncomingMessage
): Promise<void> {
  const requestUrl = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`
  );

  const matchId = requestUrl.searchParams.get("matchId");
  const sinceValue =
    requestUrl.searchParams.get("since") ?? "0";

  const since = Number(sinceValue);

  if (
    !matchId ||
    !Number.isSafeInteger(since) ||
    since < 0
  ) {
    ws.close(1008, "Invalid matchId or since parameter");
    return;
  }

  clients.set(ws, {
    matchId,
    isReplaying: true,
    buffer: [],
  });

  console.log(
    `WebSocket connected: ${matchId}, since=${since}`
  );

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`WebSocket disconnected: ${matchId}`);
  });

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
    clients.delete(ws);
  });

  try {
    const missedBalls = await Ball.find({
      matchId,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    let lastSentSeq = since;

    for (const ball of missedBalls) {
      const event: BallEvent = {
        type: "ball",
        matchId,
        seq: ball.seq,
        innings: ball.innings,
        overNumber: ball.overNumber,
        ballInOver: ball.ballInOver,
        batsmanRuns: ball.batsmanRuns,
        extras: ball.extras,
        totalRuns: ball.totalRuns,
        isWicket: ball.isWicket,
        isLegalDelivery: ball.isLegalDelivery,
      };

      sendEvent(ws, event);

      lastSentSeq = Math.max(lastSentSeq, ball.seq);
    }

    const state = clients.get(ws);

    if (!state) return;

    state.buffer.sort((a, b) => a.seq - b.seq);

    for (const event of state.buffer) {
      if (event.seq > lastSentSeq) {
        sendEvent(ws, event);
        lastSentSeq = event.seq;
      }
    }

    state.buffer = [];
    state.isReplaying = false;
  } catch (error) {
    console.error("WebSocket replay error:", error);
    ws.close(1011, "Unable to load missed balls");
  }
}

export function initializeWebSocket(server: Server): void {
  wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const requestUrl = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? "localhost"}`
    );

    if (requestUrl.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      void handleConnection(ws, request);
    });
  });

  console.log("WebSocket server initialized");
}

export function broadcastBall(event: BallEvent): void {
  for (const [ws, state] of clients.entries()) {
    if (state.matchId !== event.matchId) {
      continue;
    }

    if (state.isReplaying) {
      state.buffer.push(event);
    } else {
      sendEvent(ws, event);
    }
  }
}

export function broadcastChat(event: {
  type: "chat";
  matchId: string;
  data: {
    _id: string;
    userId: string;
    name: string;
    message: string;
    createdAt: Date;
  };
}): void {
  const payload = JSON.stringify(event);

  for (const [client, metadata] of clients.entries()) {
    if (
      metadata.matchId === event.matchId &&
      client.readyState === WebSocket.OPEN
    ) {
      client.send(payload);
    }
  }
}

export function broadcastCommentary(event: {
  type: "commentary";
  matchId: string;
  data: {
    innings: number;
    seq: number;
    text: string;
  };
}): void {
  const payload = JSON.stringify(event);

  for (const [client, metadata] of clients.entries()) {
    if (
      metadata.matchId === event.matchId &&
      client.readyState === WebSocket.OPEN
    ) {
      client.send(payload);
    }
  }
}

export function broadcastLifecycleEvent(
  event: MatchLifecycleEvent
): void {
  const payload = JSON.stringify(event);

  for (const [client, metadata] of clients.entries()) {
    if (
      metadata.matchId === event.matchId &&
      client.readyState === WebSocket.OPEN
    ) {
      client.send(payload);
    }
  }
}
