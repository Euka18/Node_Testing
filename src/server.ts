// src/server.ts
import mongoose from "mongoose";
import { MongoBookRepository } from "./repositories/mongoBookRepository";
import { createApp } from "./app";
import { BookService } from "./services/bookService";
import { InMemoryBookRepository } from "./repositories/inMemoryBookRepository";
import { Server } from "socket.io";
import { createServer } from "http";

// const app = createApp({
//   bookService: new BookService(new InMemoryBookRepository()),
// });
// app.listen(3000, () => console.log("Server läuft auf http://localhost:3000"));

async function main() {
  await mongoose.connect(
    process.env.MONGO_URI ?? "mongodb://localhost:27017/node-testing-lab",
  );
  const io = new Server(); //1. Socket Server
  const app = createApp({
    bookService: new BookService(new MongoBookRepository()),
    io,
  });
  const httpServer = createServer(app); //HTTP Server mit App
  io.attach(httpServer); //SocketIO an selben Server hängen
  httpServer.listen(3000, () =>
    console.log("Server läuft auf http://localhost:3000"),
  );
}

main();
