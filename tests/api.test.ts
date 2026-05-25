import request from "supertest";
import { app } from "../src/server";
import { resultCache, mxCache } from "../src/cache";

jest.mock("dns", () => {
  const actual = jest.requireActual("dns");
  return {
    ...actual,
    promises: {
      resolveMx: jest.fn(async (domain: string) => {
        return [{ exchange: `mx.${domain}`, priority: 10 }];
      }),
    },
  };
});

beforeEach(() => {
  resultCache.clear();
  mxCache.clear();
});

describe("API", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("POST /validate returns full result for a valid email", async () => {
    const res = await request(app)
      .post("/validate")
      .send({ email: "amrit@gmail.com" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("status");
    expect(res.body).toHaveProperty("confidence");
    expect(res.body).toHaveProperty("reasons");
    expect(res.body).toHaveProperty("stages");
  });

  it("POST /validate rejects non-string email", async () => {
    const res = await request(app).post("/validate").send({ email: 12345 });
    expect(res.status).toBe(400);
  });

  it("POST /validate/bulk processes an array", async () => {
    const res = await request(app)
      .post("/validate/bulk")
      .send({ emails: ["a@gmail.com", "b@gmail.com"] });
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.results).toHaveLength(2);
  });

  it("POST /validate/bulk rejects empty array", async () => {
    const res = await request(app).post("/validate/bulk").send({ emails: [] });
    expect(res.status).toBe(400);
  });

  it("POST /validate/bulk rejects oversized array", async () => {
    const emails = Array.from({ length: 200 }, (_, i) => `u${i}@gmail.com`);
    const res = await request(app).post("/validate/bulk").send({ emails });
    expect(res.status).toBe(400);
  });
});
