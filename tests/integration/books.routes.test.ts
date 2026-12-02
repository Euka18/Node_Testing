import request from "supertest";
import { createApp } from "../../src/app";
import { BookService } from "../../src/services/bookService";
import { InMemoryBookRepository } from "../../src/repositories/inMemoryBookRepository";
import { MongoBookRepository } from "../../src/repositories/mongoBookRepository";
import { startTestDb, clearTestDb, stopTestDb } from "../helpers/db";
import { BookModel } from "../../src/models/bookModel";

const dune = { title: "Dune", author: "Frank Herbert", isbn: "9780306406157" };

//Before we used real MongoDB Instance:
// let repo: InMemoryBookRepository;
// let app: ReturnType<typeof createApp>;

// beforeEach(() => {
//   repo = new InMemoryBookRepository(); // jeder Test startet mit leerem "Speicher"
//   app = createApp({ bookService: new BookService(repo) });
// });

//With MongoDB Instance:
beforeAll(async () => {
  await startTestDb();
}, 120_000);

afterEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

let repo: MongoBookRepository;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  repo = new MongoBookRepository();
  app = createApp({ bookService: new BookService(repo) });
});

describe("GET /api/books", () => {
  it("returns an empty array when there are no books", async () => {
    const res = await request(app).get("/api/books");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns all the found books", async () => {
    //Arrange the books
    const first = await repo.create(dune);
    const second = await repo.create({
      title: "Children of Dune",
      author: "Frank Herbert",
      isbn: "9781402894626",
    });
    const resp = await request(app).get("/api/books");

    expect(resp.status).toBe(200);
    expect(resp.body).toEqual([first, second]);
    //Variante B, um felder zu setzen, geht auch: expect. nutzen
    //expect(resp.body).toEqual([{ id: expect.any(String), ...dune }, second]);
  });
});

describe("GET /api/books/:id", () => {
  it("returns the found book found by id, if it exists", async () => {
    const expected = await repo.create(dune);

    const resp = await request(app).get(`/api/books/${expected.id}`);

    expect(resp.statusCode).toBe(200);
    expect(resp.body).toEqual(expected);
    expect(resp.body.id).toBe(expected.id);
  });

  it("throws 404 when the book cannot be found by id", async () => {
    const resp = await request(app).get(`/api/books/123456`);

    expect(resp.status).toBe(404);
  });
});

describe("POST: /api/books", () => {
  it("successfully creates a new book", async () => {
    const resp = await request(app).post("/api/books").send(dune);

    expect(resp.body).toEqual({ id: expect.any(String), ...dune });
    expect(resp.status).toBe(201);
  });

  it.each([
    {
      input: { ...dune, title: 1234 },
      statusCode: 400,
      reason: "a number as title",
    },
    {
      input: { ...dune, title: "" },
      statusCode: 400,
      reason: "an empty title",
    },
    {
      input: { ...dune, isbn: "978030640615" },
      statusCode: 400,
      reason: "a invalid isbn",
    },
  ])(
    "blocks creation of a book with $reason",
    async ({ input, statusCode }) => {
      const resp = await request(app).post("/api/books").send(input);

      expect(resp.status).toBe(statusCode);
    },
  );

  it("blocks creation if the book already exists", async () => {
    await repo.create(dune);

    const resp = await request(app).post("/api/books").send(dune);
    expect(resp.status).toBe(409);
  });
});

describe("DELETE /api/books/:id", () => {
  it("successfully deletes a existing book", async () => {
    const expected = await repo.create(dune);

    //delete the book
    const deleteResp = await request(app).delete(`/api/books/${expected.id}`);
    expect(deleteResp.status).toBe(204);

    //Check if the book was successfully deleted
    const getResp = await request(app).get(`/api/books/${expected.id}`);
    expect(getResp.status).toBe(404);
  });

  it("blocks the delete for a not existing book", async () => {
    const resp = await request(app).delete(`/api/books/1234`);
    expect(resp.status).toBe(404);
  });
});

