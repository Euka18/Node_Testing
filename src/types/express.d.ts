// src/types/express.d.ts
import { AuthUser } from "../auth/tokens";

declare global {
  namespace Express {
    interface Locals {
      user?: AuthUser;
    }
  }
}

export {};
