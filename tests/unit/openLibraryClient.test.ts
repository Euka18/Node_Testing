// tests/unit/openLibraryClient.test.ts
import { fetchBookDetails } from "../../src/clients/openLibraryClient";
import { ExternalServiceError } from "../../src/errors/ExternalServiceError";

function mockFetchResponse(status: number, body: unknown) {
  //globalThis ist ein Nodejs global Object bzw. window in der ALLE geladenen Module ausgeführt werden.
  //Also dieser Test hier und auch openLibraryClient.ts laufen im selben Prozess und damit globalThis
  return jest.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("fetchBookDetails", () => {
  it("maps the Open Library response to BookDetails", async () => {
    mockFetchResponse(200, {
      title: "Dune",
      number_of_pages: 412,
      publish_date: "1965",
    });

    const details = await fetchBookDetails("9780306406157");

    expect(details).toEqual({ title: "Dune", pages: 412, publishDate: "1965" });
  });

  it("calls the correct URL", async () => {
    const fetchSpy = mockFetchResponse(200, { title: "Dune" });

    await fetchBookDetails("9780306406157");

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://openlibrary.org/isbn/9780306406157.json",
      expect.anything(),
    );
  });

  it("returns null when Open Library does not know the ISBN", async () => {
    mockFetchResponse(404, { error: "notfound" });

    expect(await fetchBookDetails("9780306406157")).toBeNull();
  });

  it("throws ExternalServiceError when Open Library returns 500", async () => {
    mockFetchResponse(500, { error: "Internal Server Error" });

    await expect(fetchBookDetails("9780306406157")).rejects.toThrow(
      ExternalServiceError,
    );
  });

  it("throws ExternalServiceError when the network is down", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new TypeError("fetch failed"));

    await expect(fetchBookDetails("9780306406157")).rejects.toThrow(
      ExternalServiceError,
    );
  });

  it("throws ExternalServiceError when the response has an unexpected shape", async () => {
    mockFetchResponse(200, { unexpected: "format" });

    await expect(fetchBookDetails("9780306406157")).rejects.toThrow(
      ExternalServiceError,
    );
  });
});
