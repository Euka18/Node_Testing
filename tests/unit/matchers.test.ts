class Book {
  constructor(public title: string) {}
}

describe("toBe vs toEqual vs toStrictEqual", () => {
  it("toBe test on floating point result 0.1 + 0.2", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
  });

  it("toBe for Objects with same shape but seperate initialized", () => {
    const obj1 = { id: 1 };
    const obj2 = { id: 1 };

    expect(obj1).not.toBe(obj2);
  });

  it("toBe for Objects with same shape and pointing to the same Object", () => {
    const obj1 = { id: 1 };
    const obj2 = obj1;

    expect(obj1).toBe(obj2);
  });

  it("toEqual for Objects with same shape", () => {
    expect({ id: 1, name: "Luka" }).toEqual({ id: 1, name: "Luka" });
  });

  it("toEqual for Objects with same shape and different init variables", () => {
    const obj1 = { id: 1, name: "Luka" };
    const obj2 = { id: 1, name: "Luka" };

    expect(obj1).toEqual(obj2);
  });
});

describe("toEqual vs toStrictEqual", () => {
  it("toEqual ignores undefined properties, toStrictEqual does not", () => {
    const withUndefined = { id: 1, x: undefined };
    const withoutX = { id: 1 };

    expect(withUndefined).toEqual(withoutX);
    expect(withUndefined).not.toStrictEqual(withoutX);
  });

  it("toEqual ignores the class, toStrictEqual checks it", () => {
    const instance = new Book("Dune");
    const plain = { title: "Dune" };

    expect(instance).toEqual(plain);
    expect(instance).not.toStrictEqual(plain);
  });
});
