
import {
  Request,
  Response,
  NextFunction
} from "express";

import jwt from "jsonwebtoken";

interface TokenPayload {
  userId: string;
  role: "fan" | "admin";
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      res.status(401).json({
        message: "Authentication required"
      });
      return;
    }

    const token = header.split(" ")[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    const decoded = jwt.verify(token, secret) as TokenPayload;

    if (
      !decoded.userId ||
      !["fan", "admin"].includes(decoded.role)
    ) {
      res.status(401).json({
        message: "Invalid token"
      });
      return;
    }

    req.user = {
      userId: decoded.userId,
      role: decoded.role
    };

    next();
  } catch {
    res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    res.status(401).json({
      message: "Authentication required"
    });
    return;
  }

  if (req.user.role !== "admin") {
    res.status(403).json({
      message: "Admin access required"
    });
    return;
  }

  next();
};
