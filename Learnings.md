# Block 1: Setup, Jest, Grundlagen und `npm test`

### Unit Testing:

Ein Unit Test prüft die kleinste sinnvolle Einheit eines Codes isoliert vom Rest. Eine Unit ist meist eine Funktion, eine Class oder Service. Wichtig ist, dass wir das Verhalten
prüfen ohne DB, Netzwerk, Dateisystem oder die echte Uhrzeit beteiligt sind.

**Faustregel**: Wenn ein Test eine DB, HTTP Request oder einen offenen Port braucht, ist es kein Unit Test mehr.

#### Testebenen:

1. Unit: Eine Einheit isoliert prüfen z.B. sum, BookService mit Mocked Repo
2. Integration: Mehrere echte Teile zusammen wie Routes, Middlewares, Memory DB via Supertest
3. E2E: Das ganze System wie ein Nutzer testen z.B. browser klick durch Frontend und Backend

### Jest ist:

- der Test-Runner, welcher alle `.test`-Dateien findet und ausführt
- eine Assertion Library durch: `expect(...).toBe(...)`
- ein Mocking Tool durch `jest.fn` oder `jest.mock`
- ein Coverage Tool

**Problem**: Wenn wir TSC Code haben, brauchen wir einen Transformer, da Jest nur mit JS läuft. Aus diesem Grund nutzen wir:

- `ts-jest`: kompiliert und prüft die Typen und schaut nach Typfehlern
- `babel-jest` oder `@swc/jest` welche die types entfernt, ohne sie zu prüfen, was schneller ist, aber Typefehler bleiben ungesehen

### Installs:

```json
"devDependencies": {
    "@types/jest": "^30.0.0",
    "@types/node": "^26.6.6",
    "jest": "^30.5.2",
    "ts-jest": "^29.4.15",
    "ts-node": "^10.9.2",
    "typescript": "^6.0.3"
  }
```

### jest.config.ts:

Das ist eine normale TSC-Datei, die das Config-Object exportiert. Jest liest sie beim Start (dafür brauchen wir ts-node) und weiß deswegen, welche Tests behandelt werden sollen.
Ohne das Config nutzt Jest Standardwerte, was für reines JS reicht, aber nicht für TSC.

#### Grundgerüst:

```javascript
import type { Config } from "jest";

const config: Config = {
  // hier kommen die Optionen rein
};

export default config;
```

Type `Config` hilft VS Code die richtigen Optionen zu erkennen. Die Optionen die wir in Block 1 nutzen:

- **preset**: eine fertige Grund-Config laden. `ts-jest` stellt ein, dass die TSC-Dateien über ts-jest übersetzt werden -> `preset: "ts-jest"`
- **testEnvironment**: in welcher Umgebung die Tests laufen. `node` fürs backend, `jsdom` simuliert einen Browser fürs Frontend -> `testEnvironment: "node"`
- **roots**: in welchen Ordnern Jest nach Tests suchen soll. `<rootDir>` ist ein Platzhalter für den Ordner, in dem die Config liegt -> `roots: "tests"`
- **testMatch**: welche Dateien in diesen Ordnern als Test gelten, als Glob-Muster somit `**` heißt beliegig tief -> `testMatch: ".test.ts"`
- **verbose**: zeigt jeden einzelnen Testnamen statt nur pro Datei -> `verbose: true`

```ts
const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ".test.ts",
  verbose: true,
};
```

