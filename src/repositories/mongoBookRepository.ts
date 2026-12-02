// src/repositories/mongoBookRepository.ts
import { BookModel } from "../models/bookModel";
import { BookRepository } from "./bookrepository";
import { Book, BookInput } from "../types/book";
import { isValidObjectId } from "mongoose";

// Mongo-Dokument → unser Book-Typ (aus _id wird id)
function toBook(doc: any): Book {
  return {
    id: doc._id.toString(),
    title: doc.title,
    author: doc.author,
    isbn: doc.isbn,
  };
}

export class MongoBookRepository implements BookRepository {
  async findById(id: string) {
    if (!isValidObjectId(id)) return null; // ungültiges Format → so ein Buch kann es nicht geben
    const doc = await BookModel.findById(id).lean();
    return doc ? toBook(doc) : null;
  }

  async findAll() {
    const docs = await BookModel.find().lean();
    return docs.map(toBook);
  }

  async findByIsbn(isbn: string) {
    const doc = await BookModel.findOne({ isbn }).lean();
    return doc ? toBook(doc) : null;
  }

  async create(input: BookInput) {
    const doc = await BookModel.create(input);
    return toBook(doc);
  }

  async update(id: string, changes: Partial<BookInput>) {
    const doc = await BookModel.findByIdAndUpdate(id, changes, {
      new: true,
    }).lean();
    if (!doc) throw new Error(`Book ${id} not found`);
    return toBook(doc);
  }

  async delete(id: string) {
    await BookModel.findByIdAndDelete(id);
  }
}
