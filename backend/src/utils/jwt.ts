
import jwt from "jsonwebtoken";

interface TokenPayload {
  userId: string;
  role: "fan" | "admin";
}

export const generateToken = (payload: TokenPayload) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing");
  }

  return jwt.sign(payload, secret, {
    expiresIn: "7d"
  });
};
