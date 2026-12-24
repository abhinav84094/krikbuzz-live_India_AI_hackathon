import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getChatMessages } from "../services/chat.service.js";

import { createChatMessage } from "../services/chat.service.js";
import { Match } from "../../match/models/match.model.js";

import { broadcastChat } from "../../realtime/websocket.server.js";

const historyQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  before: z.string().datetime().optional(),
});

export async function getChatHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { limit, before } = historyQuerySchema.parse(req.query);

    const matchId = String(req.params.id);

    const messages = await getChatMessages({
      matchId,
      limit,
      before,
    });

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
}

const createMessageSchema = z.object({
  message: z.string().trim().min(1).max(500),
});

export async function sendChatMessage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { message } = createMessageSchema.parse(req.body);

    const matchId = String(req.params.id);
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const match = await Match.findOne({ matchId }).select("matchId");

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const savedMessage = await createChatMessage({
      matchId,
      userId,
      message,
    });

    const populatedUser = savedMessage?.userId as unknown as {
      _id: { toString(): string };
      name: string;
    };

    if (savedMessage) {
      broadcastChat({
        type: "chat",
        matchId,
        data: {
          _id: savedMessage._id.toString(),
          userId: populatedUser._id.toString(),
          name: populatedUser.name,
          message: savedMessage.message,
          createdAt: savedMessage.createdAt,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message: "Chat message sent successfully",
      data: savedMessage,
    });
  } catch (error) {
    next(error);
  }
}