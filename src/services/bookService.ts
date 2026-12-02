import { ConflictError } from "../errors/ConflictError";
import { ValidationError } from "../errors/ValidationError";
import { NotFoundError } from "../errors/NotFoundError";
import { isValidIsbn, normalizeIsbn } from "../logic/isbn";
import { BookRepository } from "../repositories/bookrepository";
import { Book, BookInput } from "../types/book";
import { fetchBookDetails } from "../clients/openLibraryClient";

export class BookService {
  constructor(
    private readonly repo: BookRepository,
    private readonly fetchDetails = fetchBookDetails, // Standard: der echte Client
  ) {}

  async getById(id: string): Promise<Book> {
    const book = await this.repo.findById(id);
    if (!book) {
      throw new NotFoundError(`Book with id "${id}" not found`);
    }
    return book;
  }

  async list(): Promise<Book[]> {
    return this.repo.findAll();
  }

  async create(input: BookInput): Promise<Book> {
    if (input.title.trim().length === 0) {
      throw new ValidationError("Book title must not be empty");
    }

    if (!isValidIsbn(input.isbn)) {
      throw new ValidationError(`Invalid ISBN-13: "${input.isbn}"`);
    }

    const isbn = normalizeIsbn(input.isbn);
    const existing = await this.repo.findByIsbn(isbn);
    if (existing) {
      throw new ConflictError(
        `A book with ISBN "${input.isbn}" already exists`,
      );
    }

    return this.repo.create({ ...input, isbn });
  }

  async update(id: string, changes: Partial<BookInput>): Promise<Book> {
    await this.getById(id); // wirft NotFoundError, wenn es das Buch nicht gibt

    if (changes.isbn !== undefined && !isValidIsbn(changes.isbn)) {
      throw new ValidationError(`Invalid ISBN-13: "${changes.isbn}"`);
    }

    return this.repo.update(id, changes);
  }

  async delete(id: string): Promise<void> {
    await this.getById(id); // wirft NotFoundError, wenn es das Buch nicht gibt
    await this.repo.delete(id);
  }

  async getWithDetails(id: string) {
    const book = await this.getById(id);
    const details = await this.fetchDetails(book.isbn);
    return { ...book, details };
  }
}
