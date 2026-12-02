// src/services/loanService.ts
import { loanRepository } from "../repositories/loanRepository";
import { sendLoanConfirmation } from "./mailer";
import { logger } from "../utils/logger";
import { ConflictError } from "../errors/ConflictError";
import { Loan } from "../types/loan";

export const MAX_ACTIVE_LOANS = 3;

export async function borrowBook(
  userId: string,
  bookId: string,
): Promise<Loan> {
  const active = await loanRepository.countActiveLoans(userId);
  if (active >= MAX_ACTIVE_LOANS) {
    throw new ConflictError(
      `User "${userId}" already has ${MAX_ACTIVE_LOANS} active loans`,
    );
  }

  const loan = await loanRepository.create({ userId, bookId });
  logger.info(`Loan ${loan.id} created`);

  try {
    await sendLoanConfirmation(userId, bookId);
    logger.info(`Confirmation sent for loan ${loan.id}`);
  } catch {
    // Mail-Fehler sollen die Ausleihe nicht verhindern, nur geloggt werden
    logger.error(`Failed to send confirmation for loan ${loan.id}`);
  }

  return loan;
}
