// src/app.ts
import express from "express";
import cookieParser from "cookie-parser";
import { BookService } from "./services/bookService";
import { createBookRouter } from "./routes/bookRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { requireAuth, requireRole } from "./middleware/requireAuth";
import { Server } from "socket.io";

export function createApp(deps: { bookService: BookService; io?: Server }) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/books", createBookRouter(deps.bookService, deps.io));

  app.get("/api/me", requireAuth, (req, res) => {
    res.json(res.locals.user);
  });

  app.get(
    "/api/admin/stats",
    requireAuth,
    requireRole("admin"),
    async (req, res) => {
      const books = await deps.bookService.list();
      res.json({ totalBooks: books.length });
    },
  );

  app.use(errorHandler); // muss nach den Routen stehen
  return app;
}
