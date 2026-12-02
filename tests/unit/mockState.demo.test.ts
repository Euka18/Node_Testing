// Wie ein Automock: einmal für die ganze Datei angelegt
const create = jest.fn();

describe("mock state demo", () => {
  it("test 1: calls create", () => {
    create("from test 1");
    console.log("Test 1 sees:", create.mock.calls);
  });

  it("test 2: does NOT call create", () => {
    console.log("Test 2 sees:", create.mock.calls);
  });

  it("clear vs reset", () => {
    create.mockReturnValue(42);

    create.mockClear();
    console.log("after mockClear, returns:", create()); // Rückgabewert bleibt

    create.mockReset();
    console.log("after mockReset, returns:", create()); // Rückgabewert ist weg
  });
});
