// src/auth/tokens.ts
import jwt from "jsonwebtoken";

export const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret";

export interface AuthUser {
  userId: string;
  role: "user" | "admin";
}

export function signAccessToken(
  user: AuthUser,
  expiresIn: jwt.SignOptions["expiresIn"] = "15m",
): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn });
}
