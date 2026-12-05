# Block 3: `it.each` & Grenzfälle

Durch `it.each` können wir folgendes Schema prüfen: Viele identische Tests z.b. wie in isValidIsbn, nur der Input ändert sich, aber die Prüfung bleibt gleich. Durch `it.each` können wir daraus machen:

```ts
it.each([
  ["", "empty string"],
  ["978030640615", "12 digits"],
  ["978030640615X", "contains a letter"],
  ["1234567890123", "wrong prefix"],
])("returns false for %p (%s)", (input, reason) => {
  expect(isValidIsbn(input)).toBe(false);
});
```

Jede Zeile ist ein Test mit eigenem namen und Ausgabe, jedoch erwarten wir bei allen: false. `%p` setzt den Wert ein und Formatiert es als String `%s`

**Lesbarer wird es mit Objects und $name**:

```ts
it.each([
  { page: 1, size: 10, expected: { skip: 0, limit: 10 } },
  { page: 3, size: 10, expected: { skip: 20, limit: 10 } },
])(
  "page $page with size $size → skip $expected.skip",
  ({ page, size, expected }) => {
    expect(paginate(page, size)).toEqual(expected);
  },
);
```

**Regelung für it.each(...) input**:

- Arrays: Die Werte werden nach Position an den Callback übergeben. Der erste Wert landet im ersten Parameter, der zweite im zweiten. Die Namen input und reason wählst du selbst, entscheidend ist nur die Reihenfolge.
- Objekte: Der Callback bekommt ein Argument, das ganze Objekt. Mit Destructuring holst du die Werte nach Namen heraus, ({ input, reason }) => …. Die Reihenfolge ist dann egal.

## Im Repo

Die Prüfsumme, der Teil, an dem die Grenzfälle hängen:

<<< @/../src/logic/isbn.ts#checksum

Komplett, Code und Tests:

::: code-group
<<< @/../src/logic/isbn.ts [isbn.ts]
<<< @/../tests/unit/isbn.test.ts [isbn.test.ts]
:::
