import { sum } from "../../src/logic/sum";

describe("sum", () => {
  it("adds two positive numbers", () => {
    const result = sum(2, 3);
    expect(result).toBe(5);
  });

  it("check result to not be 6", () => {
    const result = sum(2, 3);
    expect(result).not.toBe(6);
  });

  it("adds to negative numbers", () => {
    const result = sum(-5, -2);
    expect(result).toBe(-7);
  });

  it("returns 0 when adding a number and its negative", () => {
    expect(sum(-5, 5)).toBe(0);
  });

  //Wir nutzen TSC, somit gehen solche Fehler nicht. Uns wird direkt gesagt, dass "2" nicht als input geht.
  //it("pass string instead of number", () => {
  //  const result = sum("2", 3);
  //  expect(result).toBe("23");
  //});
});
