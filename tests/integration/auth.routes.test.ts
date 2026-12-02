/**
 * Integration-Tests für die geschützten Routen.
 * Echte HTTP-Requests über supertest: cookie-parser, requireAuth, requireRole und Route
 * laufen wirklich hintereinander. Nur das Repository ist noch ein In-Memory-Fake.
 * Wichtig: Jeder geschützte Endpunkt braucht einen Test, in dem der Zugriff GELINGT.
 * Nur der findet eine fehlende Verdrahtung (z. B. fehlendes cookie-parser),
 * denn ein kaputtes Setup blockiert ebenfalls.
 */
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../../src/app";
import { BookService } from "../../src/services/bookService";
import { InMemoryBookRepository } from "../../src/repositories/inMemoryBookRepository";
import { JWT_SECRET, signAccessToken } from "../../src/auth/token";

const user = { userId: "u1", role: "user" as const };
const admin = { userId: "a1", role: "admin" as const };

// So würde der Browser den Cookie im Header mitschicken
const authCookie = (token: string) => `accessToken=${token}`;

let repo: InMemoryBookRepository;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  repo = new InMemoryBookRepository();
  app = createApp({ bookService: new BookService(repo) });
});

describe("GET /api/me", () => {
  it("returns 401 without a cookie", async () => {
    const res = await request(app).get("/api/me");

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Unauthorized");
  });

  it("returns the current user with a valid token", async () => {
    const res = await request(app)
      .get("/api/me")
      .set("Cookie", authCookie(signAccessToken(user)));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(user);
  });

  it("returns 401 with an expired token", async () => {
    const expired = jwt.sign(
      { ...user, exp: Math.floor(Date.now() / 1000) - 60 },
      JWT_SECRET,
    );

    const res = await request(app)
      .get("/api/me")
      .set("Cookie", authCookie(expired));

    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Unauthorized");
  });
});

describe("GET /api/admin/stats", () => {
  it("returns 401 without a cookie", async () => {
    const res = await request(app).get("/api/admin/stats");

    expect(res.status).toBe(401);
  });

  it("returns 403 for a normal user", async () => {
    const res = await request(app)
      .get("/api/admin/stats")
      .set("Cookie", authCookie(signAccessToken(user)));

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Forbidden");
  });

  it("returns the number of books for an admin", async () => {
    await repo.create({
      title: "Dune",
      author: "Frank Herbert",
      isbn: "9780306406157",
    });
    await repo.create({
      title: "Children of Dune",
      author: "Frank Herbert",
      isbn: "9781402894626",
    });

    const res = await request(app)
      .get("/api/admin/stats")
      .set("Cookie", authCookie(signAccessToken(admin)));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ totalBooks: 2 });
  });

  it("rejects a forged admin token signed with a wrong secret", async () => {
    // Angreifer setzt sich selbst role "admin", kennt aber das Secret nicht.
    // Mit jwt.decode statt jwt.verify käme er durch (Privilege Escalation).
    const forged = jwt.sign({ ...user, role: "admin" }, "attacker-secret");

    const res = await request(app)
      .get("/api/admin/stats")
      .set("Cookie", authCookie(forged));

    expect(res.status).toBe(401);
  });
});
