import { BookService } from "../../src/services/bookService";
import { BookRepository } from "../../src/repositories/bookrepository";
import { Book } from "../../src/types/book";
import { NotFoundError } from "../../src/errors/NotFoundError";
import { ValidationError } from "../../src/errors/ValidationError";
import { ConflictError } from "../../src/errors/ConflictError";

const dune: Book = {
  id: "1",
  title: "Dune",
  author: "Frank Herbert",
  isbn: "9780306406157",
};

let repo: jest.Mocked<BookRepository>;
let service: BookService;

//before Each test mock the repo
beforeEach(() => {
  repo = {
    findById: jest.fn(),
    findAll: jest.fn(),
    findByIsbn: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  service = new BookService(repo);
});

describe("BookService: getById", () => {
  it("Returns the book found by id", async () => {
    //Mock the Repo Result
    repo.findById.mockResolvedValue(dune);

    const book = await service.getById("123456789");
    expect(book).toEqual(dune);
    expect(repo.findById).toHaveBeenCalledWith("123456789");
  });

  it("Throws NotFoundError, book could not be found", async () => {
    //Mock the Repo Result
    repo.findById.mockResolvedValue(null);

    await expect(service.getById("123456789")).rejects.toThrow(NotFoundError);
  });
});

describe("BookService: list", () => {
  const bookArray = [
    dune,
    {
      id: "123456789",
      title: "Mock Book 2",
      author: "Frank Herbert",
      isbn: "9781402894626",
    },
  ];

  it("Returns all books", async () => {
    //Mock the repo result
    repo.findAll.mockResolvedValue(bookArray);

    const books = await service.list();

    expect(books).toHaveLength(2);
    expect(books).toEqual(bookArray);
  });

  it("Returns an empty array if no books are found", async () => {
    //Mock repo result
    repo.findAll.mockResolvedValue([]);

    const books = await service.list();

    expect(books).toHaveLength(0);
    expect(books).toEqual([]);
  });
});

describe("BookService: delete", () => {
  it("Deletes the book when it exists", async () => {
    //Mock repo result
    repo.findById.mockResolvedValue(dune);

    await service.delete(dune.id);
    expect(repo.delete).toHaveBeenCalledWith(dune.id);
  });

  it("Delete throws NotFoundError when the book does not exist", async () => {
    //Mock repo result
    repo.findById.mockResolvedValue(null);

    await expect(service.delete("12345")).rejects.toThrow(NotFoundError);
    expect(repo.delete).not.toHaveBeenCalled();
  });
});

describe("BookService: create", () => {
  const mockBook: Book = {
    id: "123456789",
    title: "Mock Book 2",
    author: "Frank Herbert",
    isbn: "9781402894626",
  };

  const inputBook = {
    title: "Mock Book 2",
    author: "Frank Herbert",
    isbn: "9781402894626",
  };

  it("Returns the new Book", async () => {
    //Mock repo result
    repo.findByIsbn.mockResolvedValue(null);
    repo.create.mockResolvedValue(mockBook);

    const newBook = await service.create(inputBook);
    expect(newBook).toEqual(mockBook);
  });

  it("Throws ValidationError on empty title", async () => {
    await expect(
      service.create({
        ...inputBook,
        title: "",
      }),
    ).rejects.toThrow(ValidationError);
    expect(repo.findByIsbn).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("Throws ValidationError on title with one space", async () => {
    await expect(
      service.create({
        ...inputBook,
        title: " ",
      }),
    ).rejects.toThrow(ValidationError);
    expect(repo.findByIsbn).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("Returns a new Book for title: 'A'", async () => {
    const mockBookWithTitleA = {
      ...mockBook,
      title: "A",
    };
    const inputWithTitleA = { ...inputBook, title: "A" };

    //Mock repo
    repo.findByIsbn.mockResolvedValue(null);
    repo.create.mockResolvedValue(mockBookWithTitleA);

    const newBook = await service.create(inputWithTitleA);

    expect(newBook).toEqual(mockBookWithTitleA);
    expect(repo.findByIsbn).toHaveBeenCalledWith(inputWithTitleA.isbn);
  });

  it.each([
    { isbn: "978140289462", reason: "number length of 12" },
    { isbn: "9781402894621", reason: "Checksum" },
  ])("Throws ValidationError for invalide ISBN $reason", async ({ isbn }) => {
    const inputBook = {
      title: "Mock Book 2",
      author: "Frank Herbert",
      isbn,
    };

    await expect(service.create(inputBook)).rejects.toThrow(ValidationError);
    expect(repo.findByIsbn).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("Throws ConflictError for a already existing isbn", async () => {
    //Mock result
    repo.findByIsbn.mockResolvedValue(mockBook);

    await expect(service.create(inputBook)).rejects.toThrow(ConflictError);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("throws ConflictError when the ISBN already exists without hyphens", async () => {
    const inputWithHyphens = { ...inputBook, isbn: "978-14-028-9-4626" };

    //Der Stub antwortet nur bei der bereinigten ISBN mit "existiert", wie die echte DB
    repo.findByIsbn.mockImplementation(async (isbn) =>
      isbn === "9781402894626" ? mockBook : null,
    );

    await expect(service.create(inputWithHyphens)).rejects.toThrow(
      ConflictError,
    );
    expect(repo.findByIsbn).toHaveBeenCalledWith("9781402894626");
    expect(repo.create).not.toHaveBeenCalled();
  });

  describe("BookService.update", () => {
    it("updates the book and returns the result", async () => {
      const changes = { title: "Dune Messiah" };
      const updated = { ...dune, ...changes };
      repo.findById.mockResolvedValue(dune);
      repo.update.mockResolvedValue(updated);

      const result = await service.update(dune.id, changes);

      expect(result).toEqual(updated);
      expect(repo.update).toHaveBeenCalledWith(dune.id, changes);
    });

    it("throws NotFoundError and does not update when the book does not exist", async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.update("unknown", { title: "X" })).rejects.toThrow(
        NotFoundError,
      );
      expect(repo.update).not.toHaveBeenCalled();
    });

    it.each([
      { isbn: "978140289462", reason: "12 digits" },
      { isbn: "9781402894621", reason: "wrong check digit" },
      { isbn: "", reason: "empty string" },
    ])(
      "throws ValidationError for an invalid ISBN ($reason)",
      async ({ isbn }) => {
        repo.findById.mockResolvedValue(dune);

        await expect(service.update(dune.id, { isbn })).rejects.toThrow(
          ValidationError,
        );
        expect(repo.update).not.toHaveBeenCalled();
      },
    );
  });
});
