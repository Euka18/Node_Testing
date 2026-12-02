export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
}

export type BookInput = Omit<Book, "id">;
