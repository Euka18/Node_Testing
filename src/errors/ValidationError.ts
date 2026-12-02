// src/errors/NotFoundError.ts
export class ValidationError extends Error {
  constructor(message: string) {
    super(message); // setzt error.message
    this.name = "ValidationError"; // sonst heißt er in Logs und Stacktraces nur "Error"
  }
}
