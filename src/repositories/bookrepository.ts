import { Book, BookInput } from "../types/book";

export interface BookRepository {
  findById(id: string): Promise<Book | null>;
  findAll(): Promise<Book[]>;
  findByIsbn(isbn: string): Promise<Book | null>;
  create(input: BookInput): Promise<Book>;
  update(id: string, changes: Partial<BookInput>): Promise<Book>;
  delete(id: string): Promise<void>;
}
