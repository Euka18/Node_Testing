// src/errors/NotFoundError.ts
export class ConflictError extends Error {
  constructor(message: string) {
    super(message); // setzt error.message
    this.name = "ConflictError"; // sonst heißt er in Logs und Stacktraces nur "Error"
  }
}
