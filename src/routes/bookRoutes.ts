// src/routes/bookRoutes.ts
import { Router } from "express";
import { BookService } from "../services/bookService";
import { validateBody } from "../middleware/validateBody";
import { createBookSchema, updateBookSchema } from "../validation/bookSchemas";
import { Server } from "socket.io";

export function createBookRouter(bookService: BookService, io?: Server) {
  const router = Router();

  router.get("/", async (req, res) => {
    res.json(await bookService.list());
  });

  router.get("/:id", async (req, res) => {
    res.json(await bookService.getById(req.params.id));
  });

  router.delete("/:id", async (req, res) => {
    await bookService.delete(req.params.id);
    res.status(204).send();
  });

  router.patch("/:id", validateBody(updateBookSchema), async (req, res) => {
    const id = req.params.id as string; ///:id ist kein Wildcard-Parameter, also immer ein String
    res.json(await bookService.update(id, req.body));
  });

  // src/routes/bookRoutes.ts, ergänzen (vor router.get("/:id", …))
  router.get("/:id/details", async (req, res) => {
    res.json(await bookService.getWithDetails(req.params.id as string));
  });

  router.post("/", validateBody(createBookSchema), async (req, res) => {
    const book = await bookService.create(req.body);
    io?.emit("book:added", book);
    res.status(201).json(book);
  });

  return router;
}
