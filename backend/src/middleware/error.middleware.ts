
import {
  Request,
  Response,
  NextFunction
} from "express";

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (error instanceof Error) {
    if (error.message === "EMAIL_ALREADY_EXISTS") {
      res.status(409).json({
        message: "Email already registered"
      });
      return;
    }

    if (error.message === "INVALID_CREDENTIALS") {
      res.status(401).json({
        message: "Invalid email or password"
      });
      return;
    }

    if (error.message === "JWT_SECRET is missing") {
      console.error(error.message);
      res.status(500).json({
        message: "Internal server error"
      });
      return;
    }

    console.error(error);
  }

  res.status(500).json({
    message: "Internal server error"
  });
};
