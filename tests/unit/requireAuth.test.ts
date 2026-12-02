/**
 * Unit-Tests für die Auth-Middleware.
 * Die Middleware wird direkt als Funktion aufgerufen, ohne Express.
 * req, res und next sind Attrappen. Geprüft wird, welcher der drei Wege genommen wurde:
 *   - durchlassen:  next() aufgerufen, res.status nicht
 *   - blockieren:   res.status(...) aufgerufen, next nicht
 *   - Fehler:       next(err) aufgerufen
 * Achtung: Diese Tests prüfen NICHT die Verdrahtung (z. B. ob cookie-parser läuft).
 * Das übernehmen die Integration-Tests.
 */
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET, signAccessToken } from "../../src/auth/token";
import { requireAuth, requireRole } from "../../src/middleware/requireAuth";

const user = { userId: "u1", role: "user" as const };
const admin = { userId: "a1", role: "admin" as const };

const validToken = signAccessToken(user);
// exp liegt 60 Sekunden in der Vergangenheit, der Token ist also abgelaufen
const expiredToken = jwt.sign(
  { ...user, exp: Math.floor(Date.now() / 1000) - 60 },
  JWT_SECRET,
);
// mit fremdem Secret signiert, wie es ein Angreifer tun würde
const wrongSecretToken = jwt.sign(user, "attacker-secret");

// Falsches res: status() gibt res zurück, damit res.status(401).json(...) funktioniert
function createMockRes() {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.locals = {};
  return res;
}

// Falsches req mit bereits geparsten Cookies (so, als wäre cookie-parser gelaufen)
function createReq(token?: string) {
  return { cookies: token ? { accessToken: token } : {} } as unknown as Request;
}

describe("requireAuth", () => {
  it("returns 401 and does not call next when no token is present", () => {
    const res = createMockRes();
    const next = jest.fn();

    requireAuth(createReq(), res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next and stores the user when the token is valid", () => {
    const res = createMockRes();
    const next = jest.fn();

    requireAuth(createReq(validToken), res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.locals.user).toEqual(user);
    expect(res.status).not.toHaveBeenCalled();
  });

  it.each([
    { label: "expired", token: expiredToken },
    { label: "signed with a wrong secret", token: wrongSecretToken },
    { label: "malformed", token: "abc" },
  ])(
    "returns 401 and does not call next when the token is $label",
    ({ token }) => {
      const res = createMockRes();
      const next = jest.fn();

      requireAuth(createReq(token), res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    },
  );
});

describe("requireRole('admin')", () => {
  // requireRole("admin") baut erst die Middleware, (req, res, next) ruft sie dann auf.
  // res.locals.user setzen wir selbst, als hätte requireAuth schon geprüft.

  it("calls next for an admin", () => {
    const res = createMockRes();
    res.locals.user = admin;
    const next = jest.fn();

    requireRole("admin")(createReq(), res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 403 for a user without the admin role", () => {
    const res = createMockRes();
    res.locals.user = user;
    const next = jest.fn();

    requireRole("admin")(createReq(), res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when no user is authenticated", () => {
    const res = createMockRes();
    const next = jest.fn();

    requireRole("admin")(createReq(), res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
