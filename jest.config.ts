import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  collectCoverageFrom: ["src/**/*.ts", "!src/types/**", "!src/server.ts"],
  verbose: true,
  restoreMocks: true, // vor jedem Test: alle Spies auf das Original zurücksetzen
  clearMocks: true, // vor jedem Test: Protokoll aller Mocks leeren
};

export default config;
