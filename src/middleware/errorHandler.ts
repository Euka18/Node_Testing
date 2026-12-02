// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { NotFoundError } from "../errors/NotFoundError";
import { ValidationError } from "../errors/ValidationError";
import { ConflictError } from "../errors/ConflictError";
import { ExternalServiceError } from "../errors/ExternalServiceError";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: err.name, message: err.message });
  }
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.name, message: err.message });
  }
  if (err instanceof ConflictError) {
    return res.status(409).json({ error: err.name, message: err.message });
  }
  if (err instanceof ExternalServiceError) {
    return res.status(502).json({ error: err.name, message: err.message });
  }
  return res
    .status(500)
    .json({ error: "InternalServerError", message: "Something went wrong" });
}
