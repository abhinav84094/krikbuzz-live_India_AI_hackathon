import { ChatMessage } from "../models/chat-message.model.js";

interface GetChatMessagesOptions {
  matchId: string;
  limit?: number;
  before?: string;
}

export async function getChatMessages({
  matchId,
  limit = 50,
  before,
}: GetChatMessagesOptions) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const query: Record<string, unknown> = { matchId };

  if (before) {
    const beforeDate = new Date(before);

    if (Number.isNaN(beforeDate.getTime())) {
      throw new Error("Invalid before timestamp");
    }

    query.createdAt = { $lt: beforeDate };
  }

  const messages = await ChatMessage.find(query)
    .sort({ createdAt: -1, _id: -1 })
    .limit(safeLimit)
    .populate("userId", "name")
    .lean();

  return messages.reverse();
}


interface CreateChatMessageInput {
  matchId: string;
  userId: string;
  message: string;
}

export async function createChatMessage({
  matchId,
  userId,
  message,
}: CreateChatMessageInput) {
  const chatMessage = await ChatMessage.create({
    matchId,
    userId,
    message,
  });

  return ChatMessage.findById(chatMessage._id)
    .populate("userId", "name")
    .lean();
}