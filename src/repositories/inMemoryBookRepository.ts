// src/repositories/inMemoryBookRepository.ts
import { BookRepository } from "./bookrepository";
import { Book, BookInput } from "../types/book";

export class InMemoryBookRepository implements BookRepository {
  private books = new Map<string, Book>();
  private nextId = 1;

  async findById(id: string) {
    return this.books.get(id) ?? null;
  }
  async findAll() {
    return [...this.books.values()];
  }
  async findByIsbn(isbn: string) {
    return [...this.books.values()].find((b) => b.isbn === isbn) ?? null;
  }
  async create(input: BookInput) {
    const book = { id: String(this.nextId++), ...input };
    this.books.set(book.id, book);
    return book;
  }
  async update(id: string, changes: Partial<BookInput>) {
    const existing = this.books.get(id);
    if (!existing) throw new Error(`Book ${id} not found`);
    const updated = { ...existing, ...changes };
    this.books.set(id, updated);
    return updated;
  }
  async delete(id: string) {
    this.books.delete(id);
  }
}
