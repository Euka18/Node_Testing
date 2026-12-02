// src/models/bookModel.ts
import { Schema, model } from "mongoose";

const bookSchema = new Schema(
  {
    title: { type: String, required: true },
    author: { type: String, required: true },
    isbn: { type: String, required: true },
  },
  { timestamps: true },
);

export const BookModel = model("Book", bookSchema);
