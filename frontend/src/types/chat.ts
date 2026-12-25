
export interface ChatUser {
  _id: string;
  name: string;
}

export interface ChatMessage {
  _id: string;
  matchId: string;
  userId: ChatUser;
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatHistoryResponse {
  success: boolean;
  count: number;
  data: ChatMessage[];
}

export interface SendChatResponse {
  success: boolean;
  message: string;
  data: ChatMessage;
}
