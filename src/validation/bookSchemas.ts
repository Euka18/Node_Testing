// src/validation/bookSchemas.ts
import { z } from "zod";

export const createBookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  isbn: z.string(),
});

export const updateBookSchema = createBookSchema.partial();
