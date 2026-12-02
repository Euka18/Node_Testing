// src/repositories/loanRepository.ts
import { Loan } from "../types/loan";

// Echte Implementierung würde MongoDB nutzen. Im Unit-Test darf sie nie laufen.
export const loanRepository = {
  async countActiveLoans(userId: string): Promise<number> {
    throw new Error("Real DB must not be called in unit tests");
  },
  async create(data: { userId: string; bookId: string }): Promise<Loan> {
    throw new Error("Real DB must not be called in unit tests");
  },
};
