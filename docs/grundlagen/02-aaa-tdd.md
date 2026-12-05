# Block 2: AAA, Matcher, Fehler testen und TDD

### AAA Muster:

Jeder Test hat 3 Phasen:

```ts
it("returns 0 when adding a number and its negative", () => {
  // Arrange: Ausgangslage herstellen
  const a = -5;
  const b = 5;

  // Act: genau EINE Aktion ausführen
  const result = sum(a, b);

  // Assert: Ergebnis prüfen
  expect(result).toBe(0);
});
```

Bei sum wirkt das übertrieben, ABER:

- **Ein Act pro Test** Wenn man zwei Aktionen prüfen will -> 2 Tests
- **Ein riesiges Arrange is ein Warnsignal** und zwar für den Code, nicht für den test: Der Code hat dann zu viele Abhängigkeiten!

### Matcher: `toBe` vs. `toEqual` vs. `toStrictEqual`

- **toBe**: Identität (Object.is) prüfung, also der selbe Wert bzw. dasselbe Object im Speicher z.B. für Zahlen Strings oder Bools
- **toEqual**: Gleicher Inhalt, rekursive. Ignoriert Props mit dem Wert `undefined` z.b. für Objects und Arrays
- **to StrictEqual**: Wie **toEqual** ABER zusätzlich: `undefined`-Props zählen und die class muss stimmen z.B. wenn es genau sein muss

**Wichtig**:

- `toBe` prüft Identität (intern Object.is). Bei Primitives (Zahl, String, Boolean) ist der Wert die Identität, deshalb vergleicht toBe dort die Werte. Bei Objekten und Arrays prüft es, ob beide Variablen auf dasselbe Objekt im Speicher zeigen.
- `toEqual` prüft Inhalt und Struktur, rekursiv. Zwei getrennt erzeugte Objekte mit gleichen Werten sind gleich. Properties mit dem Wert undefined werden ignoriert, und die Klasse ist egal.
- `toStrictEqual` funktioniert wie toEqual, ist aber strenger: undefined-Properties zählen, und die Klasse muss übereinstimmen.

**Beispiel**:

```ts
expect({ id: 1 }).toBe({ id: 1 }); //❌ zwei verschiedene Objekte
expect({ id: 1 }).toEqual({ id: 1 }); //✅ gleicher Inhalt
expect({ id: 1, x: undefined }).toEqual({ id: 1 }); //✅
expect({ id: 1, x: undefined }).toStrictEqual({ id: 1 }); //❌

const obj1 = { id: 1 };
const obj2 = { id: 1 };
const obj3 = obj1;

expect(obj1).toBe(obj2); // ❌ zwei getrennte Objekte, andere Referenz
expect(obj1).toBe(obj3); // ✅ obj3 zeigt auf dasselbe Objekt
expect(obj1).toEqual(obj2); // ✅ gleicher Inhalt

expect({ id: 1, x: undefined }).toEqual({ id: 1 }); // ✅ undefined wird ignoriert
expect({ id: 1, x: undefined }).toStrictEqual({ id: 1 }); // ❌ undefined zählt

expect(0.1 + 0.2).toBe(0.3); // ❌ Ergebnis ist 0.30000000000000004
expect(0.1 + 0.2).toBeCloseTo(0.3); // ✅ vergleicht mit Toleranz
```

**Weitere Matcher**:

- `toBeNull`
- `toBeUndefined`
- `toContain` (Element in Array/String)
- `toHaveLength`
- `toMatch` (Regex)
- `toBeCloseTo` (Kommazahlen)

### Fehler testen mit toThrow

```ts
//❌ Falsch: parseIsbn wirft, BEVOR expect überhaupt aufgerufen wird. Der Test crasht.
expect(parseIsbn("abc")).toThrow();

//✅ Richtig: in eine Funktion packen, damit expect den Aufruf selbst ausführt und den Fehler fängt
expect(() => parseIsbn("abc")).toThrow();
expect(() => parseIsbn("abc")).toThrow(InvalidIsbnError); // Fehlerklasse prüfen
expect(() => parseIsbn("abc")).toThrow("13 digits"); // Teil der Message prüfen
```

### TDD: Test Driven Development: Red -> Green -> Refactor

1. Red: Schreib einen Test für die nächste kleine Anforderung. Er muss rot sein!
2. Green: Schreib den min. Code, der ihn grün macht auch wenn er naiv ist.
3. Refactor: Räum Code und Test auf. Alle Test bleiben grün.
4. Wdh mit der nächsten Anforderung

**Schema**:

1. Was soll passieren? Als Test formulieren, der rot ist. Und zwar so, dass er nur die eine neue Regel verletzt, siehe deinen Präfix-Test.
2. Umsetzen, dass es passiert: Nur so viel Code, wie der Test verlangt. Dein return false und length > 0 wirkten albern, aber dadurch hat jede Zeile Code einen Test, der sie absichert.
3. Aufräumen: Refactor, solange alles grün bleibt. Die Tests sind dein Sicherheitsnetz, wie beim Rauswerfen der Längenprüfung und von idx === 0.

## Im Repo

<<< @/../tests/unit/matchers.test.ts