describe("unexpected errors", () => {
  it("returns 500 without leaking internal details", async () => {
    jest
      .spyOn(repo, "findAll")
      .mockRejectedValue(new Error("DB connection lost"));

    const resp = await request(app).get("/api/books");

    expect(resp.status).toBe(500);
    expect(resp.body).toEqual({
      error: "InternalServerError",
      message: "Something went wrong",
    });
    expect(JSON.stringify(resp.body)).not.toContain("DB connection lost");
  });
});

describe("PATCH /api/books/:id", () => {
  it("updates the title and returns the updated book", async () => {
    const book = await repo.create(dune);

    const resp = await request(app)
      .patch(`/api/books/${book.id}`)
      .send({ title: "Dune Messiah" });

    expect(resp.status).toBe(200);
    expect(resp.body).toEqual({ ...book, title: "Dune Messiah" });
  });

  it("persists the change in the database", async () => {
    const book = await repo.create(dune);

    await request(app)
      .patch(`/api/books/${book.id}`)
      .send({ title: "Dune Messiah" });

    const stored = await BookModel.findById(book.id).lean();
    expect(stored?.title).toBe("Dune Messiah");
  });

  it("returns 404 when the book does not exist", async () => {
    const resp = await request(app)
      .patch("/api/books/674a3f1e9b2c4d5e6f708192")
      .send({ title: "X" });

    expect(resp.status).toBe(404);
  });

  it("returns 400 for an invalid ISBN", async () => {
    const book = await repo.create(dune);

    const resp = await request(app)
      .patch(`/api/books/${book.id}`)
      .send({ isbn: "9781402894621" });

    expect(resp.status).toBe(400);
  });
});

describe("database state", () => {
  it("stores the ISBN without hyphens", async () => {
    const resp = await request(app)
      .post("/api/books")
      .send({ ...dune, isbn: "978-0-306-40615-7" });

    expect(resp.status).toBe(201);
    const stored = await BookModel.findOne({ isbn: "9780306406157" }).lean();
    expect(stored).not.toBeNull();
  });

  it("does not store a duplicate", async () => {
    await request(app).post("/api/books").send(dune);
    await request(app)
      .post("/api/books")
      .send({ ...dune, isbn: "978-0-306-40615-7" });

    expect(await BookModel.countDocuments()).toBe(1);
  });
});

describe("GET /api/books/:id/details", () => {
  function mockOpenLibrary(status: number, body: unknown) {
    return jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
  }

  it("returns the book together with its details", async () => {
    const book = await repo.create(dune);
    mockOpenLibrary(200, {
      title: "Dune",
      number_of_pages: 412,
      publish_date: "1965",
    });

    const resp = await request(app).get(`/api/books/${book.id}/details`);

    expect(resp.status).toBe(200);
    expect(resp.body).toEqual({
      ...book,
      details: { title: "Dune", pages: 412, publishDate: "1965" },
    });
  });

  it("returns details: null when Open Library does not know the ISBN", async () => {
    const book = await repo.create(dune);
    mockOpenLibrary(404, { error: "notfound" });

    const resp = await request(app).get(`/api/books/${book.id}/details`);

    expect(resp.status).toBe(200);
    expect(resp.body.details).toBeNull();
  });

  it("returns 502 when Open Library fails", async () => {
    const book = await repo.create(dune);
    mockOpenLibrary(500, { error: "Internal Server Error" });

    const resp = await request(app).get(`/api/books/${book.id}/details`);

    expect(resp.status).toBe(502);
    expect(resp.body.error).toBe("ExternalServiceError");
  });

  it("returns 404 and does not call Open Library when the book does not exist", async () => {
    const fetchSpy = mockOpenLibrary(200, { title: "irrelevant" });

    const resp = await request(app).get(
      "/api/books/674a3f1e9b2c4d5e6f708192/details",
    );

    expect(resp.status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
