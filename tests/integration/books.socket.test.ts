import { createServer, Server as HttpServer } from "http";
import { AddressInfo } from "net";
import { Server } from "socket.io";
import { io as ioc, Socket as ClientSocket } from "socket.io-client";
import request from "supertest";
import { createApp } from "../../src/app";
import { BookService } from "../../src/services/bookService";
import { MongoBookRepository } from "../../src/repositories/mongoBookRepository";
import { Book } from "../../src/types/book";
import { startTestDb, clearTestDb, stopTestDb } from "../helpers/db";

const dune = { title: "Dune", author: "Frank Herbert", isbn: "9780306406157" };

let httpServer: HttpServer;
let io: Server;
let client: ClientSocket;
let client2: ClientSocket;
let app: ReturnType<typeof createApp>;
let repo: MongoBookRepository;

function waitForEvent<T>(
  socket: ClientSocket,
  event: string,
  timeoutMs = 1000,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(`Event "${event}" not received within ${timeoutMs} ms`),
        ),
      timeoutMs,
    );
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

beforeAll(async () => {
  await startTestDb();
}, 60_000);

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  // Echten Socket-Server auf einem freien Port starten
  io = new Server();
  repo = new MongoBookRepository();
  app = createApp({ bookService: new BookService(repo), io });
  httpServer = createServer(app);
  io.attach(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));

  // Echten Client verbinden und warten, bis die Verbindung steht
  const { port } = httpServer.address() as AddressInfo;
  client = ioc(`http://localhost:${port}`, { transports: ["websocket"] });
  await new Promise<void>((resolve) => client.on("connect", () => resolve()));

  //Client 2:
  client2 = ioc(`http://localhost:${port}`, { transports: ["websocket"] });
  await new Promise<void>((resolve) => client2.on("connect", () => resolve()));
});

afterEach(async () => {
  client.disconnect();
  client2.disconnect();
  await new Promise<void>((resolve) => io.close(() => resolve())); // schließt auch den HTTP-Server
  await clearTestDb();
});

describe("socket event book:added", () => {
  it("sends the stored book to connected clients", async () => {
    const eventPromise = waitForEvent<Book>(client, "book:added"); // Listener VOR dem Request

    const resp = await request(app)
      .post("/api/books")
      .send({ ...dune, isbn: "978-0-306-40615-7" });

    const payload = await eventPromise;
    expect(resp.status).toBe(201);
    expect(payload).toEqual(resp.body);
  });

  it("does not send an event when creating the book fails", async () => {
    await repo.create(dune);
    const listener = jest.fn();
    client.on("book:added", listener);

    const resp = await request(app).post("/api/books").send(dune);

    expect(resp.status).toBe(409);
    await new Promise((resolve) => setTimeout(resolve, 100)); // kurz warten, ob doch etwas kommt
    expect(listener).not.toHaveBeenCalled();
  });

  it("sends the stored book to all connected clients", async () => {
    const eventPromiseClient1 = waitForEvent<Book>(client, "book:added");
    const eventPromiseClient2 = waitForEvent<Book>(client2, "book:added");

    const resp = await request(app)
      .post("/api/books")
      .send({ ...dune, isbn: "978-0-306-40615-7" });

    const [payloadClient1, payloadClient2] = await Promise.all([
      eventPromiseClient1,
      eventPromiseClient2,
    ]);
    expect(resp.status).toBe(201);
    expect(payloadClient1).toEqual(resp.body);
    expect(payloadClient2).toEqual(resp.body);
  });
});
