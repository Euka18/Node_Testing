// src/middleware/requireAuth.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthUser, JWT_SECRET } from "../auth/token";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.accessToken;
  if (!token) {
    return res
      .status(401)
      .json({ error: "Unauthorized", message: "Missing access token" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthUser; // prüft Signatur + Ablaufdatum
    res.locals.user = { userId: payload.userId, role: payload.role };
    next();
  } catch {
    return res
      .status(401)
      .json({ error: "Unauthorized", message: "Invalid access token" });
  }
}

export function requireRole(role: AuthUser["role"]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user as AuthUser | undefined;
    if (!user) {
      return res
        .status(401)
        .json({ error: "Unauthorized", message: "Not authenticated" });
    }
    if (user.role !== role) {
      return res
        .status(403)
        .json({ error: "Forbidden", message: `Requires role "${role}"` }); // nicht 401
    }
    next();
  };
}
