
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import {
  signupUser,
  loginUser
} from "../services/auth.service";

const signupSchema = z.object({
  name: z.string().trim().min(2).max(50),
  email: z.string().email().transform(v => v.toLowerCase()),
  password: z.string().min(8).max(72)
});

const loginSchema = z.object({
  email: z.string().email().transform(v => v.toLowerCase()),
  password: z.string().min(1).max(72)
});

export const signup = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = signupSchema.parse(req.body);

    const result = await signupUser(
      data.name,
      data.email,
      data.password
    );

    res.status(201).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        message: "Invalid signup details",
        errors: error.issues
      });
      return;
    }

    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = loginSchema.parse(req.body);

    const result = await loginUser(
      data.email,
      data.password
    );

    res.status(200).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        message: "Invalid login details",
        errors: error.issues
      });
      return;
    }

    next(error);
  }
};
