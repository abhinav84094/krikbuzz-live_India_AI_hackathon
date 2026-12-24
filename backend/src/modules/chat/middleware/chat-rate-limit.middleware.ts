import { rateLimit, ipKeyGenerator } from "express-rate-limit";

export const chatRateLimiter = rateLimit({
  windowMs: 10 * 1000,
  limit: 3,

  keyGenerator: (req) => {
    const userId = req.user?.userId;

    if (userId) {
      return `user:${userId}`;
    }

    return `ip:${ipKeyGenerator(req.ip ?? "127.0.0.1")}`;
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many messages. Please wait before sending again.",
  },
});