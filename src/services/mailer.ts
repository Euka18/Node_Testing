// src/services/mailer.ts
export async function sendLoanConfirmation(
  userId: string,
  bookId: string,
): Promise<void> {
  throw new Error("Real e-mails must not be sent in unit tests");
}
