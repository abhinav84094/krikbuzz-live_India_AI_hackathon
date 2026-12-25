
import { api } from "./api";
import type {
  ChatHistoryResponse,
  ChatMessage,
  SendChatResponse,
} from "@/types/chat";

export async function getChatMessages(
  matchId: string
): Promise<ChatMessage[]> {
  const response = await api.get<ChatHistoryResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/chat`
  );

  if (!response.data.success) {
    throw new Error("Failed to load chat messages");
  }

  return response.data.data;
}

export async function sendChatMessage(
  matchId: string,
  message: string
): Promise<ChatMessage> {
  const response = await api.post<SendChatResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/chat`,
    { message }
  );

  if (!response.data.success) {
    throw new Error("Failed to send message");
  }

  return response.data.data;
}