**Further Source: [Jest Config](https://jestjs.io/docs/configuration)**

### Testdatei Aufbau:

```ts
import { sum } from "../../src/logic/sum";

// Gruppe
describe("sum", () => {
  // ein Testfall
  it("adds two positive numbers", () => {
    const result = sum(2, 3); // ausführen
    expect(result).toBe(5); // prüfen: expect + Matcher
  });
});
```

**Wichtig**: Testnamen sollten Aussagekräftig sein, denn in CI Pipelines muss direkt klar sein, welcher Test gefailed ist.

### Kontrollfragen für Block 1:

1. Was macht ts-jest, und was würde ohne ts-jest passieren?
   Ant: ts-jest kompiliert unsere tsc-geschriebenen tests in js, da jest mit js läuft. ABER es prüft die Typen, somit schaut es nach Typen Fehlern bei Compile Time. Das ist der große Vorteil zu: babel-jest und co, die zwar schneller sind, aber types ignorieren und so fehler sich einschleichen können. Damit würde also vor allem eines der größten Vorteile von TSC gegenüber JS verloren gehen: Type Sicherheit

2. Warum braucht die jest.config.ts ts-node?
   Ant: ts-node führt TypeScript direkt aus, ohne vorheriges Kompilieren. Der Kern der Frage ist aber ein Henne-Ei-Problem: ts-jest wird in der Config eingestellt (preset: "ts-jest"). Jest muss die Config also lesen, bevor es ts-jest überhaupt kennt, und kann sie deshalb nicht mit ts-jest übersetzen. Dafür springt ts-node ein. Mit einer jest.config.js bräuchtest du ts-node gar nicht.

3. Woran erkennt die CI später, dass Tests fehlgeschlagen sind?
   Ant: Die CI liest die Ausgabe von Jest nicht. Die Meldung „welcher Test und wieso“ ist für dich als Mensch gedacht. Die CI schaut nur auf den Exit-Code: 0 heißt der Schritt ist grün und die Pipeline läuft weiter, alles andere heißt der Schritt ist rot und die Pipeline bricht ab. Das gilt für jeden Befehl in der CI, ob npm test, tsc oder einen Linter. Genau deshalb war der Exit-Code 1 bei „No tests found“ so wichtig.

4. Warum hast du den Test absichtlich rot gemacht?
   Ant: Ein roter Test beweist, dass der Test überhaupt einen Fehler erkennen kann. Wie bei deinem leeren Test: Der war grün, hätte aber nie rot werden können. Das kann auch mit expect passieren, etwa wenn die Assertion versehentlich immer zutrifft

5. Ist ein Test, der BookService mit einer echten In-Memory-MongoDB testet, ein Unit-Test? Warum oder warum nicht?
   Ant: Der Test ist kein Unit-Test, weil mehrere echte Teile zusammenspielen, nämlich Service, Repository und Datenbank. Damit ist er ein Integration-Test. Dass die DB nur im Speicher läuft, ändert daran nichts: Es ist trotzdem eine echte MongoDB mit echtem I/O.

---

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

---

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

---

# Block 4: Test Doubles & `jest.fn`

**Das Problem**: `sum` und `isValidIsbn` haben keine Abhängigkeiten, somit leicht isoliert testbar, wie wir es tun. Doch echter Code hat Abhängigkeiten z.B.

```ts
class BookService {
  async getById(id: string) {
    const book = await this.repo.findById(id);  // ← spricht mit MongoDB
    if (!book) throw new NotFoundError(...);
    return book;
  }
}
```

Testen wir Service wie `BookService`, testen wir auch MongoDB mit. Das ist somit kein Unit Testing mehr. **Lösung**: Man ersetzt das Repo im Test durch einen Stellvertreter, also einen
**Test Double**.

### Arten von Test Doubles:

1. **Stub**: Liefert vorbereitete Antworten und prüft nichts z.B. `findBy` gibt immer dieses Buch zurück
2. **Spy**: Zeichnet auf, wie es aufgerufen wurde z.b. wurde `delete` mit `42` aufgerufen?
3. **Mock**: Stub und Spy in einem, denn es vorbereitet Antworten und Prüfung des Aufrufs z.B. `jest.fn()`
4. **Fake**: Eine echte, ABER vereinfachte Implementierung z.b. Repo, das Bücher in einer Map speichert statt in MongoDB

### Arten zu prüfen:

- **Ergebnis**: Was gibt der Service oder was wirft er? z.B. `expect(book).toEqual(...)`
- **Interaktion**: Hat der Service das Repo richtig genutzt? z.B. `expect(repo.delete).toHaveBeenCalledWith(42)`

Prüfe damit das Ergebnis, wo es geht. Prüfe Interaktionen nur, wenn der Aufruf selbst das Verhalten ist. Bei delete gibt es kein Ergebnis, damit prüfen wir das Verhalten.

### `jest.fn()`:

```ts
const findById = jest.fn();

// Als Stub: Antworten vorbereiten
findById.mockReturnValue(book); // synchron
findById.mockResolvedValue(book); // async, gibt Promise.resolve(book) zurück
findById.mockResolvedValue(null); // async, "nicht gefunden"
findById.mockRejectedValue(new Error("DB")); // async Fehler
findById.mockResolvedValueOnce(book); // nur beim nächsten Aufruf

// Als Spy: Aufrufe prüfen
expect(findById).toHaveBeenCalledWith("42");
expect(findById).toHaveBeenCalledTimes(1);
expect(save).not.toHaveBeenCalled();
```

### DI: wie das Double hineinkommt:

Damit man das Repo austauschen kann, darf der Service nicht selbst erzeugt werden, sondern bekommt es übergeben:

```ts
interface BookRepository {
  findById(id: string): Promise<Book | null>;
  // ...
}

class BookService {
  constructor(private repo: BookRepository) {}
}

// Produktion:
new BookService(new MongoBookRepository());
// Test:
new BookService({ findById: jest.fn() /* ... */ });
```

Der Service kennt nur das Interface, nicht MongoDB.

### Async Fehler testen: `rejects`:

Async wirft Fehler nicht sofort, sondern das Promise wird rejected:

```ts
await expect(service.getById("unknown")).rejects.toThrow(NotFoundError);
```

Ohne await ist der test fertig, bevor resolved wurde bzw. rejected!

### `beforeEach`: firsche Mocks für jeden Test

```ts
let repo: jest.Mocked<BookRepository>;
let service: BookService;

beforeEach(() => {
  repo = { findById: jest.fn(), findAll: jest.fn() /* ... */ };
  service = new BookService(repo);
});
```

**Wichtig**: Jeder Test bekommt neue Mocks! So kann ein `mockResolvedValue` aus Test 1 nicht in Test 2 durchsickern und die Tests bleiben isoliert. `jest.Mock<...>` sagt TSC, dass
die Methoden Mocks sind.

### Unit-Tests mit Dependency Injection:

Der Service bekommt seine Abhängigkeit (das Repository) über den Konstruktor siehe BookService und sein Unit Test. Im Test übergeben wir stattdessen ein Objekt aus jest.fn()-Mocks, das in beforeEach für jeden Test neu erzeugt wird. Damit legen wir fest, was das Repository zurückgibt, wenn der Service aufgerufen und geprüft wird, ob seine Logik richtig reagiert: über das Ergebnis (Rückgabewert oder Fehler) oder über die Interaktion (hat der Service das Repository richtig aufgerufen?).

---

# Block 5: `jest.mock` & `jest.spyOn`:

Beim BookService war es einfach: Das Repository kam über den Konstruktor, und man konnte einen Mock übergeben. In vielen Projekten, auch in FYP, importiert der Service seine Abhängigkeiten direkt:

```ts
import { loanRepository } from "../repositories/loanRepository";

export async function borrowBook(userId: string, bookId: string) {
  const active = await loanRepository.countActiveLoans(userId); // ← fest verdrahtet
}
```

**Lösung**: Jest tauscht den Import selbst aus.

### `jest.mock`: ein ganzes Modul ersetzen

```ts
jest.mock("../../src/repositories/loanRepository");
```

Diese eine Zeile bewirkt: Jede Datei, die in diesem Test loanRepository importiert, auch der Service, bekommt nicht die echte Datei, sondern eine automatisch erzeugte Kopie. Darin ist jede exportierte Funktion ein `jest.fn()`, das undefined zurückgibt. Das nennt man `Automock`.

### Hoisting:

`jest.mock` steht im Code oft unter den Imports, wird aber trotzdem vor ihnen ausgeführt. `ts-jest` schiebt diese Aufrufe automatisch nach oben, sonst wäre der echte Import schon geladen, bevor der Mock greift.

### Typen:

TypeScript weiß nicht, dass der Import jetzt ein Mock ist. Dafür gibt es zwei Schreibweisen:

```ts
// modern
const repo = jest.mocked(loanRepository);
repo.countActiveLoans.mockResolvedValue(2);

// FYP-Stil, macht dasselbe
const repo = loanRepository as jest.Mocked<typeof loanRepository>;
```

#### Factory-Variante:

Wenn man nur einen Teil eines Moduls mocken möchte, übergibst man eine Funktion. Genau so macht es FYP mit Mongoose:

```ts
jest.mock("mongoose", () => {
  const actual = jest.requireActual("mongoose"); // das echte Modul holen
  return { ...actual, startSession: jest.fn() }; // alles echt, außer startSession
});
```

### `jest.spyOn`: ein einzelne Methode beobachten

```ts
const errorSpy = jest.spyOn(logger, "error");
```

spyOn ersetzt eine Methode an einem bestehenden Objekt. Der Unterschied zu jest.mock:

- Standardmäßig ruft der Spy die echte Methode weiterhin auf und zeichnet nur mit. Du beobachtest also, ohne etwas zu verändern.
- Mit .mockImplementation(() => {}) kannst du die echte Methode stummschalten, z. B. damit der Logger im Test nichts in die Konsole schreibt.
- Mit .mockRestore() stellst du das Original wieder her.

### Wann was:

- `jest.mock`, wenn das ganze Modul nicht echt laufen darf, etwa Datenbank, E-Mail-Versand oder HTTP
- `jest.spyOn`, wenn du nur prüfen willst, ob etwas aufgerufen wurde, und der Rest echt bleiben kann, z. B. beim Logger

### clear vs. reset vs. restore

Beim BookService hast du in beforeEach jedes Mal neue Mocks gebaut. Bei jest.mock existiert der Mock aber einmal für die ganze Testdatei. Ohne Aufräumen sammeln sich die Aufrufe über alle Tests hinweg an.

- `jest.clearAllMocks()`: löscht die aufgezeichneten Aufrufe. Konfigurierte Rückgabewerte bleiben.
- `jest.resetAllMocks()`: wie clear, und entfernt zusätzlich die Rückgabewerte. Mocks geben wieder undefined zurück.
- `jest.restoreAllMocks()`: stellt bei Spies die echte Methode wieder her

Deshalb steht in FYP `beforeEach(() => jest.clearAllMocks())`. Alternativ geht das per Config: `clearMocks: true` bzw. `restoreMocks: true` in der jest.config.ts

### Dependency Injection vs. jest.mock im Vergleich

- Wie kommt der Mock rein? Man übergibt ihn (DI) oder Jest tauscht den Import
- Codeänderung nötig? ja, Konstruktor (DI) oder nein für jest.mock
- Durchschaubarkeit: explizit (DI) und für jest.mock: etwas Magie, hängt am Dateipfad
- Aufräumen: neue Objekte pro Test (DI) und für jest.mock: clearAllMocks nötig

Beides ist legitim. DI ist sauberer, jest.mock funktioniert auch mit Code, der nicht für Tests gebaut wurde.

### jest.mock & jest.mocked

Was es ist?

`jest.mock(pfad)` registriert für die aktuelle Testdatei einen Ersatz für das Modul unter diesem Pfad. Jede Datei, die das Modul importiert, ob Test oder Service, bekommt ab dann nicht die echte Datei, sondern einen `Automock`: Alle exportierten Funktionen und Methoden sind jest.fn() und geben standardmäßig undefined zurück. Der Service merkt davon nichts, er ruft loanRepository.create() auf wie immer, landet aber beim Mock.

Weil jest.mock automatisch vor die Imports gezogen wird (Hoisting), greift es, auch wenn es im Code darunter steht.

`jest.mocked(x)` ist nur für TypeScript. Zur Laufzeit gibt es exakt dasselbe Objekt zurück, es passiert nichts. TypeScript weiß danach aber, dass die Methoden Mocks sind, und erlaubt mockResolvedValue, toHaveBeenCalledWith und Co. Ohne jest.mocked würde TypeScript meckern: Property 'mockResolvedValue' does not exist.

Beispiel:

```ts
jest.mock("../../src/repositories/loanRepository"); // Modul austauschen
const repo = jest.mocked(loanRepository); // Typen für TypeScript

beforeEach(() => jest.clearAllMocks()); // Aufrufe zwischen Tests löschen

it("…", async () => {
  repo.countActiveLoans.mockResolvedValue(2); // Verhalten festlegen
  await borrowBook("user-1", "book-1"); // Service aufrufen
  expect(repo.create).toHaveBeenCalled(); // Interaktion prüfen
});
```

### Mock States:

In `.mock` steckt:

- `mock.calls`: Alle Aufrufe mit ihren Argumenten z.B. `[["a"], ["b"]]`
- `mock.results`: Was jeder Aufruf zurückgegeben hat z.B. `[{type: "return", value: 42}]`
- `mock.lastCall`: Die Argumente des letzten Aufrufs

**Wichtig**: `toHaveBeenCalledWith` und `toHaveBeenCalledTimes` schauen intern genau in mock.calls.

**Merksatz**: Jeder Mock führt ein Protokoll (`mock.calls, mock.results`), und darauf schauen alle Aufruf-Matcher wie `toHaveBeenCalled`, `toHaveBeenCalledWith` und `toHaveBeenCalledTimes`. `clearAllMocks` bzw. `clearMocks: true` leert dieses Protokoll vor jedem Test, damit kein Test Aufrufe „sieht“, die aus einem vorherigen Test stammen. Das eingestellte Verhalten (mockResolvedValue usw.) bleibt dabei erhalten. Das setzt erst `resetAllMocks` zurück.

Die Demo Datei: `mockState.demo.test.ts` zeigt uns das verhalten:

```
  console.log
    Test 1 sees: [ [ 'from test 1' ] ]

      at Object.<anonymous> (tests/unit/mockState.demo.test.ts:7:13)

  console.log
    Test 2 sees: [ [ 'from test 1' ] ]

      at Object.<anonymous> (tests/unit/mockState.demo.test.ts:11:13)

  console.log
    after mockClear, returns: 42

      at Object.<anonymous> (tests/unit/mockState.demo.test.ts:18:13)

  console.log
    after mockReset, returns: undefined

      at Object.<anonymous> (tests/unit/mockState.demo.test.ts:21:13)
```

---

# Block 6: Async & Zeit testen

### Das Porblem mit der Zeit:

Code, der die aktuelle Zeit benutzt, ist schwer zu testen:

```ts
export function isOverdue(dueDate: Date): boolean {
  return Date.now() > dueDate.getTime(); // ← "jetzt" ändert sich ständig
}
```

**Problem**:

- **Nicht wdh**: Ein Test mit einem festen Fälligkeitsdatum ist heute grün und in drei Wochen rot, ohne dass sich am Code etwas geändert hat. Das verletzt die Regel von Tag 1: Ein guter Test liefert immer dasselbe Ergebnis.
- **Nicht abwartbar**: Code mit setTimeout für „in 13 Tagen erinnern“ kannst du im Test nicht 13 Tage laufen lassen.

**Die Lösung**: Jest kontrolliert die Uhr

```ts
beforeEach(() => {
  jest.useFakeTimers(); // Jest ersetzt Date, setTimeout, setInterval durch kontrollierbare Versionen
});

afterEach(() => {
  jest.useRealTimers(); // wieder echte Zeit, sonst „vergiftet“ die Fake-Zeit andere Tests
});

it("...", () => {
  jest.setSystemTime(new Date("2026-11-15T10:00:00Z")); // "jetzt" ist ab sofort dieser Zeitpunkt
  jest.advanceTimersByTime(60_000); // die Uhr springt 60 Sekunden vor
});
```

`useFakeTimers` ersetzt `Date, Date.now(), setTimeout und setInterval`. Die Zeit läuft nicht mehr von selbst! `setSystemTime` stellt die Uhr auf einen festen Zeitpunkt.
`advanceTimersByTime(ms)` spult die Zeit vor. Alle `setTimeout`, die in diesem Zeitraum fällig werden, feuern sofort.

**Wichtig**: `Z` sagt aus in der zeitzone, dass es UTC ist!

### Async Code Testing:

Async-Funktionen geben ein Promise zurück. Das Ergebnis oder der Fehler kommt später. Der Test muss warten, bevor er prüft, sonst ist er fertig, bevor etwas passiert ist. Deshalb ist der Test selbst async, und jeder Aufruf bekommt ein await.

```ts
// Wert erwartet: erst warten, dann prüfen
it("returns the book", async () => {
  repo.findById.mockResolvedValue(dune);

  const book = await service.getById("1");
  expect(book).toEqual(dune);
});

// Fehler erwartet: Promise ungewartet an expect, auf die Prüfung warten
it("throws NotFoundError", async () => {
  repo.findById.mockResolvedValue(null);

  await expect(service.getById("1")).rejects.toThrow(NotFoundError);
});

// Alternative für Werte, selten genutzt
await expect(service.getById("1")).resolves.toEqual(dune);
```

### Wann ich was nehme

- **Wert prüfen**: `const x = await …`, dann `expect(x)`
- **Fehler prüfen**: `await expect(…).rejects.toThrow(…)`
- **Fehlerfall erzwingen**, z. B. Datenbank oder Mailer fällt aus: `mockRejectedValue(new Error(…))`

---

# Block 7: Coverage

Coverage misst, welcher Teil deines Codes beim Testlauf ausgeführt wurde. Jest hat das eingebaut, du brauchst nur --coverage. Danach bekommst du eine Tabelle mit vier Werten pro Datei:

- **Statements**: Misst die ausgeführte Anweisungen z.B. jede Zeile wie const x = … oder return …
- **Branches**: Mist diegenommene Verzweigungen z.B. bei einem if beide Wege, also wahr und falsch, dazu ? :, &&, ??
- **Functions**: Misst die aufgerufene Funktionen z.B. wurde delete überhaupt einmal aufgerufen?
- **Lines**: MIsst die ausgeführte Zeilen z.B. ähnlich wie Statements

Branches sind die wichtigste Metrik. Eine Zeile kann ausgeführt sein, ohne dass beide Wege getestet wurden:

```ts
if (!book) throw new NotFoundError(...);
```

Testest du nur den Fall „Buch gefunden“, ist die Zeile ausgeführt, also 100 % Lines. Aber der Weg „nicht gefunden“ wurde nie genommen, also nur 50 % Branches.

### Coverage ausführen und lesen:

```bash
npx jest --coverage
```

Wir erhalten zwei Ausgaben:

1. **Eine Tabelle im Terminal**, inklusive der Spalte Uncovered Line #s, also welche Zeilen nicht ausgeführt wurden.
2. **Einen HTML-Report** unter `coverage/lcov-report/index.html`. Im Browser siehst du jede Datei farbig: rot heißt nie ausgeführt, gelb heißt Zweig nur teilweise genommen. Kleine Marker **I** und **E** zeigen „if-Zweig nie genommen“ bzw. „else-Zweig nie genommen“.

### Die Konfiguration

```ts
collectCoverageFrom: ["src/**/*.ts"],
```

Das ist die wichtigste Option. Ohne sie misst Jest nur Dateien, die von Tests importiert werden. Eine Datei, für die es gar keinen Test gibt, taucht dann nicht auf. Sie ist unsichtbar, und die Coverage sieht besser aus, als sie ist.

```ts
coverageThreshold: {
  "./src/services/bookService.ts": {
    branches: 100,
    functions: 100,
    lines: 100,
    statements: 100,
  },
},
```

Liegt die Coverage unter der Schwelle, beendet sich Jest mit Exit-Code 1, auch wenn alle Tests grün sind. Das kennst du von Tag 1: In der CI heißt das, die Pipeline ist rot. So wird Coverage zur Regel statt zur Empfehlung.

Statt einer einzelnen Datei kann man auch global angeben, also eine Schwelle für das ganze Projekt.

### Was Coverage nicht sagt

Das ist die wichtigste Lektion des Blocks:

**Coverage misst, was ausgeführt wurde, nicht was geprüft wurde**. Ein Test ohne `expect`, der `service.create(...)` aufruft, bringt die Coverage hoch, prüft aber nichts. Erinnere dich an Tag 1: Ein leerer Test ist grün.

Und dein Bindestrich-Test von Donnerstag hat die Zeile mit findByIsbn ausgeführt. Die Coverage war also da, aber der Bug ist trotzdem durchgerutscht, weil der Stub die Argumente ignoriert hat.

Coverage ist deshalb gut, um zu sehen, was nicht getestet ist. Sie kann aber nicht zeigen, ob etwas gut getestet ist.

### Was man bewusst nicht misst

- Reine Typdateien wie `book.ts` mit Interfaces. Die erzeugen keinen Laufzeitcode.
- Startcode wie `server.ts` mit `listen()`, der nur die App hochfährt
- Code, der woanders getestet wird: Die echten Repositories testen wir in Woche 2 mit Integration-Tests, nicht mit Unit-Tests. Deshalb ist es normal, dass sie bei den Unit-Tests 0 % haben.

Ausschließen kannst du Dateien mit `!` in `collectCoverageFrom`:

```ts
collectCoverageFrom: ["src/**/*.ts", "!src/types/**", "!src/server.ts"],
```

---

# Block 8: HTTP Tests mit `supertest`

Bisher haben wir immer **eine** Einheit/Base getestet und alles darum gemocked. Nun aber testen wir die **ganze Kette** die ein Request durchläuft:

```
HTTP-Request → Routing → JSON-Parsing → Validierung → Service → Repository
                                                         ↓ Fehler?
HTTP-Response ← ─────────────────────────────── Error-Middleware
```

Ein Unit Test z.B. für BookService findet keine falschen Statuscodes, verdrahtete Routes oder keine Middlewares in der falschen Reihenfolge. Das findet nur ein Test, der wirklich einen HTTP Request schickt.

### Warum `app` und `server` getrennt sind?

```ts
// app.ts: baut die Express-App, startet aber nichts
export function createApp(deps) {
  const app = express();
  /* ... */ return app;
}

// server.ts: startet die App wirklich
createApp(deps).listen(3000);
```

Würde der Test server.ts importieren, würde er einen echten Port öffnen. Zwei Testdateien gleichzeitig hätten dann einen Port-Konflikt, und der Server liefe nach den Tests weiter. Deshalb importiert der Test nur die App, und supertest startet sie intern auf einem zufälligen freien Port, nur für die Dauer des Requests. FYP ist genauso aufgebaut, mit app.ts und server.ts.

### supertest

```ts
import request from "supertest";

const res = await request(app)
  .post("/api/books")
  .send({ title: "Dune", author: "Frank Herbert", isbn: "9780306406157" });

expect(res.status).toBe(201);
expect(res.body).toEqual({ id: "1", title: "Dune" /* ... */ });
expect(res.headers["content-type"]).toMatch(/json/);
```

- `request(app)` baut einen Request gegen die App, `.get()`, `.post()`, `.delete()` usw. wählen die Methode.
- `.send(...)` schickt einen JSON-Body, `.set("Header", "Wert")` setzt einen Header.
- Das Ergebnis hat `status`, `body` (schon geparstes JSON) und `headers`.

### Was man hier prüft: den Vertrag

Ein HTTP-Test schaut von außen auf die App, wie ein Client: Was schicke ich rein, was kommt raus? Du prüfst also fast nur Ergebnisse: Statuscode, Body und Header. Interaktionen wie „wurde das Repository aufgerufen?“ interessieren hier kaum, denn das ist ein Detail im Inneren.

Was die API zurückgeben soll, ist ihr Vertrag. Steht er nicht fest, kannst du ihn nicht testen. Deshalb gibt es unten eine Tabelle.

### Die App-Factory: Dependency Injection auf App-Ebene

createApp({ bookService }) bekommt ihre Abhängigkeiten übergeben, genau wie der BookService sein Repository. Der Test entscheidet also, womit die App läuft: im Normalfall mit dem Fake, und wenn du einen Datenbankfehler simulieren willst, mit einem Repository, das wirft.

### Dependencies:

```bash
npm install express zod cookie-parser
npm install -D supertest @types/express @types/supertest @types/cookie-parser
```

Hier haben wir neu integriert: server, app, inMemoryBookRepository, bookSchema, validateBody, errorHandler, bookRoutes.

### supertest & die Trennung von `app` und `server`

**supertest** schickt echte HTTP-Requests an eine **Express-App**, ohne dass ein Server dauerhaft laufen muss. Bei jedem `request(app).get(...)` passiert intern:

1. **supertest** ruft `app.listen(0)` auf. Die 0 heißt: Das Betriebssystem vergibt irgendeinen freien Port.
2. Der Request wird an diesen Port geschickt.
3. Nach der Antwort wird der Server wieder geschlossen.

Damit das funktioniert, muss die App ohne `listen()` importierbar sein. Deshalb trennt man:

- `app.ts` baut die Express-App: Middleware, Routen, Error-Handler. Sie startet nichts.
- `server.ts` startet die App mit `listen()` und verdrahtet weitere Dinge wie Socket.io oder MQTT.

```ts
import request from "supertest";
import { createApp } from "../../src/app";

const app = createApp({
  bookService: new BookService(new InMemoryBookRepository()),
});

it("returns 201 with the created book", async () => {
  const res = await request(app).post("/api/books").send(dune);

  expect(res.status).toBe(201);
  expect(res.body).toEqual({ id: expect.any(String), ...dune });
});
```

Wann ich es nehme:

- wenn ich den ganzen Request-Response-Zyklus testen will: Routing, JSON-Parsing, Validierung, Service, Error-Middleware
- wenn ich den API-Vertrag prüfen will: Status, Body, Header, Cookies
- Unit-Tests ersetzt es nicht: Logik mit vielen Fällen teste ich weiter direkt im Service, das ist schneller und genauer.

Fallen:

- server.ts im Test importieren öffnet einen echten Port. Das führt zu Port-Konflikten bei parallelen Tests, und Jest beendet nicht, weil der Server weiterläuft.
- Seiteneffekte beim Import: Verbindet sich ein Modul schon beim Import mit der DB oder startet einen Socket, passiert das auch im Test. Lösung: in Funktionen kapseln wie createApp, oder per jest.mock mit Factory ersetzen wie in FYP.
- Den Test an den Code anpassen statt an den Vertrag: z. B. 200 erwarten, weil der Code 200 liefert, obwohl der Vertrag 201 sagt
- Fehler sind Responses: Im HTTP-Test gibt es kein rejects.toThrow. Die Error-Middleware macht aus Exceptions Statuscodes, also prüfe ich den Status.

---

# Block 9: Middleware testen, am Beispiel Auth

### Was eine Middleware tut

Eine Middleware ist eine Funktion (req, res, next), die vor der eigentlichen Route läuft. Sie hat genau drei Möglichkeiten:

Durchlassen durch next(): weiter zur nächsten Middleware oder Route
Blockieren durch res.status(401).json(...): Antwort senden, die Route läuft nie
Fehler weiterreichen durch next(err): Ab zur Error-Middleware

Ein Middleware-Test prüft also immer: Welcher der drei Wege wurde genommen, und was wurde dabei gesetzt, z. B. der eingeloggte User?

### Zwei Arten, Middleware zu testen

1. Als Unit-Test: Du rufst die Funktion direkt auf und gibst ihr gefälschte req, res und next:

```ts
const req = { cookies: { accessToken: token } } as unknown as Request;
const res = createMockRes(); // status() und json() sind jest.fn()
const next = jest.fn();

requireAuth(req, res, next);

expect(next).toHaveBeenCalled(); // durchgelassen?
expect(res.status).not.toHaveBeenCalled(); // nicht blockiert?
```

Das ist schnell und präzise, du kannst jeden Sonderfall eines Tokens durchspielen. Aber req und res sind Attrappen. Ob die Middleware wirklich an der Route hängt und ob die Cookies überhaupt geparst werden, prüft dieser Test nicht.

2. Als Integration-Test mit supertest: Ein echter Request mit echtem Cookie:

```ts
await request(app).get("/api/me").set("Cookie", "accessToken=eyJhbGci...");
```

Das prüft die ganze Kette, ist aber langsamer und weniger fokussiert.

Faustregel: Die vielen Token-Fälle testest du als Unit, die Verdrahtung (Hängt die Middleware an der Route? Läuft cookie-parser davor?) als Integration. Ein Experiment unten zeigt dir, warum du beide brauchst.

### JWT in 60s

Ein JWT besteht aus drei Teilen: header.payload.signature.

- Der Payload, z. B. { userId: "u1", role: "admin", exp: … }, ist nur Base64-codiert. Jeder kann ihn lesen, und jeder kann sich einen eigenen basteln.
- Die Signatur beweist, dass der Token mit deinem Secret erstellt und nicht verändert wurde.

Daraus folgt der wichtigste Unterschied in jsonwebtoken:

- jwt.decode(token) liest nur den Payload. Keine Prüfung der Signatur, kein Ablaufdatum.
- jwt.verify(token, secret) prüft Signatur und Ablaufdatum, wirft bei Problemen einen Fehler, und gibt erst dann den Payload zurück

### 401 vs. 403

- 401 Unauthorized heißt eigentlich „nicht authentifiziert“: „Ich weiß nicht, wer du bist.“ Kein Token, abgelaufen oder gefälscht.
- 403 Forbidden heißt „nicht berechtigt“: „Ich weiß, wer du bist, aber das darfst du nicht.“ Zum Beispiel ein normaler User auf einer Admin-Route.

---

# Block 10:

### Warum der Fake nicht reicht

Bisher lief alles gegen das In-Memory-Repository. Das war schnell und einfach, aber ein Fake ist nur so gut wie seine Ähnlichkeit zum echten System. MongoDB verhält sich in vielen Details anders als eine Map:

- **IDs**: Mongo erwartet ObjectIds wie 674a3f1e9b…. Was passiert bei GET /api/books/123? Die Map sagt einfach „nicht gefunden“. Mongo reagiert ganz anders. Das findest du heute heraus.
- **Updates**: Mongoose gibt bei manchen Methoden standardmäßig das Dokument vor der Änderung zurück, nicht danach.
- **Abfragen, Indizes, Sortierung**: Alles, was in deinen Queries steckt, prüft der Fake gar nicht.

Deshalb laufen die Integration-Tests ab heute gegen eine echte MongoDB.

### mongodb-memory-server

`mongodb-memory-server` lädt eine echte MongoDB herunter und startet sie für die Tests, als Wegwerf-Datenbank. Es ist kein Nachbau, sondern dieselbe Datenbank wie in Produktion. Die Vorteile gegenüber deiner lokalen Docker-Mongo:

- **Kein Setup**: `npm test` reicht, **auch in der CI**.
- **Jede Testdatei bekommt ihre eigene DB**. Jest führt Dateien parallel aus, und so kommen sie sich nicht in die Quere.
- **Nichts bleibt übrig**: Nach den Tests wird alles gelöscht, deine Entwicklungsdaten bleiben unberührt.

Es gibt zwei Varianten:

- **MongoMemoryServer**: eine einzelne Instanz, die reicht für heute.
- **MongoMemoryReplSet**: ein Replica Set. Das braucht man für Transaktionen, deshalb nutzt FYP diese Variante.

### Der Lifecycle

```ts
beforeAll(async () => {
  /* DB starten + verbinden */
}, 60_000);
afterEach(async () => {
  /* alle Collections leeren */
});
afterAll(async () => {
  /* Verbindung trennen + DB stoppen */
});
```

- **Starten in beforeAll**, also einmal pro Datei: Das Starten dauert ein bis zwei Sekunden, beim allerersten Mal mit Download deutlich länger. Deshalb der Timeout von 60 Sekunden als zweites Argument.
- **Leeren in afterEach**: Das ist schnell und sorgt dafür, dass jeder Test mit einer leeren DB startet. Ohne das sieht Test 2 die Daten von Test 1, und du hast genau die - Reihenfolge-Abhängigkeit vom Sonntag, nur diesmal in der Datenbank statt im Mock.
- **Stoppen in afterAll**: Sonst laufen Verbindung und DB weiter, und Jest beendet nicht. Du siehst dann die Meldung „Jest did not exit one second after the test run has completed“.

### Ein bekanntes Problem, das du vielleicht triffst

In FYP steht in `helpers/db.ts` ein Kommentar: Ab einer bestimmten Version des MongoDB-Treibers schlägt die Verbindung in Jest fehl, mit der Meldung „Missing required sub-document 'driver' in the client metadata document“. Falls dir das passiert, nimm genau den Fix aus FYP: runtimeAdapters: { os } beim Verbinden. Dann siehst du auch gleich, warum der Code in FYP so aussieht.

### Wie mongodb-memory-server funktioniert:

#### Es ist eine echte MongoDB, kein Nachbau

Beim ersten Start lädt das Paket die offizielle `mongod-Programmdatei` von MongoDB herunter, passend zu deinem Betriebssystem, und legt sie in einen Cache-Ordner. Das ist dasselbe Programm, das auch auf einem Server oder in deinem Docker-Container läuft.

#### Was bei MongoMemoryServer.create() passiert

```
create()
  ├─ freien Port suchen               (z. B. 52344)
  ├─ temporären Ordner anlegen        (für die Daten)
  ├─ mongod als Kindprozess starten   (mongod --port 52344 --dbpath <tmp> …)
  └─ warten, bis mongod bereit ist
getUri()  → "mongodb://127.0.0.1:52344/"
stop()    → Prozess beenden, temporären Ordner löschen
```

Es läuft also für die Dauer deiner Testdatei ein echter MongoDB-Prozess auf deinem Rechner, nur auf einem zufälligen Port und mit einem Wegwerf-Ordner.

Der Name „Memory“ ist übrigens teilweise historisch. Früher lagen die Daten tatsächlich nur im Arbeitsspeicher. Neuere MongoDB-Versionen haben diesen Speichermodus entfernt, deshalb landen die Daten je nach Version in einem temporären Ordner. Für dich ändert das nichts: Nach `stop()` ist alles weg.

#### Wie die Collections entstehen

Hier liegt der Teil, den du angesprochen hast. MongoDB selbst hat kein Schema. Das Schema existiert nur in deiner App, in Mongoose. Der Ablauf:

1. `model("Book", bookSchema)` registriert das Model nur in Mongoose. In der Datenbank passiert noch nichts.
2. Beim ersten Schreiben, z. B. `BookModel.create(...)` im Test, schickt Mongoose einen echten Insert-Befehl an den mongod-Prozess.
3. MongoDB legt die Datenbank und die Collection beim ersten Schreiben automatisch an. Der Name ist der Model-Name, kleingeschrieben und in Mehrzahl: aus `Book` wird `books`.
4. Hast du Indizes im Schema definiert, z. B. `unique: true`, legt Mongoose die beim Verbinden ebenfalls an. Dabei entsteht die Collection schon vor dem ersten Insert.

Deine Tests arbeiten also mit **echten Collections in einer echten Datenbank**. Deshalb gelten alle echten Regeln: ObjectId-Formate, Unique-Indizes, Query-Verhalten.

`clearTestDb()` löscht nur die Dokumente, die Collections bleiben bestehen. Das ist schneller und reicht für die Isolation. FYP ruft im `afterAll` zusätzlich `dropDatabase()` auf und löscht damit die ganze Datenbank.

#### Die zwei Varianten

##### `MongoMemoryServer`: eine einzelne Instanz:

Ein `mongod-Prozess`, der für normales CRUD reicht: anlegen, lesen, ändern, löschen und Abfragen.

##### `MongoMemoryReplSet`: ein Replica Set:

Ein **Replica Set** ist in Produktion eine Gruppe von MongoDB-Servern, die dieselben Daten halten. Einer ist der Primary und nimmt die Schreibzugriffe an, die anderen sind Kopien. Das dient der Ausfallsicherheit.

Für Tests ist das wichtig, weil Transaktionen nur in einem Replica Set funktionieren. MongoDB braucht dafür ein internes Änderungsprotokoll (das „Oplog“), und das gibt es nur im Replica Set. Gleiches gilt für Change Streams, also das Live-Beobachten von Änderungen.

Was `MongoMemoryReplSet.create({ replSet: { count: 1 } })` macht:

```
  ├─ count × mongod starten, jeweils mit --replSet
  ├─ das Replica Set initialisieren (wie rs.initiate() in der Mongo-Shell)
  └─ warten, bis ein Primary gewählt ist
```

Mit `count: 1` ist es ein Replica Set aus einem Server. In Produktion wäre das sinnlos, für Tests reicht es völlig, denn Transaktionen funktionieren damit. Genau so macht es FYP. Der Start dauert etwas länger, wegen der Initialisierung und der Wahl des Primary.

#### Wann welche?

- normales CRUD und Abfragen: MongoMemoryServer
- startSession(), withTransaction(): MongoMemoryReplSet
- Change Streams (watch()): MongoMemoryReplSet

Nimmst du MongoMemoryServer, obwohl der Code Transaktionen nutzt, bekommst du einen Fehler wie „Transaction numbers are only allowed on a replica set member or mongos“. Das ist ein klassischer Stolperstein.

### Zum Workaround:

Momentan haben MongoDB und Jest das Problem, dass Jest CommonJS für eine Sandbox nutzt und deswegen das os Modul aus Node nicht richtig laden kann. Aus diesem Grund ist in `db.ts` momentan der Workaround, dass wir das Modul: `os` als `runtimeAdapters` übergeben.

Wenn das Problem irgendwann behoben ist, entfernst man in `tests/helpers/db.ts` nur zwei Dinge: die Zeile import os from "os"; und die Option { runtimeAdapters: { os } } beim connect. Die Tests selbst bleiben unverändert.

Woher man es weiß, dass es so weit ist: Wenn du Mongoose oder Jest aktualisierst, schau in die Release Notes. Oder pragmatisch: Option kurz rausnehmen und die Tests laufen lassen. Sind sie grün, ist der Workaround nicht mehr nötig. Schreib dir dafür ein // TODO mit dieser Anleitung in den Kommentar, wie in FYP.

### API Vertrag für den Block:

1. PATCH /api/books/:id:

- existiert: 200 & das geänderte Buch
  - existiert nicht: 404 & { error: "NotFoundError", … }
  - ungültige ISBN: 400 & { error: "ValidationError", … }

2. alle mit :id:
   - ID hat kein gültiges Format, z. B. 123: 404 & { error: "NotFoundError", … }

### Integration Tests mit Postgres und MySQL

Unit-Tests ändern sich gar nicht. Ob hinter dem Repository MongoDB, Postgres oder MySQL steckt, ist dem Service egal. Du mockst das Repository-Interface genau wie in Woche 1. Nur die Integration-Tests brauchen eine echte Datenbank, und dafür gibt es bei SQL andere Werkzeuge.

**Testcontainers**:

- startet eine echte Postgres oder MySQL als Docker-Container im Test, mit einer Zeile Code.
- Vorteil: echte Datenbank, genau die Version wie in Produktion.
- Nachteil: braucht Docker, der Start dauert ein paar Sekunden

**DB-Container in Docker Compose bzw. CI**

- eine Test-Datenbank läuft dauerhaft, z. B. lokal per docker compose und in GitHub Actions als services: postgres
- Vorteil: einfach, kein Extra-Paket
- Nachteil: du musst den Zustand selbst sauber halten

**Postgres im Prozess (z. B. PGlite)**

- eine echte Postgres, kompiliert zu WebAssembly, läuft direkt in Node
- Vorteil: kein Docker, sehr schnell
- Nachteil: noch relativ neu, nicht jede Erweiterung wird unterstützt

**Emulator (z. B. pg-mem)**

- ein Nachbau von Postgres in JavaScript
- Vorteil: schnell, kein Docker
- Nachteil: ist ein Fake: Er verhält sich nicht in jedem Detail wie Postgres

**SQLite statt Postgres**

- eine andere, kleine Datenbank im Speicher
- Vorteil: sehr einfach
- Nachteil: nicht empfohlen: anderer SQL-Dialekt, andere Typen. Du testest gegen eine andere Datenbank, als du betreibs

Der verbreitetste Standard ist Testcontainers. Das Prinzip ist dasselbe wie bei mongodb-memory-server: eine echte Wegwerf-Datenbank pro Testlauf, nur als Docker-Container statt als heruntergeladenes Programm. Testcontainers stammt übrigens ursprünglich aus der Java-Welt. In Spring Boot ist es dort der Standard für Integration-Tests, dein Wissen überträgt sich also direkt.

### Testfälle systematisch finden

Die sieben Quellen für Testfälle

Geh jede Funktion oder Route mit diesen sieben Fragen durch:

1. **Vertrag**: Was soll laut Anforderung passieren? Jede Regel mit „muss“ oder „darf nicht“ ergibt mindestens einen Test.
2. **Code-Zweige**: Lies den Code von oben nach unten. Jedes if/else, jedes throw, jedes frühe return und jedes try/catch ist ein Weg, der getestet werden will.
3. **Eingaben**: Äquivalenzklassen und Grenzwerte (Länge, Zahlen, Datum), falscher Typ, fehlend vs. leer (undefined, "", null) und falsches Format (z. B. ObjectId)
4. **Zustand**: Existiert das Objekt? Gibt es schon ein Duplikat? Ist der User eingeloggt, hat er die richtige Rolle, gehört ihm das Objekt?
5. **Abhängigkeiten fallen aus**: Datenbank wirft, externe API antwortet mit 500 oder gar nicht, Mail-Versand schlägt fehl
6. **Nebenwirkungen**: Was muss danach gespeichert sein? Was darf bei einem Fehler nicht passieren? Welche Events oder Mails müssen ausgelöst werden?
7. **Gleichzeitigkeit**: Was passiert, wenn zwei Requests gleichzeitig kommen, z. B. beim Duplikat oder beim Update?

#### Beispiel: PATCH /api/books/:id

- Vertrag: Titel ändern → 200 mit neuem Titel
- Code-Zweige: Buch fehlt → 404, ISBN mitgeschickt und ungültig → 400, ISBN nicht mitgeschickt → keine Prüfung
- Eingaben: { isbn: "" } (Bug 2 aus Woche 1), ISBN mit Bindestrichen, ID im falschen Format (123), ID im richtigen Format, aber unbekannt, leerer Body {}: Was soll dann passieren?
- Zustand: Buch existiert vs. nicht. In FYP käme dazu: Gehört das Projekt dem User?
- Abhängigkeiten: DB wirft → 500 ohne interne Details
- Nebenwirkungen: Änderung steht wirklich in der DB, bei 400 wurde nichts geändert
- Gleichzeitigkeit: Buch wird zwischen Prüfung und Update gelöscht → 404 statt 500

Bei „leerer Body {}“ siehst du übrigens etwas Wichtiges: Manche Fragen kann kein Test beantworten, sondern nur der Vertrag. Ist ein leeres Update erlaubt (200, nichts ändert sich) oder ein Fehler (400)? Die Checkliste deckt also auch Lücken in der Spezifikation auf.

#### Auf welcher Ebene welcher Fall?

Nicht jeder Fall muss auf jeder Ebene getestet werden. Sonst testest du dasselbe dreimal:

- **Unit (Service)**: die Logik: alle Regeln, Grenzwerte, Fehlerfälle. Hier stehen die meisten Fälle.
- **Integration (Repository + DB)**: echtes Datenbankverhalten: ID-Formate, Updates, Indizes, Gleichzeitigkeit
- **Integration (Route über HTTP)**: den Vertrag: pro Fehlerklasse der richtige Statuscode, pro Middleware einmal blockiert und einmal erlaubt, und ein Gutfall pro Route

Ein Beispiel: Die ISBN-Prüfsumme testest du ausführlich im Unit-Test von isValidIsbn. Über HTTP reicht ein Test „ungültige ISBN → 400“, der zeigt, dass die Prüfung angeschlossen ist.

### Eine Merkhilfe: ZOMBIES

Eine bekannte Eselsbrücke von James Grenning für Testfälle:

- **Zero**: leer, null, nichts vorhanden
- **One**: genau ein Element
- **Many**: mehrere Elemente
- **Boundaries**: Grenzwerte
- **Interfaces**: Ein- und Ausgaben, also der Vertrag
- **Exceptions**: Fehlerfälle
- **Simple**: mit dem einfachsten Fall anfangen

# Block 11: Ausgehende Requests testen

Bisher hat deine App nur Requests empfangen. Jetzt schickt sie selbst einen: Sie fragt bei der Open Library nach Buchdetails wie der Seitenzahl. Ein Test, der wirklich ins Internet geht, wäre:

- **langsam**: echte Netzwerkzeit
- **unzuverlässig**: Ist die Open Library down oder dein WLAN weg, wird dein Test rot, obwohl dein Code stimmt
- **nicht steuerbar**: Wie testest du, was bei einem 500er der Open Library passiert? Du kannst ihren Server nicht kaputtmachen.
- **problematisch in der CI**: Rate Limits, und du belastest einen fremden Dienst

**Deshalb gilt**: Tests rufen nie das echte Internet auf.

### Wo man den Schnitt macht

Der externe Aufruf wird in einem eigenen Modul gekapselt, einem Client. Dann hast du drei Ebenen, auf denen du testen kannst:

- **Service testen**:
  - **Was wirdersetzt?** -> der ganze Client
  - **Werkzeug**: DI oder jest.mock, wie in Woche 1
- **Client testen**
  - **Was wird ersetzt?** -> fetch selbst
  - **Werzeug**: jest.spyOn(globalThis, "fetch")
- **Netzwerk simulieren**
  - **Was wird ersetzt?** -> gar nichts im Code, die Requests werden auf Netzwerkebene abgefangen
  - **Werzeug**: MSW (Mock Service Worker)

Heute nutzen wir jest.spyOn auf fetch. Das ist einfach und reicht für einen Client. MSW solltest du kennen: Es fängt Requests ab, egal ob sie mit fetch, axios oder einer anderen Library gemacht werden, und du beschreibst die Antworten wie kleine Routen. Das lohnt sich, sobald eine App viele externe APIs anspricht.

### Eine Falle, die fast jeder einmal trifft

fetch wirft bei 404 oder 500 keinen Fehler. Es wirft nur, wenn das Netzwerk gar nicht erreichbar ist. Ein 500er ist aus Sicht von fetch eine ganz normale Antwort. Deshalb musst du selbst prüfen:

```ts
if (!res.ok) {
  /* Status ist nicht 2xx */
}
```

### Externe Daten sind nicht vertrauenswürdig

Was eine fremde API zurückgibt, kannst du nicht kontrollieren. Sie kann ihr Format ändern, Felder weglassen oder bei einem Fehler HTML statt JSON schicken. Deshalb validiert man die Antwort, z. B. mit Zod. Das ist dieselbe Regel wie bei eingehenden Requests: Alles, was von außen kommt, wird geprüft.

### Welcher Status, wenn der Fremddienst ausfällt?

Fällt die Open Library aus, ist das nicht der Fehler deines Clients (400) und auch nicht direkt dein Fehler (500). Dafür gibt es 502 Bad Gateway: „Ein Dienst, auf den ich angewiesen bin, hat nicht richtig geantwortet.“

### Ein Response im Test bauen

Node hat Response eingebaut. Damit baust du eine gefälschte Antwort, die sich verhält wie eine echte:

```ts
jest.spyOn(globalThis, "fetch").mockResolvedValue(
  new Response(JSON.stringify({ title: "Dune" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  }),
);
```

Dank restoreMocks: true in deiner Config wird das echte fetch nach jedem Test automatisch wiederhergestellt.

### API Vertrag:

- Buch existiert:
  - Details gefunden: 200 { …buch, details: { title, pages, publishDate } }
  - Open Library kennt die ISBN nicht (404): 200 { …buch, details: null }
- Open Library antwortet mit 5xx: 502 { error: "ExternalServiceError", message }
- Open Library nicht erreichbar oder Timeout: 502 { error: "ExternalServiceError", message }
- Open Library schickt unerwartetes Format: 502 { error: "ExternalServiceError", message }
- Buch existiert nicht: 404 { error: "NotFoundError", … }

# Bisheriger Stand:

- **jest.fn()** nichts, es ist eine neue, eigenständige Mock-Funktion, die du selbst übergibst das Repository-Objekt für den BookService per DI, der remind-Callback
- **jest.mock(pfad)** ein ganzes Modul, alle Exporte werden zu Mocks loanRepository, mailer, in FYP die Repositories
- **jest.mock(pfad, factory) + requireActual** ein Modul teilweise: Du baust selbst, was zurückkommt, und übernimmst den Rest vom Original Mongoose in FYP: alles echt, nur startSession ersetzt
- **jest.spyOn(obj, "methode")** eine Methode an einem bestehenden Objekt, der Rest bleibt echt fetch an globalThis, logger.error, repo.findAll

---

# Block 12: SocketIO testen

Bei HTTP gilt: Der Client fragt, der Server antwortet, fertig. Bei Socket.io gibt es eine dauerhafte Verbindung, über die der Server von sich aus Nachrichten schickt, sogenannte Events. Zum Beispiel: Ein User legt ein Buch an, und alle anderen verbundenen Clients bekommen sofort das Event `book:added`.

Das macht das Testen anders:

- Es gibt keine Antwort, auf die man mit await warten kann. Man muss auf ein Event warten.
- Kommt das Event nie, wartet der Test ewig. Man braucht also einen Timeout.
- Server und Client sind offene Verbindungen. Werden sie nach dem Test nicht geschlossen, beendet Jest nicht.

### Drei Wege, Sockets zu testen

- **io mocken**:
  - Was passiert? **io.emit** ist ein **jest.fn()**
  - Prüfen: ob und womit emit aufgerufen wurde. So macht es FYP in den E2E-Tests.
- **echter Server + echter Client**
  - Was passiert? ein Socket.io-Server auf einem freien Port, ein socket.io-client verbindet sich
  - Prüfen: ob das Event wirklich beim Client ankommt
- **Logik auslagern**
  - Was passiert? die Logik der Event-Handler in normale Funktionen auslagern
  - Prüfen: die Logik als Unit-Test

Der Mock prüft eine Interaktion („wurde emit aufgerufen?“), der echte Client das Ergebnis („kommt das Event an, mit dem richtigen Inhalt?“).

### Auf ein Event warten

Das Werkzeug ist ein kleines Promise, das sich erfüllt, sobald das Event kommt, und nach einer Zeit aufgibt:

```ts
function waitForEvent<T>(
  socket: ClientSocket,
  event: string,
  timeoutMs = 1000,
): Promise<T> {
  return new Promise((resolve, reject) => {
    //Trigger a Timeout "Event"
    const timer = setTimeout(
      () =>
        reject(
          new Error(`Event "${event}" not received within ${timeoutMs} ms`),
        ),
      timeoutMs,
    );
    //Listener for once, if the event is received: Clear the timeout
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}
```

`once` heißt: Nur auf das nächste Event dieser Art hören, danach den Listener wieder entfernen.

### Die schwierigste Prüfung: „Es kommt kein Event“

„Das Event kommt an“ ist leicht: warten, bis es da ist. Aber wie prüfst du, dass etwas nicht passiert? Du kannst nicht ewig warten. Man wartet deshalb eine kurze Zeit, z. B. 100 ms, und prüft dann, dass nichts angekommen ist. Das ist ein Kompromiss: Zu kurz, und ein langsames Event rutscht durch. Zu lang, und die Tests werden träge.

### Was in beforeEach passiert, Schritt für Schritt

```ts
io = new Server();                              // 1
app = createApp({ bookService: …, io });        // 2
httpServer = createServer(app);                 // 3
io.attach(httpServer);                          // 4
await new Promise<void>((resolve) =>
  httpServer.listen(0, resolve));               // 5
const { port } = httpServer.address() as AddressInfo; // 6
client = ioc(`http://localhost:${port}`, …);    // 7
await new Promise<void>((resolve) =>
  client.on("connect", () => resolve()));       // 8
```

1. Socket.io-Server erzeugen, noch ohne HTTP-Server darunter
2. Die App bekommt io per Dependency Injection, damit die Routen Events senden können.
3. Ein Node-HTTP-Server wird gebaut, mit Express als Request-Handler. Das ist dasselbe, was app.listen() intern macht.
4. Socket.io hängt sich an denselben HTTP-Server. Ab jetzt beantwortet der Server beides: normale HTTP-Requests über Express und Socket-Verbindungen über Socket.io.
5. Starten auf Port 0: Das Betriebssystem vergibt einen freien Port. listen arbeitet mit einem Callback, deshalb wird es in ein Promise verpackt, damit wir mit await warten können, bis der Server wirklich läuft.
6. Den vergebenen Port abfragen, z. B. 54821
7. Ein echter Client verbindet sich mit genau diesem Port, so wie später der Browser. transports: ["websocket"] sagt: gleich per WebSocket verbinden, ohne den Umweg über HTTP-Polling.
8. Warten, bis die Verbindung steht. Ohne diesen Schritt würde der Test vielleicht schon den Request schicken, bevor der Client verbunden ist, und das Event verpassen.

**Alles, was im Test geöffnet wird, also Server, Client, Datenbank, muss im Test auch wieder geschlossen werden. Sonst hängt Jest, oder Tests beeinflussen sich gegenseitig.**

# Block 13: supertest.agent

Normalerweise ist jeder request(app)-Aufruf unabhängig: Cookies, die der Server setzt, gehen zwischen den Requests verloren. Ein Agent verhält sich wie ein Browser:

- Er speichert alle Cookies aus Set-Cookie-Headern in seiner eigenen „Keksdose“, dem Cookie Jar.
- Bei jedem weiteren Request schickt er die passenden Cookies automatisch mit.
- Setzt der Server neue Cookies, z. B. nach einem Token-Refresh oder Logout, aktualisiert der Agent sie automatisch.

### Vorher und Nacher:

```ts
// Vorher: Cookies von Hand merken und mitschicken
const loginResponse = await request(app)
  .post("/api/v1/auth/login")
  .send(credentials);
const cookies = loginResponse.headers["set-cookie"];

await request(app).post("/api/v1/project").set("Cookie", cookies).send(project);
await request(app).get(`/api/v1/project/${id}`).set("Cookie", cookies);

// Nachher: der Agent merkt sich alles selbst
const ada = supertest.agent(app);
await ada.post("/api/v1/auth/login").send(credentials);

await ada.post("/api/v1/project").send(project);
await ada.get(`/api/v1/project/${id}`);
```

Bei mehreren usern noch lesbarer durch den agenten:

```ts
const ada = supertest.agent(app);
const cleo = supertest.agent(app);
await ada.post("/api/v1/auth/login").send(adaCredentials);
await cleo.post("/api/v1/auth/login").send(cleoCredentials);

const created = await ada.post("/api/v1/project").send(project);
await cleo.delete(`/api/v1/project/${created.body.data.id}`).expect(403); // Fall Nr. 1 von oben
```

### Wann was?

- Ein User durch mehrere Requests, wie im Browser -> Agent
- Der Server ändert Cookies, z. B. beim Refresh oder Logout -> Agent, er aktualisiert automatisch
- Mehrere User -> ein Agent pro User
- Bewusst kaputte oder fremde Cookies schicken, z. B. abgelaufen oder gefälscht -> .set("Cookie", …) von Hand

### Fallen

- Secure-Cookies: Der Agent verhält sich wie ein Browser und schickt Cookies mit Secure nur über HTTPS. supertest läuft über HTTP. Setzt die App in Tests secure: true, schickt der Agent die Cookies nicht mit, und alle Requests sind plötzlich 401. In FYP hängt secure vermutlich von NODE_ENV ab, prüf das kurz.
- Path-Cookies: Ein Cookie mit Path=/api/v1/auth/refresh schickt der Agent auch nur an diesen Pfad, genau wie ein Browser. Mit .set("Cookie", …) schickst du dagegen alle Cookies überall hin. Der Agent ist hier also sogar realistischer.
- Ein Agent pro Test-Szenario: Teilen sich Tests einen Agent, teilen sie sich auch die Cookies. Ein Logout in einem Test wirkt sich dann auf den nächsten aus.

### Merksatz

supertest.agent(app) verhält sich wie ein Browser: Er speichert Cookies und schickt sie automatisch mit. Damit werden Tests mit Login kürzer und realistischer. Für mehrere User nehme ich einen Agent pro User, für absichtlich kaputte Cookies .set("Cookie", …) von Hand.

---

# Block 14: GitHub Actions (Grundlagen)

### Was ist CI?

**Continuous Integration** heißt: Bei jedem Push und jedem Pull Request laufen automatisch alle Prüfungen, auf einer frischen Maschine, die nichts von deinem Rechner weiß. Das löst drei Probleme:

- „Bei mir läuft's aber“: Die CI hat keine vergessenen Dateien, keine lokale .env und kein altes node_modules. Was dort grün ist, funktioniert wirklich aus dem Repo heraus.
- Niemand vergisst die Tests: Sie laufen immer, ohne dass jemand daran denken muss.
- main bleibt grün: Ab morgen mit Branch Protection kann kaputter Code gar nicht erst gemergt werden.

Und das Wichtigste kennst du schon seit Tag 1: Die CI schaut nur auf den Exit-Code. 0 heißt grün, alles andere heißt rot.

### Die Begriffe

```
Workflow  (.github/workflows/ci.yml)
 └─ wird ausgelöst durch ein Event (push, pull_request, …)
 └─ Job "unit"            ← läuft auf einem eigenen Runner (einer frischen VM)
     ├─ Step 1: uses: actions/checkout     ← fertige Action
     ├─ Step 2: uses: actions/setup-node   ← fertige Action
     ├─ Step 3: run: npm ci                ← Shell-Befehl
     └─ Step 4: run: npm run test:unit     ← Shell-Befehl
```

1. **Workflow**: eine YAML-Datei in .github/workflows/. Ein Repo kann mehrere haben.
2. **Event (on:)**: wann der Workflow startet, z. B. push, pull_request, oder workflow_dispatch für einen manuellen Start per Knopf
3. **Job**: eine Gruppe von Schritten. Jeder Job läuft auf einer eigenen, frischen Maschine. Mehrere Jobs laufen standardmäßig parallel.
4. **Runner (runs-on:)**: die Maschine, meist ubuntu-latest, eine Linux-VM von GitHub
5. **Step**: ein einzelner Schritt. Die Steps eines Jobs laufen nacheinander.
6. **Action (uses:)**: ein fertiger, wiederverwendbarer Baustein, z. B. „Repo auschecken“ oder „Node installieren“
7. **Befehl (run:)**: ein ganz normaler Shell-Befehl, wie in deinem Terminal

**Die wichtigste Regel**: Endet ein Step mit einem Exit-Code ungleich 0, wird der Job sofort rot, und alle folgenden Steps werden übersprungen.

### Bausteine für den Block:

#### Head:

```yaml
name: CI # Anzeigename im Actions-Tab

on: # wann?
  push:
    branches: [main] # bei jedem Push auf main
  pull_request: # bei jedem Pull Request, egal auf welchen Branch
```

#### One Job:

```yaml
jobs:
  unit: # frei wählbare ID des Jobs
    runs-on: ubuntu-latest
    steps:
      # … hier kommen die Steps
```

#### Die Steps, einzeln:

```yaml
- uses: actions/checkout@v6
```

Die frische Maschine ist leer. Dieser Schritt holt deinen Code aus dem Repo. Ohne ihn gibt es nichts zu testen.

```yaml
- uses: actions/setup-node@v6
  with: # Parameter für die Action
    node-version: 24
```

Installiert Node in der gewünschten Version. Leg sie fest, sonst läuft die CI irgendwann mit einer anderen Version als dein Rechner.

```yaml
- name: Install dependencies # optional: lesbarer Name im Log
  run: npm ci
```

Ein ganz normaler Shell-Befehl. name: macht das Log lesbarer.

`@v6` ist die Version der Action. Ohne Versionsangabe würdest du immer die neueste nehmen, und ein Update der Action könnte deine Pipeline über Nacht kaputtmachen.

### YAML in 3 Regeln:

1. **Einrückung ist Bedeutung**. Nur Leerzeichen, nie Tabs. Was eingerückt ist, gehört zum Eintrag darüber. Der häufigste Fehler überhaupt ist ein falsch eingerücktes `with:`.
2. `-` am Zeilenanfang startet einen Listeneintrag, z. B. jeden Step.
3. **key: value**, mit einem Leerzeichen nach dem Doppelpunkt. **#** leitet einen Kommentar ein.

### `npm ci` statt `npm install`:

#### Lockfile

- `npm install` -> darf es ändern
- `npm ci` -> liest es nur und installiert **exakt** diese Versionen

#### Passen `package.json` und Lockfile nicht zusammen?

- `npm install` -> wird still angepasst
- `npm ci` -> **bricht mit Fehler ab**

#### `node_modules`

- `npm install` -> wird ergänzt
- `npm ci` -> wird vorher komplett gelöscht

`npm ci` ist also reproduzierbar: Jeder Lauf installiert dieselben Versionen. Erinnere dich an den Mongo-Treiber, der durch ein Update plötzlich in Jest gebrochen ist. Mit `npm ci` und Lockfile passiert so etwas nicht unbemerkt. Dafür muss die `package-lock.json` im Repo sein.

### Was in der CI anders ist als bei dir

Genau das findet die CI, und du kennst einiges schon:

1. Linux statt Windows: Groß- und Kleinschreibung in Dateinamen zählt. Dein bookrepository-Import aus Woche 1 wäre hier rot geworden.
2. Keine .env: Was nicht im Repo ist, existiert nicht.
3. Zeitzone UTC: Deshalb schreibst du Testzeiten mit Z.
4. Vergessene Dateien: Eine Datei, die lokal existiert, aber nicht committet ist, fehlt in der CI.

### Workflow Aufbau von Block 14:

```yaml
name: CI # Name des Workflows im Actions-Tab und im PR

on: # WANN läuft der Workflow?
  push:
    branches: [main] #   bei jedem Push auf main, also auch nach jedem Merge
  pull_request: #   bei jedem PR: öffnen, neue Commits, wieder öffnen
    #   getestet wird das Ergebnis, als wäre der PR schon gemergt

jobs: # WAS läuft? Eine Liste von Jobs
  unit: #   frei wählbare ID des Jobs
    runs-on: ubuntu-latest #   eigene, frische Linux-VM nur für diesen Job
    steps: #   die Schritte, nacheinander
      - uses: actions/checkout@v6 # fertige Action: Code aus dem Repo holen (die VM ist leer)
      - uses: actions/setup-node@v6 # fertige Action: Node installieren
        with: #   Parameter für die Action
          node-version: 24 #   Version festlegen, damit sie überall gleich ist
      - name: Install dependencies # Anzeigename im Log
        run: npm ci # Shell-Befehl: exakt die Versionen aus dem Lockfile
      - name: Run Type Check
        run: npx tsc --noEmit # Typen prüfen, ohne Dateien zu erzeugen
      - name: Run Unit Tests
        run: npm run test:unit # Tests. Exit-Code 1 → Job rot
```

Ein Workflow ist eine YAML-Datei in **.github/workflows/**. GitHub führt sie automatisch aus, wenn ein bestimmtes Ereignis eintritt, z. B. ein Push oder ein Pull Request, und zwar auf einer frischen Maschine, die nur kennt, was im Repo liegt. Ob ein Schritt erfolgreich war, entscheidet allein sein Exit-Code: 0 ist grün, alles andere rot.

### `uses` ist wie `import` aus npm

- selbst programmieren: `fs.writeFileSync(...)` und im Workflow: `run:` einen Befehl selbst ausführen
- eine Library nutzen: `import express from "express"` und im Workflow: `uses:` eine fertige Action nutzen
- Argumente übergeben: `express({ … })` und im Workflow `with:` Parameter an die Action
- Version festlegen: `"express": "^5.1.0"` und im Workflow: `@v6` am Ende

Eine Action ist also ein kleines Programm, das jemand anderes geschrieben und auf GitHub veröffentlicht hat. uses: actions/checkout@v6 heißt wörtlich: „Hol dir den Code aus dem Repo github.com/actions/checkout in Version 6 und führ ihn aus.“ Die meisten Actions sind übrigens selbst in JavaScript bzw. TypeScript geschrieben und laufen mit Node.

### Was steckt dahinter?

Du könntest alles mit run selbst machen. So ungefähr sähe actions/checkout als run aus:

```yaml
- run: |
    git init
    git remote add origin https://github.com/${{ github.repository }}
    git fetch --depth 1 origin ${{ github.sha }}
    git checkout FETCH_HEAD
```

Und das ist noch die einfache Version: Bei privaten Repos bräuchtest du dazu noch einen Login mit einem Token, und bei Pull Requests müsstest du wissen, welchen Commit du testen sollst, nämlich den „PR in main gemergt“-Stand. Die Action erledigt das alles für dich in einer Zeile.

Genauso bei actions/setup-node: Von Hand müsstest du die passende Node-Version herunterladen, entpacken, in den PATH eintragen und den npm-Cache einrichten. Die Action macht das für dich, und with: node-version: 24 ist ihr Parameter.

**Faustregel**:

- **run** für alles, was dein Projekt betrifft: `npm ci, npm test, npx tsc`
- **uses** für Standardaufgaben, die jeder braucht: Code holen, Node installieren, Dateien hochladen, deployen

#### Eine Sache zur Sicherheit

Eine Action ist fremder Code, der in deiner Pipeline mit Zugriff auf dein Repo läuft. Nutz deshalb vor allem Actions von vertrauenswürdigen Absendern, z. B. actions/… direkt von GitHub, und leg immer eine Version fest. Sehr vorsichtige Teams schreiben sogar den genauen Commit-Hash statt @v6, damit niemand die Version nachträglich austauschen kann.

### Wo findet man informationen für Workflows?

Die offiziellen Actions von GitHub, unter `github.com/actions`. Dort liegen die Standard-Bausteine, die fast jeder Workflow braucht: `checkout, setup-node, setup-python, cache, upload-artifact und die Actions für GitHub Pages`. Wenn es dort etwas gibt, nimm das zuerst.

### Eine YAML für alles, oder mehrere?

**Die Faustregel: Eine Datei pro Zweck, mehrere Jobs pro Datei**.

Eigene Dateien für verschiedene Zwecke, weil sie andere Auslöser und andere Rechte haben:

```
.github/workflows/
├─ ci.yml        # Tests und Checks, bei jedem PR und Push
├─ docs.yml      # Doku bauen und veröffentlichen, nur bei Push auf main (Freitag)
└─ deploy.yml    # App deployen, nur bei Push auf main oder per Knopf (Linux-Plan)
```

Innerhalb von ci.yml mehrere Jobs für verschiedene Bereiche. Die laufen parallel, jeder auf seiner eigenen Maschine:

```yaml
jobs:
  backend-unit: # …
  backend-integration: # … (Block 15)
  frontend: # Lint, Tests, Build
```

#### Und bei einem Repo mit Backend und Frontend, wie FYP?

Bei einem Repo mit server/ und client/ brauchst du zwei Dinge:

**working-directory, damit die Befehle im richtigen Ordner laufen**:

```yaml
jobs:
  server:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: server # alle run-Befehle dieses Jobs laufen in server/
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache-dependency-path: server/package-lock.json # das Lockfile liegt nicht im Root
      - run: npm ci
      - run: npm test

  client:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: client
    steps:
      # … analog, mit npm run lint, npm test, npm run build
```

### Wie erkennt Github?

1. **Der Ort der Workflow-Datei ist fest vorgegeben**. GitHub sucht Workflows nur in `.github/workflows/` und zwar im Root des Repos. Eine .github-Datei in server/ würde GitHub einfach ignorieren.
2. **Jeder Job startet im Root des Repos**. Nach `actions/checkout` liegt das ganze Repo auf der Maschine, und alle Befehle laufen erst einmal im Root:

```
FYP-Repo (Root)          ← hier startet jeder Job
├─ .github/workflows/ci.yml
├─ server/
│  ├─ package.json
│  └─ package-lock.json
└─ client/
   ├─ package.json
   └─ package-lock.json
```

Ein `npm ci` im Root würde dort scheitern, weil im Root keine `package.json` liegt. Deshalb sagst du mit `working-directory: server`, in welchem Ordner die Befehle laufen sollen. Ohne diese Angabe weiß GitHub nichts von deinem server-Ordner.

Für FYP heißt das: Die Datei gehört nach `Find-Your-Project/.github/workflows/ci.yml`, also eine Ebene über server/ und client/, vorausgesetzt, Find-Your-Project ist der Root deines Git-Repos. Prüf das kurz: Der Ordner, in dem .git liegt, ist der Root.

In deinem Lern-Repo war das alles kein Thema, weil dort die package.json direkt im Root liegt. Deshalb brauchtest du kein working-directory.

---

# Block 15: Die Pipeline ausbauen

### Ziel:

Am Ende ist deine Pipeline schnell (Caching) und sicher (Rechte, Timeouts). Sie sagt dir mehr (Coverage-Bericht) und lässt sich nicht mehr umgehen (Branch Protection). Das ist der Stand, den du in echten Projekten antriffst, und der Maßstab, an dem du später YAML von Claude Code prüfst.

### Mehrere Jobs und needs

Jobs laufen standardmäßig parallel, jeder auf seiner eigenen frischen VM. needs erzwingt eine Reihenfolge:

```yaml
jobs:
  unit:
    # …
  integration:
    needs: unit # startet nur, wenn unit grün ist
```

Ist `unit rot`, wird `integration` übersprungen. Das ist `Fail Fast`: Die schnellen Tests entscheiden, ob sich die langsamen überhaupt lohnen. Der Preis: Die Jobs laufen nacheinander, die Gesamtzeit wird länger.

Ein Job mit zwei Steps oder zwei Jobs? Auch innerhalb eines Jobs wird nach einem roten Step alles Weitere übersprungen. Das ist die Antwort auf die Mini-Kontrollfrage von eben. Zwei Jobs bringen dir zwei Dinge:

- getrennte Status-Checks: Im PR siehst du sofort, welche Art Test rot ist.
- getrennte Pflicht-Checks in der Branch Protection

Zusätzlich hat jeder Job seine eigene Umgebung, also eigene env und eigenen Cache.

### Caching

Jeder Lauf startet auf einer leeren Maschine. Ohne Cache werden jedes Mal alle npm-Pakete und gut 100 MB MongoDB heruntergeladen.

npm-Cache über setup-node:

```yaml
- uses: actions/setup-node@v7
  with:
    node-version: 24
    cache: npm
```

Gecacht wird der Download-Speicher von npm (~/.npm), nicht node_modules. npm ci läuft trotzdem, holt die Pakete aber lokal. So bleibt die Garantie erhalten, dass exakt das Lockfile installiert wird.

#### Eigener Cache mit `actions/cache` für die MongoDB Binary:

```yaml
env:
  MONGOMS_DOWNLOAD_DIR: /home/runner/.cache/mongodb-binaries
steps:
  - uses: actions/cache@v4 # aktuelle Version in der README prüfen
    with:
      path: /home/runner/.cache/mongodb-binaries
      key: mongodb-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
```

- **key**: Name des Caches. Gibt es ihn schon, ist das ein Cache Hit und er wird geladen. Gibt es ihn nicht, ist das ein **Cache Miss**: Der Job lädt alles neu, und am Ende wird der Cache unter diesem Namen gespeichert.
- **hashFiles('package-lock.json')**: Ändert sich das Lockfile, z. B. durch ein Update von mongodb-memory-server mit anderer MongoDB-Version, ändert sich der Name, und es gibt automatisch einen frischen Cache.
- **MONGOMS_DOWNLOAD_DIR**: Standardmäßig legt mongodb-memory-server die Binary in node_modules/.cache ab. Den Ordner löscht npm ci aber jedes Mal. Deshalb legen wir einen eigenen Ordner fest.

**Zwei Fallen**:

- In env absolute Pfade verwenden, kein ~. Das ~ wird nur von der Shell aufgelöst, nicht von jedem Programm.
- hashFiles rechnet immer vom Repo-Root aus, egal was in working-directory steht. Bei FYP heißt es deshalb server/package-lock.json.

### Artifacts und if: always()

Nach dem Lauf wird die VM gelöscht. Was du behalten willst, lädst du als Artifact hoch:

```yaml
- run: npm run test:unit -- --coverage # "--" reicht das Flag an Jest weiter
- uses: actions/upload-artifact@v4 # Version in der README prüfen
  if: always()
  with:
    name: coverage-report
    path: coverage/
```

`if: always()` sorgt dafür, dass der Step auch läuft, wenn vorher etwas rot war. Gerade wenn die Coverage-Schwelle reißt, willst du den Bericht sehen.`

### Den Workflow selbst absichern

Diese drei Zeilen fehlen in fast jedem Anfänger-Workflow und stehen in fast jedem professionellen.

#### permissions: Least Privilege

```yaml
permissions:
  contents: read
```

Jeder Lauf bekommt automatisch ein Token (`GITHUB_TOKEN`), das je nach Repo-Einstellung auch schreiben darf. Jede Action, die du mit `uses` einbindest, ist fremder Code, der dieses Token sehen kann. Wird so eine Action kompromittiert, darf sie mit `contents: read` nichts mehr ins Repo schreiben. Die Faustregel: Gib dem Workflow nur die Rechte, die er wirklich braucht.

#### concurrency: veraltete Läufe abbrechen

```yaml
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

Pushst du zweimal schnell auf denselben Branch, wird der Lauf für den alten Commit abgebrochen, weil sich niemand mehr für sein Ergebnis interessiert. `github.ref` ist der Branch. So stören sich verschiedene PRs nicht gegenseitig.

#### timeout-minutes: hängende Jobs begrenzen

```yaml
jobs:
  integration:
    timeout-minutes: 15
```

Ohne Angabe darf ein Job 6 Stunden laufen. Ein Socket, das nie geschlossen wird, oder eine DB-Verbindung, die offen bleibt (das Problem kennst du aus Block 13), hält Jest am Leben, und der Job brennt Stunden an Minuten ab. Setz einen Wert, der etwa das Drei- bis Fünffache der normalen Laufzeit beträgt.

### Sicherheit der Abhängigkeiten

```yaml
- run: npm audit --omit=dev --audit-level=high
```

Das prüft deine Abhängigkeiten gegen bekannte Sicherheitslücken:

- `--omit=dev` zählt nur, was in Produktion läuft. Jest und Co. landen nie auf dem Server.
- `--audit-level=high` macht den Lauf erst bei schweren Lücken rot.

Trade-off: Wird morgen eine neue Lücke veröffentlicht, ist jeder PR rot, auch wenn er nichts damit zu tun hat. Viele Teams lassen `audit` deshalb zusätzlich in einem geplanten Workflow laufen (`on: schedule`).

`Dependabot` ist kein Workflow, sondern eine Konfigurationsdatei `.github/dependabot.yml`. GitHub öffnet dann von selbst PRs, wenn es Updates gibt, für npm-Pakete und für deine Actions (@v6 auf @v7). Deine CI prüft jeden dieser PRs. Genau dafür hast du sie gebaut.

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

### Branch Protection: der Schritt, der alles verbindlich macht

Bisher zeigt die CI Rot an, aber der Merge-Button funktioniert trotzdem. Die Einstellung findest du unter Settings → Rules → Rulesets, als neues Ruleset für `main`:

- Require a pull request before merging: Niemand pusht mehr direkt auf `main`.
- Require status checks to pass: `unit` und `integration` als Pflicht-Checks auswählen.

Erst danach ist ein roter PR nicht mergebar. Ohne Branch Protection ist CI eine Empfehlung, mit ihr eine Regel.

Die Checks tauchen in der Auswahl erst auf, wenn sie mindestens einmal gelaufen sind. Deshalb kommt dieser Schritt in der Aufgabe erst nach dem ersten Lauf.

### Secrets (kurz) und Matrix (optional)

Secrets legst du unter Settings → Secrets and variables → Actions an und nutzt sie mit `${{ secrets.NAME }}`. Sie stehen nie in der YAML, und GitHub schwärzt sie in den Logs. Deine Tests brauchen keine. Beim Deployment im Linux-Plan wird das relevant.

Matrix: Derselbe Job läuft mehrfach mit verschiedenen Werten, z. B. `node-version: [22, 24]`. Das ist sinnvoll für Libraries. Für eine App mit einer festen Node-Version ist es meist überflüssig.

---

# Blcok 16.1: Docs Seiten geht Live

### CI vs. CD

Bisher hat deine Pipeline nur geprüft, ob alles in Ordnung ist (CI). Heute liefert sie zum ersten Mal etwas aus: Jeder Push auf main baut die Doku-Seite und veröffentlicht sie automatisch. Das ist CD (Continuous Deployment), im Kleinen genau das, was in M10 mit FYP passiert.

### Das Tool: VitePress

VitePress macht aus Markdown-Dateien eine statische Website, also reines HTML, CSS und JS ohne Server. Es läuft über npm und passt damit in dein Node-Repo. Die Alternative wäre Zensical, das per pip install zensical installiert wird, also ein zweites Ökosystem mit Python. Die Workflows sind bei beiden fast identisch.
github

### Aufbau des Workflows: zwei Jobs

```
build:  checkout → setup-node → npm ci → configure-pages → docs:build → upload-pages-artifact
              │
              ▼  needs
deploy: deploy-pages   (environment: github-pages)
```

- `build` erzeugt die fertige Seite in `docs/.vitepress/dist` und lädt sie als spezielles Pages-Artifact hoch.
- `deploy` wartet über `needs` auf `build` und veröffentlicht nur noch.

Das ist dieselbe Trennung „bauen, dann ausliefern“ wie später bei FYP. Ein Artifact kennst du schon von der Coverage, nur dass dieses hier GitHub Pages zum Veröffentlichen dient.

### Rechte: wieder Least Privilege, aber andere

```yaml
permissions:
  contents: read
  pages: write
  id-token: write
```

GitHub verlangt für den Deploy-Job genau diese drei Rechte.
github

- `contents: read`: Der Workflow liest den Code, schreibt aber nicht ins Repo.
- `pages: write`: Er darf auf GitHub Pages veröffentlichen.
- `id-token: write` ist neu: Damit kann sich der Workflow gegenüber Pages ausweisen (OIDC). Statt eines gespeicherten Passworts bekommt er ein kurzlebiges Token, das nur für diesen einen Lauf gilt. Das Prinzip begegnet dir bei Cloud-Deployments wieder.

### Environment

```yaml
deploy:
  environment:
    name: github-pages
    url: ${{ steps.deployment.outputs.page_url }}
```

Damit wird der Job zu einem Deployment. Er erscheint im Repo unter „Deployments“, mit Historie und Link zur Seite. Die url holt sich den Link aus dem Ergebnis des Steps mit id: deployment. In M10 hängst du genau hier die manuelle Freigabe ein.

### concurrency, diesmal andersherum

```yaml
concurrency:
  group: pages
  cancel-in-progress: false
```

Bei Tests bricht man alte Läufe ab, weil ihr Ergebnis egal ist. Bei Deploys nicht: Ein halb veröffentlichter Stand ist schlimmer als einer, der eine Minute später kommt. Die Läufe warten also aufeinander.

### Neuer Trigger: worklfow_dispatch

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:
```

Damit kannst du den Workflow manuell im Actions-Tab starten, praktisch zum Testen, ohne pushen zu müssen.

### Zwei Stolpersteine

1. **Pages-Quelle**: Unter Settings → Pages muss die Quelle auf „GitHub Actions“ stehen. Sonst gelingt der Build, aber der Deploy schlägt fehl, weil Pages nicht aktiviert ist oder die Quelle falsch steht.

2. **base-Pfad**: Deine Seite liegt nicht unter /, sondern unter /<repo-name>/. Wer auf user.github.io/repo/ veröffentlicht, setzt base auf /repo/. Vergisst du das, lädt die Seite ohne CSS, weil sie ihre Dateien am falschen Ort sucht.
   vitepress

### vitepress

Echten Code einbinden: drei Varianten

1. Ganze Datei

```md
<<< @/../jest.config.ts
```

Zur Erinnerung: @ ist docs/, @/../ geht eine Ebene höher ins Repo-Root. Die Sprache für das Syntax-Highlighting erkennt VitePress an der Dateiendung.

2. Mehrere Dateien als Tabs: Code und Test nebeneinander

```md
::: code-group
<<< @/../src/logic/sum.ts [sum.ts]
<<< @/../tests/unit/sum.test.ts [sum.test.ts]
:::
```

3. Nur einen Ausschnitt per Region

Oft willst du nicht die ganze Datei zeigen, sondern nur die eine Stelle, um die es geht. Dafür markierst du im Quellcode eine Region mit zwei Kommentaren. Für TypeScript sind das ganz normale Kommentare, sie ändern nichts am Verhalten.

In src/logic/isbn.ts um die Prüfsumme (aktuell Zeile 14–25):

```ts
// #region checksum
//Rule every odd idx -> _ 3, every even -> _ 1, idx === 0 -> \* 1
const checkSum = cleanedInput
  .split("")
  .map((val) => parseInt(val))
  .map((val, idx) => {
    if (idx % 2 === 0) return val;

    return val * 3;
  })
  .reduce((prev, curr) => prev + curr, 0);

return checkSum % 10 === 0;
// #endregion checksum
```

In der Markdown-Datei:

```md
<<< @/../src/logic/isbn.ts#checksum
```

Der Vorteil gegenüber Copy-Paste: Ändert jemand die Prüfsumme im Code, zeigt die Doku beim nächsten Deploy automatisch die neue Version. Die Region ist dabei wie ein Anker. Sie bleibt richtig, auch wenn sich Zeilennummern verschieben.

Bonus, Zeilen hervorheben: <<< @/../tests/unit/sum.test.ts{3-5} hebt die Zeilen 3–5 farbig hervor, z. B. das Arrange, Act und Assert eines Tests.

**WICHTIG**:

```
@            = docs/
@/..         = Repo-Root
@/../src/... = src/... im Repo
```

---

# Block 16.2: VitePress, Doku-Seiten für eigene Projekte

Nachschlagewerk für jedes Fullstack-Projekt: Doku als Website, direkt aus dem Repo, automatisch gebaut und veröffentlicht.

### Was ist VitePress?

VitePress ist ein **Static Site Generator (SSG)**: Er macht aus Markdown-Dateien eine fertige Website aus reinem HTML, CSS und JS. Es läuft kein Server, die Dateien können auf jedem einfachen Hosting liegen, z. B. GitHub Pages. Gebaut ist es auf Vite und Vue, die Dokus von Vite, Vue und Vitest laufen selbst damit.

**Docs as Code:** Die Doku liegt im selben Repo wie der Code. Das heißt:

- Sie ist versioniert wie der Code (Git-Historie)
- Änderungen an der Doku laufen über PRs und werden reviewt
- CI baut sie und findet Fehler (z. B. tote Links), CD veröffentlicht sie
- Code-Ausschnitte können direkt aus `src/` eingebunden werden und veralten nicht

Alternativen: Zensical (Nachfolger von MkDocs Material, Python), Docusaurus (React). Für Node-Projekte passt VitePress am besten, weil alles über npm läuft.

### Setup

```bash
npm add -D vitepress
npx vitepress init
```

`init` ist ein Assistent. Antworten:

- Wo soll die Doku liegen? → `./docs`
- Titel und Beschreibung → frei
- Theme → Default Theme
- TypeScript für die Config → ja
- Scripts in die package.json eintragen → ja

Ergebnis:

```
docs/
├── .vitepress/
│   └── config.mts         ← Konfiguration: Titel, base, Menüs …
├── index.md               ← Startseite
├── markdown-examples.md   ← Beispielseite, löschen
└── api-examples.md        ← Beispielseite, löschen
```

```json
"docs:dev": "vitepress dev docs",
"docs:build": "vitepress build docs",
"docs:preview": "vitepress preview docs"
```

- `docs:dev`: lokaler Server mit Live-Reload
- `docs:build`: baut die fertige Seite nach `docs/.vitepress/dist` (genau das macht später CI)
- `docs:preview`: zeigt das Build-Ergebnis lokal an

In die `.gitignore`, weil Build-Ergebnisse nicht ins Repo gehören:

```
docs/.vitepress/dist
docs/.vitepress/cache
```

`docs` ist kein fest eingebauter Name, sondern der Ordner, den die Scripts mitgeben (`vitepress build docs`). **Nur dieser Ordner wird gelesen.**

### Wie VitePress denkt: Dateien sind Seiten

Jede `.md` in `docs/` wird zu einer Seite, Unterordner werden zu URL-Pfaden (**File-based Routing**):

```
docs/index.md                 → /
docs/grundlagen/index.md      → /grundlagen/
docs/grundlagen/01-setup.md   → /grundlagen/01-setup
docs/server/auth.md           → /server/auth
```

- Eine `index.md` in einem Ordner ist die Übersichtsseite des Ordners
- Jede Seite sollte genau **eine** `#`-Überschrift haben, sie wird zum Seitentitel
- Code bleibt in `src/`, Doku-Texte (Anleitungen, Architekturentscheidungen, API-Beschreibungen) kommen als `.md` nach `docs/`
- Eine `server/README.md` außerhalb von `docs/` landet **nicht** automatisch auf der Seite (gezielt einbinden geht, siehe unten)

**Wichtig:** Welche Seiten es gibt, entscheiden **allein die Dateien**. `nav` und `sidebar` erzeugen keine Seiten, sie sind nur Menüs, die auf vorhandene Seiten zeigen. Eine Seite ohne Menüeintrag wird trotzdem gebaut und ist per URL erreichbar. Ein Menülink auf eine fehlende Datei ist ein toter Link und bricht den Build.

### Struktur für ein Fullstack-Projekt (z. B. FYP)

```
docs/
├── .vitepress/config.mts
├── index.md                 ← Landingpage: Was ist das Projekt?
├── getting-started.md       ← lokal starten, .env, Seed, Tests
├── architektur/
│   ├── index.md             ← Überblick, Skizze
│   └── adr/
│       └── 0001-mongodb.md  ← Architekturentscheidung: warum, Alternativen, Folgen
├── server/
│   ├── index.md
│   ├── api.md               ← Endpunkte, Statuscodes (API-Vertrag)
│   ├── auth.md
│   ├── socket.md
│   └── testing.md
├── client/
│   └── index.md
└── betrieb/
    ├── ci-cd.md
    └── deployment.md
```

**README vs. Docs:** Die README bleibt kurz: Was ist das, Quickstart, Live-Link, Link zur Doku. Alles Ausführliche kommt in die Docs.

### Die Config: `docs/.vitepress/config.mts`

```ts
import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Find Your Project",          // oben links und im Browser-Tab
  description: "Doku zu FYP",          // für Suchmaschinen
  lang: "de-DE",
  base: "/REPO-NAME/",                 // Repo-Name, Groß/Klein beachten!

  lastUpdated: true,                   // "Zuletzt aktualisiert" aus der Git-Historie

  themeConfig: {
    // Menüleiste oben
    nav: [
      { text: "Start", link: "/" },
      { text: "Server", link: "/server/" },
      { text: "Client", link: "/client/" },
    ],

    // Sidebar PRO BEREICH: auf /server/... nur Server-Seiten
    // Links OHNE base schreiben, VitePress setzt es selbst davor
    sidebar: {
      "/server/": [
        {
          text: "Server",
          items: [
            { text: "Übersicht", link: "/server/" },
            { text: "API", link: "/server/api" },
            { text: "Auth", link: "/server/auth" },
          ],
        },
      ],
      "/client/": [
        { text: "Client", items: [{ text: "Übersicht", link: "/client/" }] },
      ],
    },

    // Inhaltsverzeichnis rechts: Standard sind nur ##-Überschriften
    outline: { level: [2, 4], label: "Auf dieser Seite" },
    docFooter: { prev: "Zurück", next: "Weiter" },
    lastUpdated: { text: "Zuletzt aktualisiert" }, // Beschriftung dafür

    // Link "Seite bearbeiten" direkt in den GitHub-Editor
    editLink: {
      pattern: "https://github.com/USER/REPO/edit/main/docs/:path",
      text: "Diese Seite auf GitHub bearbeiten",
    },

    socialLinks: [{ icon: "github", link: "https://github.com/USER/REPO" }],
    search: { provider: "local" },     // eingebaute Suche, kein externer Dienst
  },
});
```

- **sidebar als Liste** `[...]`: überall dieselbe Sidebar (reicht für kleine Dokus)
- **sidebar als Objekt** `{ "/server/": [...] }`: je nach Bereich eine eigene Sidebar
- **base**: Die Seite liegt bei GitHub Pages unter `USER.github.io/REPO/`, also in einem Unterpfad. `base` sorgt dafür, dass vor jeden Link und jede Datei dieser Unterpfad kommt. Ohne `base` sucht der Browser das CSS eine Ebene zu hoch → Seite ohne CSS
- **lastUpdated** braucht die Git-Historie. In CI muss deshalb `actions/checkout` mit `fetch-depth: 0` laufen, sonst stimmen die Daten nicht

### Frontmatter: Einstellungen pro Seite

Der Block zwischen `---` ganz oben in einer `.md` gilt nur für diese Seite.

Startseite als Landingpage:

```md
---
layout: home

hero:
  name: Find Your Project
  text: Projekte finden, Teams bilden
  tagline: Node, Socket.io, React, MongoDB
  actions:
    - theme: brand
      text: Los geht's
      link: /getting-started
    - theme: alt
      text: GitHub
      link: https://github.com/USER/REPO

features:
  - title: Echtzeit
    details: Socket.io mit Räumen pro User
  - title: Getestet
    details: Unit, Integration und E2E mit Jest
---
```

Weitere nützliche Einstellungen für einzelne Seiten:

```md
---
outline: deep      # alle Überschriften im Inhaltsverzeichnis
editLink: false    # kein "Bearbeiten"-Link auf dieser Seite
---
```

### Code aus dem Repo einbinden

Das ist **keine** normale Markdown-Syntax, sondern eine VitePress-Erweiterung („Import Code Snippets“). Beim Build ersetzt VitePress die Zeile durch den Inhalt der Datei als Code-Block. Auf GitHub selbst sieht man in der `.md` nur die rohe Zeile.

**Das `@`:** fest eingebaut, muss nicht registriert werden. Es zeigt immer auf den Doku-Ordner.

```
@                 = docs/
@/..              = Repo-Root
@/../src/...      = src/... im Repo
@/../server/src/  = server/src/ im Repo (Fullstack-Repo)
```

Relative Pfade gehen auch (`<<< ../../src/logic/isbn.ts`), aber `@` ist robuster: Der Pfad bleibt richtig, auch wenn man die Seite in einen anderen Ordner verschiebt.

**1. Ganze Datei**

```md
<<< @/../jest.config.ts
```

Die Sprache für das Highlighting erkennt VitePress an der Dateiendung.

**2. Mehrere Dateien als Tabs, z. B. Code und Test nebeneinander**

```md
::: code-group
<<< @/../src/logic/isbn.ts [isbn.ts]
<<< @/../tests/unit/isbn.test.ts [isbn.test.ts]
:::
```

`[isbn.ts]` ist der Titel des Tabs.

**3. Nur einen Ausschnitt per Region**

Im Quellcode zwei Kommentare setzen. Für TypeScript sind das normale Kommentare, sie ändern nichts am Verhalten:

```ts
// #region checksum
const checkSum = cleanedInput
  .split("")
  .map((val) => parseInt(val))
  .map((val, idx) => (idx % 2 === 0 ? val : val * 3))
  .reduce((prev, curr) => prev + curr, 0);
// #endregion checksum
```

In der `.md`:

```md
<<< @/../src/logic/isbn.ts#checksum
```

Die Region ist ein Anker: Sie bleibt richtig, auch wenn sich Zeilennummern verschieben. Ändert jemand den Code, zeigt die Doku beim nächsten Deploy automatisch die neue Version.

**4. Zeilen hervorheben**

```md
<<< @/../tests/unit/sum.test.ts{3-5}
<<< @/../src/logic/isbn.ts#checksum{2}
```

**5. Markdown aus einer anderen Datei einbinden**

```md
<!--@include: ../../server/README.md-->
```

Praktisch, wenn eine README auf GitHub UND auf der Doku-Seite erscheinen soll, ohne zwei Kopien zu pflegen.

**Einbinden vs. Verlinken:**

- `<<<` kopiert den Code beim Build in die Seite. Die Datei muss zur Bauzeit existieren (in CI: nach dem `checkout`)
- Ein normaler Link zeigt nur hin: `[projectService.ts](https://github.com/USER/REPO/blob/main/server/src/services/projectService.ts)`
- Typischer Mix: relevanter Ausschnitt per Region eingebunden, darunter der Link zur ganzen Datei

### Code-Blöcke direkt in der .md aufwerten

In normalen ```-Blöcken gehen zusätzlich:

````md
```ts{2,4}
const a = 1;
const b = 2;      // hervorgehoben
const c = 3;
const d = 4;      // hervorgehoben
```

```ts
const timeout = 5000; // [!code --]
const timeout = 15000; // [!code ++]
```

```ts:line-numbers
// mit Zeilennummern
```
````

- `{2,4}`: Zeilen hervorheben
- `// [!code --]` und `// [!code ++]`: Diff-Darstellung (rot/grün), gut für „vorher/nachher“
- `// [!code focus]`: alles andere wird abgedunkelt
- `:line-numbers`: Zeilennummern

### Hinweis-Boxen (Container)

```md
::: tip
Ein Tipp.
:::

::: warning Achtung
Eigene Überschrift möglich.
:::

::: danger
Etwas, das man wirklich nicht tun sollte.
:::

::: details Lösung anzeigen
Aufklappbar, gut für Kontrollfragen mit Antwort.
:::
```

### Fallen

1. **base vergessen** → Seite auf GitHub Pages ohne CSS
2. **Tote Links** → der Build bricht ab. Das ist gut: CI fängt es vor dem Merge
3. **VitePress kompiliert Markdown zu Vue.** Darum:
   - Spitze Klammern im normalen Text wie bei `<repo-name>` hält Vue für ein HTML-Tag → Build-Fehler. Immer in Backticks setzen
   - Doppelte geschweifte Klammern sind in Vue Platzhalter (z. B. bei GitHub-Actions-Ausdrücken). In ```-Blöcken passiert nichts, im Fließtext mit `::: v-pre` (Container) oder `<span v-pre>` umschließen
4. **Nur `docs/` wird gelesen.** Alles andere nur über `<<<` oder `@include`
5. **Sidebar ist nicht automatisch.** Neue Seite = Datei anlegen UND Menüeintrag
6. **Links in nav/sidebar ohne base** schreiben, interne Links ohne `.md`-Endung (`./01-setup`)
7. **dist und cache** in die `.gitignore`
8. **tsc und die Config:** Hat die `tsconfig.json` kein `include`, prüft `tsc` auch `docs/.vitepress/config.mts`. Dann `docs` ausschließen oder `include` setzen
9. **lastUpdated** in CI nur mit `fetch-depth: 0`
10. **Überschriften-Ebenen:** Das Inhaltsverzeichnis rechts zeigt standardmäßig nur `##`. Mit `outline` in der Config anpassen

### Fullstack-Repo mit server/ und client/

Hat das Repo-Root keine eigene `package.json` (wie bei FYP mit `server/` und `client/`), bekommt die Doku ihr **eigenes Paket**:

```bash
cd docs
npm init -y
npm add -D vitepress
```

In `docs/package.json`:

```json
"scripts": {
  "dev": "vitepress dev",
  "build": "vitepress build",
  "preview": "vitepress preview"
}
```

Ohne Ordnerangabe nimmt VitePress den aktuellen Ordner, `@` ist dann ebenfalls `docs/`. Im Workflow:

- `working-directory: docs` für die run-Steps
- `cache-dependency-path: docs/package-lock.json` bei setup-node
- `path: docs/.vitepress/dist` beim Upload (Pfade in `with:` ignorieren `working-directory`!)
- Code einbinden mit `<<< @/../server/src/...`

### Deploy auf GitHub Pages

Einmalig: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Dabei legt GitHub das Environment `github-pages` an, das standardmäßig nur von `main` deployen darf.

Vorlage `.github/workflows/docs.yml` (bei PRs nur bauen, von main veröffentlichen):

```yaml
name: Docs

on:
  push:
    branches: [main]
  pull_request: # nur bauen, damit Fehler VOR dem Merge auffallen
  workflow_dispatch: # manuell im Actions-Tab starten

permissions:
  contents: read
  pages: write # auf GitHub Pages veröffentlichen
  id-token: write # kurzlebiges Token (OIDC), mit dem sich der Lauf ausweist

# Deploys nie abbrechen: halb veröffentlicht ist schlimmer als warten
concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
        # with:
        #   fetch-depth: 0   # nur nötig mit lastUpdated: true
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - uses: actions/configure-pages@v5 # Versionen in den READMEs prüfen
      - run: npm ci
      - run: npm run docs:build
      - uses: actions/upload-pages-artifact@v5
        with:
          path: docs/.vitepress/dist

  deploy:
    if: github.ref == 'refs/heads/main' # nur von main veröffentlichen
    needs: build
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Ablauf: **build** erzeugt die Seite und lädt sie als Pages-Artifact hoch → **deploy** (nur auf main) veröffentlicht sie. Im PR erscheint deploy als übersprungen.

### Checkliste: Doku für ein neues Projekt

1. `npm add -D vitepress` und `npx vitepress init` (bzw. eigenes Paket in `docs/` bei Fullstack-Repos)
2. Beispielseiten löschen, `dist` und `cache` in die `.gitignore`
3. Struktur anlegen: `index.md`, `getting-started.md`, Bereiche als Ordner mit `index.md`
4. Config: `title`, `lang`, `base`, `nav`, `sidebar`, `outline`, `search`, `socialLinks`
5. Code per `<<<` und Regionen einbinden statt kopieren
6. Lokal: `docs:dev` ansehen, `docs:build` muss grün sein
7. `docs.yml` anlegen, Pages-Quelle auf GitHub Actions stellen
8. PR → Build grün → mergen → Seite live
9. README: Link zur Doku

### Merksatz

Doku ist Code: Sie liegt im Repo, wird im PR geprüft, von CI gebaut und von CD ausgeliefert. Code wird eingebunden, nicht kopiert, damit die Doku nie veraltet.
