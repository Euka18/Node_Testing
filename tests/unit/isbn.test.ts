import { isValidIsbn } from "../../src/logic/isbn";

describe("isValidIsbn", () => {
  it("returns false for an empty string", () => {
    expect(isValidIsbn("")).toBe(false);
  });

  it("returns true for a valid ISBN-13 without hyphens", () => {
    expect(isValidIsbn("9780306406157")).toBe(true);
  });

  it("returns false when it has fewer than 13 digits", () => {
    expect(isValidIsbn("978030640615")).toBe(false); //12 Ziffern
  });

  it("returns false when it has more than 13 digits", () => {
    expect(isValidIsbn("97803064061570")).toBe(false); //14 Ziffern
  });

  it("returns false when it contains letters", () => {
    expect(isValidIsbn("978030640615X")).toBe(false); //13 Zeichen, aber ein X
  });

  it("ignores hyphens", () => {
    expect(isValidIsbn("978-3-16-148410-0")).toBe(true);
  });

  it("ignores spaces", () => {
    expect(isValidIsbn("978 3 16 148410 0")).toBe(true);
  });

  it("returns false when isbn does not start with 979 or 978", () => {
    expect(isValidIsbn("1234567891011")).toBe(false);
  });

  it("returns false when the check digit is wrong", () => {
    expect(isValidIsbn("9780306406158")).toBe(false); //letzte Ziffer falsch
  });

  it.each([
    ["", "empty string"],
    ["978030640615", "12 digits"],
    ["978030640615X", "contains a letter"],
    ["1234567890123", "wrong prefix"],
  ])("returns false for %p (%s)", (input, reason) => {
    expect(isValidIsbn(input)).toBe(false);
  });
});
