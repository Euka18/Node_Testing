// src/errors/NotFoundError.ts
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message); // setzt error.message
    this.name = "NotFoundError"; // sonst heißt er in Logs und Stacktraces nur "Error"
  }
}
