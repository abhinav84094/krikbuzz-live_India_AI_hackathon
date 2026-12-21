declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: "fan" | "admin";
      };
    }
  }
}

export {};