import { borrowBook } from "../../src/services/loanService";
import { loanRepository } from "../../src/repositories/loanRepository";
import { sendLoanConfirmation } from "../../src/services/mailer";
import { logger } from "../../src/utils/logger";
import { ConflictError } from "../../src/errors/ConflictError";

// Jest ersetzt diese Module durch Automocks: alle Funktionen werden jest.fn()
jest.mock("../../src/repositories/loanRepository");
jest.mock("../../src/services/mailer");

// Typisierte Griffe auf die Mocks
const repo = jest.mocked(loanRepository);
const mockedSendMail = jest.mocked(sendLoanConfirmation);

const loan = { id: "loan-1", userId: "user-1", bookId: "book-1" };

beforeEach(() => {
  jest.clearAllMocks(); // Aufrufe aus vorherigen Tests löschen
  jest.spyOn(logger, "info").mockImplementation(() => {}); // beobachten, aber stumm
  jest.spyOn(logger, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks(); // echte Logger-Methoden wiederherstellen
});

describe("borrowBook", () => {
  it("creates the loan when the user has 2 active loans", async () => {
    repo.countActiveLoans.mockResolvedValue(2);
    repo.create.mockResolvedValue(loan);
    mockedSendMail.mockResolvedValue(undefined);

    const result = await borrowBook("user-1", "book-1");

    expect(result).toEqual(loan);
    expect(repo.create).toHaveBeenCalledWith({
      userId: "user-1",
      bookId: "book-1",
    });
  });

  it("throws ConflictError when the user has 3 active loans", async () => {
    //Mock results
    repo.countActiveLoans.mockResolvedValue(3);

    await expect(borrowBook("user-1", "book-1")).rejects.toThrow(ConflictError);
    expect(repo.create).not.toHaveBeenCalled();
    expect(mockedSendMail).not.toHaveBeenCalled();
  });

  it("send email with right data", async () => {
    repo.countActiveLoans.mockResolvedValue(2);
    repo.create.mockResolvedValue(loan);
    mockedSendMail.mockResolvedValue(undefined);

    await borrowBook("user-1", "book-1");
    expect(mockedSendMail).toHaveBeenCalledWith("user-1", "book-1");
  });

  it("creates the loan even though the mail send failed", async () => {
    repo.countActiveLoans.mockResolvedValue(2);
    repo.create.mockResolvedValue(loan);
    mockedSendMail.mockRejectedValue(undefined);

    const result = await borrowBook("user-1", "book-1");

    expect(result).toEqual(loan);
    expect(repo.create).toHaveBeenCalledWith({
      userId: "user-1",
      bookId: "book-1",
    });
    expect(logger.error).toHaveBeenCalled();
  });

  it("still logs the created loan when the confirmation mail fails", async () => {
    repo.countActiveLoans.mockResolvedValue(2);
    repo.create.mockResolvedValue(loan);
    mockedSendMail.mockRejectedValue(new Error("SMTP server unavailable"));

    await borrowBook("user-1", "book-1");

    expect(logger.info).toHaveBeenCalledWith("Loan loan-1 created");
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to send confirmation for loan loan-1",
    );
  });
});
