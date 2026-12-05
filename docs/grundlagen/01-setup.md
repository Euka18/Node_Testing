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

## Im Repo

Die Jest-Konfiguration:

<<< @/../jest.config.ts

Der erste Test:

::: code-group
<<< @/../src/logic/sum.ts [sum.ts]
<<< @/../tests/unit/sum.test.ts [sum.test.ts]
:::
